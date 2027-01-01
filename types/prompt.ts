export type AITool =
  | 'Midjourney'
  | 'ChatGPT'
  | 'Flux'
  | 'Stable Diffusion'
  | 'Claude'
  | 'Gemini'
  | 'Google Flow'
  | 'Sora'
  | 'DALL-E 3'
  | 'Leonardo AI';

export interface PromptVariable {
  id: string;
  name: string; // e.g. "subject" for [subject]
  label: string; // e.g. "Main Subject"
  defaultValue: string;
  description?: string;
  options?: string[]; // predefined choices if any
}

export interface PromptParameters {
  aspectRatio?: string; // e.g. "16:9", "9:16", "1:1"
  model?: string; // e.g. "v6.1", "GPT-4o", "Flux.1 Schnell"
  stylize?: string; // e.g. "250"
  chaos?: string;
  weird?: string;
  cfgScale?: string; // e.g. "7.0"
  steps?: string; // e.g. "30"
  sampler?: string; // e.g. "Euler a"
  seed?: string;
  lighting?: string; // e.g. "Cinematic Golden Hour"
  camera?: string; // e.g. "Sony A7 IV, 85mm f/1.4"
  renderEngine?: string; // e.g. "Unreal Engine 5, Octane Render"
  temperature?: string; // For text models
  isPremium?: boolean | string;
  additionalImageAlts?: string[];
  additionalImageFileNames?: string[];
  [key: string]: string | boolean | string[] | undefined;
}

export interface Author {
  name: string;
  avatar: string;
  role: string;
  email?: string;
}

export interface AffiliateProduct {
  id: string;
  type: 'tshirt' | 'pant' | 'glasses' | 'shoes' | 'saree' | 'dress' | 'jacket' | 'hat' | 'accessories' | 'other';
  label: string;
  amazonUrl: string;
}

export interface SEOMeta {
  metaTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
}

export type PreferredGender = 'male' | 'female';
export type PromptMediaType = 'image' | 'video';

export interface PromptVariation {
  label: string;
  useCase?: string;
  aspectRatio?: string;
  prompt: string;
  title?: string;
  promptText?: string;
  tool?: string;
}

export interface PromptFaqItem {
  question: string;
  answer: string;
}

export interface PromptRelatedLink {
  label: string;
  href: string;
}

export interface PromptPackItem {
  id: string;
  title: string;
  imageUrl: string;
  imageAlt: string;
  caption?: string;
  tool?: string;
  group?: 'boys' | 'girls' | 'couple' | 'all' | 'general';
  aspectRatio?: string;
  promptText: string;
  isFreePreview?: boolean;
  isPremium?: boolean;
  isLocked?: boolean;
  order?: number;
}

export interface PromptPackPricing {
  accessType: 'free' | 'paid';
  priceInr?: number;
  originalPriceInr?: number;
  includedInPro?: boolean;
  allowPdfPrint?: boolean;
}

export interface PromptPost {
  id: string;
  title: string;
  slug: string;
  category: string;
  aiTool: AITool;
  mediaType?: PromptMediaType;
  postType?: 'prompt' | 'pack';
  packItems?: PromptPackItem[];
  packPricing?: PromptPackPricing;
  promptText: string;
  negativePrompt?: string;
  imageUrl: string;
  imageAlt?: string;
  imageFileName?: string;
  imageWidth?: number;
  imageHeight?: number;
  videoUrl?: string;
  videoFileName?: string;
  additionalImages?: string[];
  additionalImageAlts?: string[];
  additionalImageFileNames?: string[];
  parameters?: PromptParameters;
  variables?: PromptVariable[];
  articleContent: string; // Rich markdown or HTML guide
  howToSteps?: string[]; // Unique per-prompt How-To-Use steps
  promptVariations?: PromptVariation[]; // Curated copy-paste variations for multi-intent hubs
  expertTips?: string[]; // Original troubleshooting & face-lock engineering tips
  faqs?: PromptFaqItem[]; // Real People-Also-Ask Q&As (also emitted as FAQPage JSON-LD)
  relatedLinks?: PromptRelatedLink[]; // Contextual internal links within the topic cluster
  tags: string[];
  status: 'published' | 'draft' | 'scheduled' | 'trash';
  deletedAt?: string;
  previousStatus?: 'published' | 'draft' | 'scheduled';
  isFeatured?: boolean;
  isTrending?: boolean;
  isPremium?: boolean;
  isNoIndex?: boolean;
  preferredAi?: 'ChatGPT' | 'Gemini' | 'Google Flow' | '';
  preferredGender?: PreferredGender[];
  affiliateProducts?: AffiliateProduct[];
  viewsCount: number;
  copiesCount: number;
  likesCount: number;
  bookmarksCount?: number;
  seoTitle?: string;
  seoDescription?: string;
  author: Author;
  seo: SEOMeta;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export type PlanTier = 'free' | 'starter' | 'pro' | 'vip';

export interface Category {
  id: string;
  name: string;
  slug: string;
  iconName: string;
  description: string;
  color?: string;
  badgeBg?: string;
  imageUrl?: string;
  count?: number;
  sortOrder?: number;
}

export interface SiteSettings {
  siteName: string;
  siteTagline: string;
  siteUrl: string;
  logoText: string;
  heroHeadline: string;
  heroSubheadline: string;
  defaultTool: AITool;
  enableAiGenerator: boolean;
  footerText: string;
  adminEmail: string;
  popularTags?: string[];
  cloudinaryCloudName?: string;
  cloudinaryApiKey?: string;
  cloudinaryApiSecret?: string;
  cloudinaryUploadPreset?: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'Administrator' | 'Editor' | 'Author';
  avatar: string;
  lastLogin?: string;
}

export interface UserAccount {
  id: string;
  name: string;
  username: string;
  email: string;
  avatar?: string;
  joinedDate: string;
  isLoggedIn: boolean;
  emailVerified?: boolean;
  points: number;
  requestsMade: number;
  likesCountForPoints: number;
  savesCountForPoints: number;
  generationsCountForPoints: number;
  sharesCountForPoints: number;
  referralsCountForPoints: number;
  isPremium?: boolean;
  isProUser?: boolean;
  authProvider?: string;
  membershipPlan?: 'free' | 'starter' | 'pro' | 'vip';
  planTier?: PlanTier;
  billingCycle?: 'monthly' | 'yearly';
  savesLimit?: number;
  signupBonusClaimed?: boolean;
  signupCreditsAwarded?: boolean;
  planExpiresAt?: string;
  planStartedAt?: string;
  toolCredits?: number;
  unlockedPromptIds?: string[];
  unlockedPackIds?: string[];
  credits?: number;
  lastCreditRefresh?: string;
  promptRequestsAllowed?: number;
  queuedPlan?: QueuedPlan | null;
  queuedPlans?: QueuedPlan[];
}

export interface QueuedPlan {
  planTier: PlanTier;
  planName: string;
  credits: number;
  promptRequests: number;
  aiSearchQuota: number;
  billingCycle?: 'monthly' | 'yearly';
  unlimitedSearches?: boolean;
  unlimitedSaves?: boolean;
  scheduledStartAt: string;
  scheduledExpiresAt: string;
  orderId?: string;
  paymentId?: string;
  purchasedAt: string;
  durationDays?: number;
}

export interface RegisteredUserRecord {
  id: string;
  email: string;
  name: string;
  username?: string;
  avatar?: string;
  planTier: PlanTier;
  isProUser: boolean;
  planExpiresAt?: string;
  planStartedAt?: string;
  queuedPlan?: QueuedPlan | null;
  toolCredits: number;
  points: number;
  unlockedPromptIds: string[];
  unlockedPackIds?: string[];
  promptRequestsRemaining?: number;
  aiSearchQuota?: number;
  aiSearchRemaining?: number;
  aiHistoryCount?: number;
  bookmarksCount?: number;
  bookmarkedIds?: string[];
  likesCount?: number;
  likedIds?: string[];
  aiHistory?: any[];
  joinedDate: string;
  lastSyncedAt?: string;
  source: 'supabase_auth' | 'supabase_sync' | 'local_store' | 'razorpay' | 'razorpay_verified' | 'firebase';
  paymentAmount?: number;
  paymentId?: string;
  paymentDate?: string;
  paymentMethod?: string;
  rawSyncData?: any;
}

export interface UsersBackupPayload {
  version: string;
  exportedAt: string;
  system: string;
  totalUsers: number;
  users: RegisteredUserRecord[];
}

export interface PromptRequestItem {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  userAvatar?: string;
  requestText: string;
  category?: string;
  aiTool?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'rejected';
  createdAt: number;
  likesCount?: number;
  fulfilledPrompt?: string;
  fulfilledAt?: number | string;
  adminNotes?: string;
  fulfilledBy?: string;
}

export interface AIHistoryItem {
  id: string;
  type: 'image_to_prompt' | 'idea_to_prompt' | 'prompt_to_image';
  title: string;
  promptText: string;
  negativePrompt?: string;
  imageUrl?: string; // Generated art or uploaded reference
  referenceImageUrl?: string;
  aspectRatio?: string;
  modelUsed?: string;
  stylePreset?: string;
  camera?: string;
  lighting?: string;
  composition?: string;
  colorPalette?: string;
  tags?: string[];
  createdAt: number;
  userId?: string;
}

export interface SearchQueryItem {
  id?: string;
  query: string;
  count: number;
  lastSearched: number;
  resultsCount?: number;
  category?: string;
  createdAt?: string | number;
}

export interface AiSearchResult {
  query: string;
  correctedQuery: string;
  expandedKeywords: string[];
  matchedPostIds: string[];
  explanation: string;
  isAiPowered: boolean;
}

export interface PromptComment {
  id: string;
  postId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  text: string;
  createdAt: string;
}

export type { UserTasteProfile, GenderVibe } from '@/lib/personalization';



