import { NextRequest, NextResponse } from 'next/server';
import { ServerStorage } from '@/lib/server-storage';
import {
  isPackPost,
  hasLockedPackItems,
  isUserEntitledToPack,
  sanitizePackForPublic,
} from '@/lib/pack-security';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function cleanEmailString(email?: unknown): string {
  if (!email || typeof email !== 'string') return '';
  return email.trim().toLowerCase();
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    let decodedId = id;
    try {
      decodedId = decodeURIComponent(id);
    } catch {}

    const pack =
      (await ServerStorage.getPostById(decodedId)) ||
      (await ServerStorage.getPostBySlug(decodedId)) ||
      (await ServerStorage.getPostById(id)) ||
      (await ServerStorage.getPostBySlug(id));

    if (!pack || !isPackPost(pack)) {
      return NextResponse.json(
        { success: false, unlocked: false, error: 'Prompt Pack not found' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    // Fully free packs (no paid pricing and no per-item premium flags) are always accessible
    if (!hasLockedPackItems(pack)) {
      const fullItems = (pack.packItems || []).map((item) => ({
        ...item,
        isLocked: false,
      }));
      return NextResponse.json(
        {
          success: true,
          unlocked: true,
          packId: pack.id,
          packItems: fullItems,
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const body = await req.json().catch(() => ({}));
    const email = cleanEmailString(body?.email);
    const userId = typeof body?.userId === 'string' ? body.userId.trim() : undefined;

    if (!email && !userId) {
      return NextResponse.json(
        {
          success: false,
          unlocked: false,
          packId: pack.id,
          error: 'Sign in required to unlock paid Prompt Packs',
          packItems: sanitizePackForPublic(pack).packItems,
        },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const [profile, subscription] = await Promise.all([
      ServerStorage.getUserProfile(email, userId),
      email ? ServerStorage.getUserSubscription(email) : Promise.resolve(null),
    ]);

    const entitled = isUserEntitledToPack(pack, { profile, subscription });
    if (!entitled) {
      return NextResponse.json(
        {
          success: false,
          unlocked: false,
          packId: pack.id,
          error: 'Unlock this Prompt Pack to reveal all locked prompts',
          packItems: sanitizePackForPublic(pack).packItems,
        },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const fullItems = (pack.packItems || []).map((item) => ({
      ...item,
      isLocked: false,
    }));

    return NextResponse.json(
      {
        success: true,
        unlocked: true,
        packId: pack.id,
        packItems: fullItems,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err: any) {
    console.error('Error in POST /api/packs/[id]/unlock:', err);
    return NextResponse.json(
      { success: false, unlocked: false, error: err?.message || 'Failed to check pack entitlement' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
