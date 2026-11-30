import { PromptComment } from '@/types/prompt';

export interface SeedCommentContext {
  title?: string;
  category?: string;
  aiTool?: string;
  postDate?: string;
}

const COMMENTER_NAMES: readonly string[] = [
  'Aarav Mehta',
  'Riya Sharma',
  'kabir_vfx',
  'Sneha K.',
  'Rohan Verma',
  'ananya.ai',
  'Devansh',
  'Zoya Khan',
  'Arjun Patel',
  'maya_creates',
  'Vikram Singh',
  'Priya Nair',
  'samir.edits',
  'Neha Joshi',
  'Karan Malhotra',
  'ishita_art',
  'Harsh Vardhan',
  'Tanya Gupta',
  'Adnan Ali',
  'Meera Iyer',
  'Siddharth R',
  'Pooja Deshmukh',
  'lucas.studio',
  'Elena M',
  'Daniel Chen',
  'Sarah K.',
  'Noah Vance',
  'chloe_art',
  'Yusuf Raza',
  'Simran Kaur',
  'Nikhil Verma',
  'Aisha Siddiqui',
  'ritik.raw',
  'Komal S',
  'Gaurav Tiwari',
  'tanvi_d',
  'Omar Farooq',
  'Shruti Menon',
  'Varun Kapoor',
  'diya_frames',
  'Manish Yadav',
  'Prachi Jain',
  'farhan.clicks',
  'Kritika Roy',
  'Akash Sen',
  'bhavna.s',
  'Tarun Gill',
  'Sanya Mirza',
  'deepak_ai',
  'Nandini Rao',
  'Kunal Bhatia',
  'mehak.psd',
  'Raghavendra',
  'Alisha Thomas',
  'ankit_visuals',
  'Niharika Bose',
  'Sahil Qureshi',
  'divya.lens',
  'Rehan Sheikh',
  'Kavya Shetty',
  'Liam Brooks',
  'Sofia Reyes',
  'jayden_px',
  'Hannah Kim',
  'Mateo Silva',
  'Noor Fatima',
  'pranav.editz',
  'Rhea Kapoor',
  'Vivek Mishra',
  'tara_studio',
  'Bilal Ahmed',
  'Shreya Kulkarni',
  'aryan.k',
  'Jhanvi Patel',
  'Keshav Sharma',
  'zara_renders',
];

const GENERAL_REACTIONS: readonly string[] = [
  'Tried this right now and the output came out way cleaner than I expected.',
  'Face match stayed super accurate on my photo, didn’t warp the jawline at all.',
  'Instant save! Used a bright front-facing selfie and got great results first try.',
  'Lighting and shadows in this prompt hit different, looks like an actual DSLR shot.',
  'Been scrolling for something with this exact vibe, finally found a good one.',
  'Pro tip: upload a clear photo with decent lighting—makes a huge difference.',
  'Ran it twice to pick the best framing and the second one looked unreal.',
  'Zero hand or eye weirdness, which is honestly rare with detailed prompts.',
  'Loved how natural the skin texture stays instead of looking airbrushed.',
  'Changed just one line for the outfit color and kept everything else—worked like magic.',
  'Used this for my profile pic and friends genuinely asked where I got it clicked 😂',
  'Cleanest prompt structure I have seen in a while, easy to tweak too.',
  'If your face looks slightly off, try uploading a closer portrait without sunglasses.',
  'The depth of field and color grading came out spot on.',
  'Works surprisingly well even with a normal phone camera selfie as reference.',
  'Adding 3:4 vertical framing at the end made it fit Stories perfectly.',
  'Solid prompt. Didn’t even need a second regeneration.',
  'That background blur gives it such a real cinematic look.',
  'Tested this with an outdoor photo and the contrast turned out crazy good.',
  'Bookmarking this for sure, going to try a couple more outfit variations tonight.',
  'Finally a prompt that doesn’t over-smooth skin or turn it plastic.',
  'Tried it with low light input first (didn’t work well), switched to daylight photo and nailed it.',
  'Super consistent results. Thanks for sharing the full prompt!',
  'Wait this actually looks like a real photoshoot lol',
  'Tweaked the expression to a subtle smile and it kept the whole aesthetic intact.',
  'Sharp details on the hair and fabric, no weird AI artifacts.',
  '10/10 composition, everything blends naturally with the background.',
  'Just tested—keep the background simple in your reference pic for best accuracy.',
  'Saved me so much time trying to write lighting keywords myself.',
  'This tone and color palette is chef’s kiss.',
];

const GEMINI_COMMENTS: readonly string[] = [
  'Ran this in Gemini and it preserved my facial features almost 1:1.',
  'Gemini nailed the lighting and skin pores on the very first generation.',
  'Tested on Gemini just now—worked super fast and kept the reference likeness intact.',
  'Tip for Gemini users: upload a crisp solo photo so it doesn’t mix background faces.',
  'Gemini handles the subtle shadows in this prompt really well.',
];

const CHATGPT_COMMENTS: readonly string[] = [
  'Tried this on ChatGPT image gen and the composition came out crisp as hell.',
  'ChatGPT followed every single detail here including the background mood.',
  'Took around 25 seconds in ChatGPT, totally worth it—the textures look realistic.',
  'Works great on ChatGPT! Just make sure to attach your clearest selfie.',
  'ChatGPT rendered the framing and text/details cleanly without any gibberish.',
];

const MIDJOURNEY_COMMENTS: readonly string[] = [
  'Looks insane in Midjourney, the lighting cues do heavy lifting.',
  'Tested with --stylize 200 and the mood came out super editorial.',
  'Midjourney nailed the lens compression and film grain feel.',
];

const PORTRAIT_COMMENTS: readonly string[] = [
  'Skin tone and eye reflections look genuinely natural in this portrait.',
  'Tried with a slightly angled selfie and the facial proportions stayed accurate.',
  'The studio-style rim light around the hair makes the whole portrait pop.',
  'Works awesome for DPs! Cropped it slightly and the sharpness held up.',
  'Love how realistic the fabric folds and collar details look.',
  'Best results when your reference photo has both eyes clearly visible.',
];

const FASHION_EDITORIAL_COMMENTS: readonly string[] = [
  'Straight up looks like a luxury fashion editorial campaign.',
  'The outfit drape and fabric texture came out super crisp.',
  'Changed the jacket shade to charcoal and it looked even classier.',
  'Editorial framing is spot on—minimal yet super stylish.',
  'The pose and camera angle give huge magazine shoot energy.',
];

const SAREE_TRADITIONAL_COMMENTS: readonly string[] = [
  'The saree pleats and border detailing came out so clean and realistic!',
  'Tried this for a festive look and the jewelry details didn’t smudge at all.',
  'Soft warm lighting suits traditional outfits so well here.',
  'Loved how natural the draping and hair styling look together.',
];

const AUTOMOTIVE_BIKE_COMMENTS: readonly string[] = [
  'Finally a bike prompt where the spokes, mirror, and tank logo don’t look melted!',
  'Tried this with my own photo and the stance beside the bike looks super natural.',
  'Metallic reflections on the tank and chrome parts look crazy realistic.',
  'That moody asphalt + overcast sky combo hits hard.',
  'Used a full-body reference pic and the proportions on the bike matched nicely.',
];

const TRAVEL_OUTDOOR_COMMENTS: readonly string[] = [
  'Golden hour sunlight in this one looks completely real, zero fake glow.',
  'Looks like a legit travel vlog thumbnail or vacation shot.',
  'The horizon depth and warm tones make the whole scene feel alive.',
  'Swapped the location vibe slightly and it still kept that cinematic travel look.',
];

const POSTER_ART_STICKER_COMMENTS: readonly string[] = [
  'The graphic layout and typography blended right in on the first try.',
  'Cleanest poster-style prompt—edges and cutouts look super sharp.',
  'Used this for a fun story edit and everyone thought a designer made it.',
  'Color contrast on the poster text and subject separation looks super crisp.',
  'Didn’t expect the cutout outline and shadows to come out this clean!',
];

const ANIME_3D_FANTASY_COMMENTS: readonly string[] = [
  'The stylized shading and expressive eyes turned out super clean.',
  'Kept the likeness while still giving it that rich 3D/illustrated finish.',
  'Color palette and atmospheric particles look straight out of an animated film.',
  'Lighting rim on the hair and clothes gives it real depth.',
];

const COUPLE_COMMENTS: readonly string[] = [
  'Uploaded two clear solo portraits together and it blended both faces nicely!',
  'Tip: use photos with similar lighting angles for both people for best realism.',
  'Came out way more natural than other couple prompts I’ve tried.',
];

function fnv1aHash(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRng(seed: number): () => number {
  let state = seed || 1337;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function buildContextPool(context?: SeedCommentContext): string[] {
  const title = (context?.title || '').toLowerCase();
  const category = (context?.category || '').toLowerCase();
  const aiTool = (context?.aiTool || '').toLowerCase();
  const combined = `${title} ${category}`;

  const pool: string[] = [...GENERAL_REACTIONS];

  if (aiTool.includes('gemini')) {
    pool.push(...GEMINI_COMMENTS, ...GEMINI_COMMENTS);
  } else if (aiTool.includes('chatgpt') || aiTool.includes('gpt')) {
    pool.push(...CHATGPT_COMMENTS, ...CHATGPT_COMMENTS);
  } else if (aiTool.includes('midjourney')) {
    pool.push(...MIDJOURNEY_COMMENTS, ...MIDJOURNEY_COMMENTS);
  }

  if (/(bike|biker|enfield|yamaha|car|vehicle|automotive|motor|ride)/.test(combined)) {
    pool.push(...AUTOMOTIVE_BIKE_COMMENTS, ...AUTOMOTIVE_BIKE_COMMENTS);
  }
  if (/(saree|lehenga|ethnic|traditional|kurta|festive|diwali)/.test(combined)) {
    pool.push(...SAREE_TRADITIONAL_COMMENTS, ...SAREE_TRADITIONAL_COMMENTS);
  }
  if (/(couple|eyes|romantic|valentine|wedding)/.test(combined)) {
    pool.push(...COUPLE_COMMENTS, ...COUPLE_COMMENTS);
  }
  if (/(poster|magazine|cover|sticker|gta|cutout|typography|graphic|logo)/.test(combined)) {
    pool.push(...POSTER_ART_STICKER_COMMENTS, ...POSTER_ART_STICKER_COMMENTS);
  }
  if (/(anime|manga|3d|cgi|fantasy|illustration|ghibli|pixar|cyberpunk|sci-fi)/.test(combined)) {
    pool.push(...ANIME_3D_FANTASY_COMMENTS, ...ANIME_3D_FANTASY_COMMENTS);
  }
  if (/(fashion|editorial|streetwear|suede|outfit|aesthetic|mirror|selfie)/.test(combined)) {
    pool.push(...FASHION_EDITORIAL_COMMENTS);
  }
  if (/(travel|hanoi|street|outdoor|golden hour|beach|mountain|trip|city)/.test(combined)) {
    pool.push(...TRAVEL_OUTDOOR_COMMENTS);
  }
  if (/(portrait|girl|boy|dp|selfie|photorealistic|lifestyle)/.test(combined)) {
    pool.push(...PORTRAIT_COMMENTS);
  }

  return pool;
}

export function getSeededCommentsForPost(
  postId: string,
  context?: SeedCommentContext
): PromptComment[] {
  const safeId = String(postId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 120);
  if (!safeId) return [];

  const seed = fnv1aHash(`zeena-comments-v1::${safeId}`);
  const rng = createRng(seed);

  // Deterministic count between 2 and 10 inclusive per prompt
  const count = 2 + Math.floor(rng() * 9);

  const textPool = buildContextPool(context);
  const usedNames = new Set<string>();
  const usedTexts = new Set<string>();

  // Anchor timestamps cleanly between Oct 2026 and Nov 29, 2026 (always in the past)
  const anchorMs = Date.UTC(2026, 10, 29, 18, 0, 0); // 2026-11-29T18:00:00Z
  let minAllowedMs = anchorMs - 42 * 24 * 60 * 60 * 1000;
  if (context?.postDate) {
    const parsedPostMs = Date.parse(context.postDate);
    if (Number.isFinite(parsedPostMs) && parsedPostMs < anchorMs && parsedPostMs > minAllowedMs) {
      minAllowedMs = parsedPostMs;
    }
  }
  const spanMs = Math.max(12 * 60 * 60 * 1000, anchorMs - minAllowedMs);

  const generated: PromptComment[] = [];

  for (let i = 0; i < count; i++) {
    let userName = COMMENTER_NAMES[Math.floor(rng() * COMMENTER_NAMES.length)];
    for (let retry = 0; retry < 10 && usedNames.has(userName); retry++) {
      userName = COMMENTER_NAMES[Math.floor(rng() * COMMENTER_NAMES.length)];
    }
    usedNames.add(userName);

    let text = textPool[Math.floor(rng() * textPool.length)];
    for (let retry = 0; retry < 16 && usedTexts.has(text); retry++) {
      text = textPool[Math.floor(rng() * textPool.length)];
    }
    usedTexts.add(text);

    // Spread dates realistically within [minAllowedMs, anchorMs]
    const offsetFraction = rng();
    const createdMs = Math.floor(minAllowedMs + offsetFraction * spanMs);

    const nameIdx = COMMENTER_NAMES.indexOf(userName);
    generated.push({
      id: `cmt_seed_${safeId}_${i}`,
      postId: safeId,
      userId: `seed_u_${nameIdx >= 0 ? nameIdx : i}`,
      userName,
      text,
      createdAt: new Date(createdMs).toISOString(),
    });
  }

  return generated.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function mergeCommentsWithSeed(
  postId: string,
  realComments: PromptComment[],
  context?: SeedCommentContext
): PromptComment[] {
  const seeded = getSeededCommentsForPost(postId, context);
  const byId = new Map<string, PromptComment>();

  for (const c of seeded) {
    byId.set(c.id, c);
  }
  for (const c of Array.isArray(realComments) ? realComments : []) {
    if (c && c.id) {
      byId.set(c.id, c);
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
