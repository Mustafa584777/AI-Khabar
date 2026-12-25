import { NextRequest, NextResponse } from 'next/server';
import { ServerStorage } from '@/lib/server-storage';
import {
  PLAN_CONFIGS,
  calculatePlanDates,
  calculateQueuedPlanDates,
  formatExpiryDateWithHour,
  getPlanFeaturesForCycle,
  BillingCycle,
} from '@/lib/plans';
import { PlanTier, QueuedPlan } from '@/types/prompt';

export const dynamic = 'force-dynamic';

function cleanEmailString(email?: string | null): string {
  if (!email || typeof email !== 'string') return '';
  return email.trim().toLowerCase();
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      order_id,
      payment_id,
      signature,
      email,
      userId,
      planTier,
      billingCycle: incomingBillingCycle,
      checkoutType,
      packId,
      creditsToAdd,
      planName,
    } = body;

    const billingCycle: BillingCycle = 'yearly';

    const orderId = razorpay_order_id || order_id;
    const paymentId = razorpay_payment_id || payment_id;
    const receivedSignature = razorpay_signature || signature;

    // Validate presence of required fields
    if (!orderId || !paymentId || !receivedSignature) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required payment verification fields (order_id, payment_id, signature)',
        },
        { status: 400 }
      );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return NextResponse.json(
        {
          success: false,
          error: 'Razorpay secret key not configured on server',
        },
        { status: 500 }
      );
    }

    // Algorithm: HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET) using Web Crypto
    const enc = new TextEncoder();
    const hmacKey = await crypto.subtle.importKey(
      'raw',
      enc.encode(keySecret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sigBuffer = await crypto.subtle.sign(
      'HMAC',
      hmacKey,
      enc.encode(`${orderId}|${paymentId}`)
    );
    const expectedSignature = Array.from(new Uint8Array(sigBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    // Constant-time comparison to prevent timing attacks
    let diff = expectedSignature.length ^ receivedSignature.length;
    const len = Math.min(expectedSignature.length, receivedSignature.length);
    for (let i = 0; i < len; i++) {
      diff |= expectedSignature.charCodeAt(i) ^ receivedSignature.charCodeAt(i);
    }
    const isMatch = expectedSignature.length === receivedSignature.length && diff === 0;

    if (!isMatch) {
      console.warn(`Payment signature mismatch for order: ${orderId}, payment: ${paymentId}`);
      return NextResponse.json(
        {
          success: false,
          error: 'Payment verification failed: signature mismatch',
        },
        { status: 400 }
      );
    }

    // Payment Signature Verified! Now atomically activate or queue subscription & credits
    const cleanEmail = cleanEmailString(email);
    let updatedSyncData: any = null;

    if (cleanEmail) {
      const isPackPurchase = checkoutType === 'pack' && typeof packId === 'string' && packId.trim().length > 0;
      const isCreditPack = !isPackPurchase && (checkoutType === 'credits' || (creditsToAdd && Number(creditsToAdd) > 0));

      // Fetch existing profile and subscription
      const existingProfile = (await ServerStorage.getUserProfile(cleanEmail, userId)) || {};
      const existingSub = await ServerStorage.getUserSubscription(cleanEmail);

      if (isPackPurchase) {
        const cleanPackId = String(packId).trim();
        const pack =
          (await ServerStorage.getPostById(cleanPackId)) ||
          (await ServerStorage.getPostBySlug(cleanPackId));

        if (!pack || pack.postType !== 'pack') {
          return NextResponse.json(
            { success: false, error: 'Purchased Prompt Pack could not be verified' },
            { status: 404 }
          );
        }

        const existingUnlockedPacks: string[] = Array.isArray(existingProfile.unlockedPackIds)
          ? existingProfile.unlockedPackIds.filter((x: unknown): x is string => typeof x === 'string')
          : [];
        const nextUnlockedPacks = Array.from(new Set([...existingUnlockedPacks, pack.id]));

        updatedSyncData = {
          ...existingProfile,
          email: cleanEmail,
          userId: userId || existingProfile.userId,
          unlockedPackIds: nextUnlockedPacks,
          lastPaymentId: paymentId,
          lastOrderId: orderId,
          updatedAt: new Date().toISOString(),
        };

        await ServerStorage.saveUserProfile(cleanEmail, userId, updatedSyncData);

        await ServerStorage.saveOrder({
          orderId,
          paymentId,
          email: cleanEmail,
          userId,
          planTier: 'pack',
          planName: pack.title || planName || 'Prompt Pack',
          packId: pack.id,
          checkoutType: 'pack',
          amountInr: pack.packPricing?.priceInr || 0,
          verifiedAt: new Date().toISOString(),
        });

        return NextResponse.json({
          success: true,
          isQueued: false,
          isPackUnlock: true,
          packId: pack.id,
          unlockedPackIds: nextUnlockedPacks,
          message: `Prompt Pack unlocked! All prompts in "${pack.title}" are now ready to copy and print.`,
          order_id: orderId,
          payment_id: paymentId,
          verified_at: new Date().toISOString(),
          userSyncData: updatedSyncData,
        });
      } else if (isCreditPack) {
        const addedCredits = Number(creditsToAdd) || 120;
        const currentCredits = Number(existingProfile.toolCredits || 5);
        const newCredits = currentCredits + addedCredits;

        updatedSyncData = {
          ...existingProfile,
          email: cleanEmail,
          userId: userId || existingProfile.userId,
          toolCredits: newCredits,
          lastPaymentId: paymentId,
          lastOrderId: orderId,
          updatedAt: new Date().toISOString(),
        };

        await ServerStorage.saveUserProfile(cleanEmail, userId, updatedSyncData);

        // Record order details for audit
        await ServerStorage.saveOrder({
          orderId,
          paymentId,
          email: cleanEmail,
          userId,
          planTier: 'credits',
          planName: planName || 'Credits Pack',
          checkoutType: 'credits',
          creditsAdded: addedCredits,
          verifiedAt: new Date().toISOString(),
        });

        return NextResponse.json({
          success: true,
          isQueued: false,
          message: `${addedCredits} credits successfully added to your account!`,
          order_id: orderId,
          payment_id: paymentId,
          verified_at: new Date().toISOString(),
          userSyncData: updatedSyncData,
        });
      } else {
        // Single annual Pro Yearly subscription (₹99/year, 120 tool credits, all benefits)
        const resolvedTier: PlanTier = 'pro';
        const planFeatures = getPlanFeaturesForCycle(resolvedTier, billingCycle);

        // Check if user currently has an active, unexpired paid plan
        const currentTier = (existingSub?.planTier || existingProfile.planTier) as PlanTier;
        const currentExpiresAt = existingSub?.planExpiresAt || existingProfile.planExpiresAt;
        const isCurrentPaid = ['starter', 'pro', 'vip'].includes(currentTier);
        const isCurrentActive = Boolean(
          isCurrentPaid &&
          currentExpiresAt &&
          new Date(currentExpiresAt).getTime() > Date.now()
        );

        if (isCurrentActive) {
          // USER ALREADY HAS AN ACTIVE PAID PLAN!
          // STRICT RULE: DO NOT MERGE OR OVERWRITE ACTIVE PLAN CREDITS OR FEATURES!
          // The new plan is queued to start immediately after the active plan expires at 11:59 PM.
          const queueBase = existingSub?.queuedPlan?.scheduledExpiresAt || existingProfile.queuedPlan?.scheduledExpiresAt || currentExpiresAt;
          const { scheduledStartAt, scheduledExpiresAt } = calculateQueuedPlanDates(queueBase, planFeatures.durationDays);

          const queuedPlan: QueuedPlan = {
            planTier: resolvedTier,
            planName: 'Pro Yearly',
            credits: planFeatures.credits,
            promptRequests: planFeatures.promptRequests,
            aiSearchQuota: planFeatures.aiSearchQuota,
            unlimitedSearches: planFeatures.unlimitedSearches,
            unlimitedSaves: planFeatures.unlimitedSaves,
            scheduledStartAt,
            scheduledExpiresAt,
            orderId,
            paymentId,
            purchasedAt: new Date().toISOString(),
            durationDays: planFeatures.durationDays,
          };

          // Save permanent subscription with queuedPlan without touching active plan
          await ServerStorage.saveUserSubscription({
            ...(existingSub || {}),
            email: cleanEmail,
            userId: userId || existingSub?.userId,
            queuedPlan,
          });

          // Update user profile with queuedPlan
          updatedSyncData = {
            ...existingProfile,
            email: cleanEmail,
            userId: userId || existingProfile.userId,
            queuedPlan,
            lastPaymentId: paymentId,
            lastOrderId: orderId,
            updatedAt: new Date().toISOString(),
          };

          await ServerStorage.saveUserProfile(cleanEmail, userId, updatedSyncData);

          // Save order
          await ServerStorage.saveOrder({
            orderId,
            paymentId,
            email: cleanEmail,
            userId,
            planTier: resolvedTier,
            planName: 'Pro Yearly',
            checkoutType: 'subscription_queued',
            creditsAdded: planFeatures.credits,
            scheduledStartAt,
            scheduledExpiresAt,
            verifiedAt: new Date().toISOString(),
          });

          return NextResponse.json({
            success: true,
            isQueued: true,
            queuedPlan,
            message: `Your current plan is active until ${formatExpiryDateWithHour(currentExpiresAt)}. Your new Pro Yearly plan is queued and will start automatically after that date at 11:59 PM.`,
            order_id: orderId,
            payment_id: paymentId,
            verified_at: new Date().toISOString(),
            userSyncData: updatedSyncData,
          });
        }

        // USER IS FREE OR HAS AN EXPIRED PLAN -> ACTIVATE IMMEDIATELY!
        const { planStartedAt, planExpiresAt } = calculatePlanDates(new Date(), planFeatures.durationDays);

        // 1. Save Permanent Subscription Record
        await ServerStorage.saveUserSubscription({
          email: cleanEmail,
          userId,
          planTier: resolvedTier,
          isProUser: true,
          status: 'active',
          planStartedAt,
          planExpiresAt,
          credits: planFeatures.credits,
          aiSearchQuota: planFeatures.aiSearchQuota,
          promptRequests: planFeatures.promptRequests,
          billingCycle,
          durationDays: planFeatures.durationDays,
          savesLimit: planFeatures.savesLimit,
          orderId,
          paymentId,
          queuedPlan: null,
        });

        // 2. Set plan credits and features on fresh activation
        // Rule 2: Credits never expire or get overwritten; add plan credits to existing balance
        const resolvedCredits = (Number(existingProfile.toolCredits) || 0) + planFeatures.credits;
        const resolvedRequests = planFeatures.promptRequests;
        const resolvedAiSearches = planFeatures.unlimitedSearches
          ? 999999
          : planFeatures.aiSearchQuota;

        const resolvedPoints = (existingProfile.points || 10) + 100;

        updatedSyncData = {
          ...existingProfile,
          email: cleanEmail,
          userId: userId || existingProfile.userId,
          planTier: resolvedTier,
          isProUser: true,
          billingCycle,
          toolCredits: resolvedCredits,
          promptRequestsRemaining: resolvedRequests,
          aiSearchRemaining: resolvedAiSearches,
          savesLimit: planFeatures.savesLimit,
          points: resolvedPoints,
          planStartedAt,
          planExpiresAt,
          queuedPlan: null,
          lastPaymentId: paymentId,
          lastOrderId: orderId,
          updatedAt: new Date().toISOString(),
        };

        // 3. Save Primary User Profile Record
        await ServerStorage.saveUserProfile(cleanEmail, userId, updatedSyncData);

        // 4. Record order details for audit
        await ServerStorage.saveOrder({
          orderId,
          paymentId,
          email: cleanEmail,
          userId,
          planTier: resolvedTier,
          planName: 'Pro Yearly',
          checkoutType: 'subscription',
          creditsAdded: planFeatures.credits,
          verifiedAt: new Date().toISOString(),
        });

        return NextResponse.json({
          success: true,
          isQueued: false,
          message: `Payment verified and Pro Yearly (₹99/year) plan activated successfully! Valid until ${formatExpiryDateWithHour(planExpiresAt)}.`,
          order_id: orderId,
          payment_id: paymentId,
          verified_at: new Date().toISOString(),
          userSyncData: updatedSyncData,
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Payment verified successfully',
      order_id: orderId,
      payment_id: paymentId,
      verified_at: new Date().toISOString(),
      userSyncData: updatedSyncData,
    });
  } catch (err: any) {
    console.error('Unexpected error in verify-payment:', err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || 'Internal server error while verifying payment',
      },
      { status: 500 }
    );
  }
}

