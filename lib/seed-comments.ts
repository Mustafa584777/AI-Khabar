import { PromptComment } from '@/types/prompt';

export interface SeedCommentContext {
  title?: string;
  category?: string;
  aiTool?: string;
  postDate?: string;
}

// Mix of realistic Indian names/usernames (~70%) and weird email-prefix/random text handles (~30%)
const COMMENTER_NAMES: readonly string[] = [
  'Rahul Sharma',
  'Priya Verma',
  'Shadow254',
  'Amit Kumar',
  'Anjali Patel',
  'iphone 15 cover',
  'Neha Gupta',
  'Sandeep Yadav',
  'rohit_07',
  'Pooja Nair',
  'Harsh Rajput',
  'redmi_note13',
  'Ritu Chauhan',
  'Kunal Joshi',
  'dark_knight99',
  'Aakash Tiwari',
  'Muskan Shaikh',
  'ankit.edits',
  'Vivek Pandey',
  'Shraddha Kulkarni',
  'freefire_pro',
  'Manpreet Singh',
  'Divya Reddy',
  'samsung_user07',
  'Aditi Deshmukh',
  'Nitin Agarwal',
  'unknown_404',
  'Kajal Mishra',
  'Arjun Thakur',
  'broken_star',
  'Saurabh Verma',
  'Rashi Bansal',
  'sneha.creates',
  'Siddharth Iyer',
  'Zoya Khan',
  'cricket_lover18',
  'Adnan Ali',
  'Simran Kaur',
  'oneplus_nord',
  'Nikhil Verma',
  'Aisha Siddiqui',
  'bhai_ka_id',
  'Gaurav Tiwari',
  'Shruti Menon',
  'xyz_9811',
  'Varun Kapoor',
  'Manish Yadav',
  'kartik_vfx',
  'Prachi Jain',
  'Kritika Roy',
  'vivo_v29',
  'Akash Sen',
  'Tarun Gill',
  'mr_nobody',
  'Nandini Rao',
  'Kunal Bhatia',
  'night_owl_22',
  'Niharika Bose',
  'Sahil Qureshi',
  'chai_lover',
  'Rehan Sheikh',
  'Kavya Shetty',
  'diya_frames',
  'Noor Fatima',
  'Rhea Kapoor',
  'realme_gt',
  'Vivek Mishra',
  'Bilal Ahmed',
  'study_laptop',
  'Shreya Kulkarni',
  'Jhanvi Patel',
  'gamer_op_09',
  'Keshav Sharma',
  'farhan.clicks',
  'insta_id_new',
  'pranav.editz',
  'black_cobra77',
  'temp_user_12',
  'king_7860',
  'rocky_bhai00',
];

// ~90% natural Hinglish across 1-line, multi-line, emoji-heavy, zero-emoji, incomplete/no-punctuation, and request styles; ~10% simple Indian English
const HINGLISH_NO_EMOJI_SHORT: readonly string[] = [
  'bhai ekdum mast aya h',
  'gemini me try kiya 1st try me ban gya',
  'face bilkul match ho gya isme',
  'lighting bht sahi aayi h',
  'chatgpt me try kiya mast nikla',
  'ye wala prompt sach me kaam krta h',
  'bhai profile pic ke liye perfect h',
  'ekdum real DSLR jaisa look aya h',
  'skin tone natural rha plastic jaisa nhi bna',
  'clear selfie upload kro tabhi best aata h',
  'save kr liya baad me try krunga',
  'mere dost puch rhe the kaha shoot kraya',
  'background blur bht natural lag rha h',
  'normal phone selfie se bhi bdiya ban gya',
  '10 me se 10 h bhai ye wala',
  'bhai iski quality ekdum top notch h',
  'bina kisi glitch ke ban gya first time me',
  'maine bas kapde ka color change kiya baki sab same rkha',
];

const HINGLISH_HEAVY_EMOJI: readonly string[] = [
  'bhai kya bawal bana hai 🔥🔥🔥😍😍 ekdum real lag rha hai 💯✨',
  'waah bhai maza aa gaya 😍😍😍👌🔥',
  'mastt hai yaar ❤️❤️❤️🙌🔥💯',
  'ekdum kadak output aaya bro 🤯🔥🔥💥',
  'bht pyara lag rha h 😍🥰✨💖🌸',
  'op prompt bhai 🔥🔥🔥👑💯',
  'sach me kamaal ka h yaar 🤩🔥👌✨',
  'khatarnak look aaya h bhai 😎🔥🔥💯❤️',
  'love it yaar 😍😍💕✨🙌',
];

const HINGLISH_INCOMPLETE_NO_PUNCT: readonly string[] = [
  'bhai face match nhi ho rha sahi se kya kru',
  'gemini me try kiya mast',
  'lighting achi h iski baki',
  'mere me hair thoda alag aya',
  'ye wala chatgpt me chlega kya',
  'photo thodi blur aa rhi h shayad light kam thi',
  'bhai ek',
  'achha hai par thoda dark',
  'face thoda alag lag rha h baki sab',
  'dhoop wali selfie se try krke dekho',
  'bina chashme wali pic lagana tab sahi',
  'sahi lag rha h try krta hu abhi',
  'copy kaise krna h isko',
  'background thoda change krke dekha',
  'mere phone me gallery wali photo se bna liya',
  'bhai thoda aur bright hota to',
];

const HINGLISH_MULTILINE: readonly string[] = [
  'Pehle maine low light wali selfie dali thi to sahi nhi bna tha.\nFir din ki clear photo upload ki to ekdum real DSLR jaisa nikla bhai\nFace bhi bilkul same rha',
  'Bhai ye prompt gemini me 2 baar run kiya.\nSecond wala result itna clean aya ki seedha insta dp lga liya\nHands aur eyes me koi glitch nhi aya',
  'Agar kisi ka face thoda alag aa rha hai to close-up portrait upload karo.\nAur sunglasses mat pehnna photo me\nEk baar me accurate match kr deta h',
  'Maine isme bas outfit ka color change kiya baki sab same rakha.\nSach me studio shoot jaisa look aa gya\nThanks bhai aise prompts aur dalo',
  'Chatgpt me thoda time lga approx 20 second.\nLekin jab image aayi to ekdum original photography lag rhi thi\nShadows bht natural h',
  'Bhai maine apne dost ki photo pe try kiya tha mazak me.\nAb wo khud link maang rha h ki kaha se banwaya\nEkdum real lagta h',
];

const HINGLISH_REQUEST_COMMENTS: readonly string[] = [
  'bhai diwali ke liye traditional kurta aur diyas wala prompt dalo na please',
  'navratri garba chaniya choli ka koi naya prompt add kro',
  'bhai holi festival special couple prompt kab daloge',
  'raksha bandhan ya bhai dooj ke liye siblings wala prompt chahiye',
  'eid ke liye chand raat aur white kurta wala prompt banao na',
  'durga puja ya ganesh chaturthi saree look ka prompt dalo bhai',
  'kedarnath mandir ya mahashivratri aesthetic wala prompt add kro pls',
  'bhai wedding haldi aur mehendi look ke liye couple prompt dalo',
  'royal enfield bullet aur ladakh road trip wale aur prompts chahiye',
  'black saree aur rainy evening aesthetic wala prompt upload kro na',
  'bhai gym mirror selfie aur fitness transformation ke aur prompts dalo',
  'birthday cake aur balloons wala girl portrait prompt dalo pls',
  '15 august independence day tricolor theme wala prompt bhi add krna',
  'bhai car ke saath night street aesthetic wala prompt dalo na',
];

const INDIAN_ENGLISH_COMMENTS: readonly string[] = [
  'Tried in Gemini and the face matched really well',
  'Nice one bro worked on first try',
  'Looks super realistic, saved for later',
  'Clean output without any weird eye glitch',
  'Tried with daylight selfie and it came out great',
];

const GEMINI_HINGLISH: readonly string[] = [
  'gemini me ek baar me face match ho gya bhai',
  'gemini pe try kro bht fast aur clean bnta h',
  'gemini me bas achi lighting wali solo photo dalna warna background face mix kr deta h',
];

const CHATGPT_HINGLISH: readonly string[] = [
  'chatgpt pe try kiya ekdum crisp bna h',
  'chatgpt me 20-25 sec lga par result mast aya h',
  'chatgpt ne saari details same to same nikal di',
];

const MIDJOURNEY_HINGLISH: readonly string[] = [
  'midjourney me lighting ekdum movie scene jaisi aayi h',
  'midjourney me grain aur lens feel bht sahi nikla',
];

const AUTOMOTIVE_BIKE_HINGLISH: readonly string[] = [
  'bullet wale pose me ekdum asli lag rha h bhai 🔥',
  'bike ke tank aur wheel spokes bilkul melt nhi hue isme',
  'ladakh trip wali feel aa gyi bhai is photo me ❤️🔥',
  'bhai full body photo dalna tab bike ke saath pose natural bnta h',
];

const SAREE_TRADITIONAL_HINGLISH: readonly string[] = [
  'saree ki pleats aur border ekdum real lag rhi h 😍',
  'festive look ke liye best h ye jewellery details bhi sharp aayi',
  'mummy ko dikhaya to unko lga asli studio photo h 😂❤️',
  'traditional look me warm lighting bht pyari lag rhi h',
];

const COUPLE_HINGLISH: readonly string[] = [
  'dono ki alag alag clear photo upload ki aur mast couple pic ban gyi ❤️',
  'pre-wedding photoshoot jaisa feel aa rha h bhai',
  'dono photos me ek jaisi lighting rkhna tab zyada real lgta h',
];

const POSTER_COVER_HINGLISH: readonly string[] = [
  'magazine cover wala text aur cutout ekdum clean aya 🔥',
  'dosto ne sach me maan liya ki designer se edit kraya h 😂',
  'story pe lgaya sab puch rhe h kaunsa app h',
];

const ANIME_3D_HINGLISH: readonly string[] = [
  'face bhi pehchan me aa rha h aur 3d style bhi mast bna h',
  'bhai wallpaper ke liye ekdum bawal lag rha h 🔥',
  'colors aur glow bilkul animated movie jaisa aya',
];

const TRAVEL_OUTDOOR_HINGLISH: readonly string[] = [
  'golden hour sunlight ekdum real lag rhi h koi fake filter nhi lgta',
  'dekh ke hi trip pe jane ka mann kr gya bhai ❤️',
  'outdoor daylight photo ke saath mast match krta h ye',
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

function buildWeightedPool(context?: SeedCommentContext): string[] {
  const title = (context?.title || '').toLowerCase();
  const category = (context?.category || '').toLowerCase();
  const aiTool = (context?.aiTool || '').toLowerCase();
  const combined = `${title} ${category}`;

  // Maintain ~90% Hinglish across diverse styles and ~10% simple Indian English
  const pool: string[] = [
    ...HINGLISH_NO_EMOJI_SHORT,
    ...HINGLISH_NO_EMOJI_SHORT,
    ...HINGLISH_INCOMPLETE_NO_PUNCT,
    ...HINGLISH_INCOMPLETE_NO_PUNCT,
    ...HINGLISH_MULTILINE,
    ...HINGLISH_HEAVY_EMOJI,
    ...HINGLISH_REQUEST_COMMENTS,
    ...INDIAN_ENGLISH_COMMENTS,
  ];

  if (aiTool.includes('gemini')) {
    pool.push(...GEMINI_HINGLISH, ...GEMINI_HINGLISH);
  } else if (aiTool.includes('chatgpt') || aiTool.includes('gpt')) {
    pool.push(...CHATGPT_HINGLISH, ...CHATGPT_HINGLISH);
  } else if (aiTool.includes('midjourney')) {
    pool.push(...MIDJOURNEY_HINGLISH, ...MIDJOURNEY_HINGLISH);
  }

  if (/(bike|biker|enfield|yamaha|car|vehicle|automotive|motor|ride)/.test(combined)) {
    pool.push(...AUTOMOTIVE_BIKE_HINGLISH, ...AUTOMOTIVE_BIKE_HINGLISH);
  }
  if (/(saree|lehenga|ethnic|traditional|kurta|festive|diwali)/.test(combined)) {
    pool.push(...SAREE_TRADITIONAL_HINGLISH, ...SAREE_TRADITIONAL_HINGLISH);
  }
  if (/(couple|eyes|romantic|valentine|wedding)/.test(combined)) {
    pool.push(...COUPLE_HINGLISH, ...COUPLE_HINGLISH);
  }
  if (/(poster|magazine|cover|sticker|gta|cutout|typography|graphic|logo)/.test(combined)) {
    pool.push(...POSTER_COVER_HINGLISH, ...POSTER_COVER_HINGLISH);
  }
  if (/(anime|manga|3d|cgi|fantasy|illustration|ghibli|pixar|cyberpunk|sci-fi)/.test(combined)) {
    pool.push(...ANIME_3D_HINGLISH, ...ANIME_3D_HINGLISH);
  }
  if (/(travel|hanoi|street|outdoor|golden hour|beach|mountain|trip|city)/.test(combined)) {
    pool.push(...TRAVEL_OUTDOOR_HINGLISH);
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

  const seed = fnv1aHash(`zeena-comments-v2::${safeId}`);
  const rng = createRng(seed);

  // Deterministic count between 2 and 10 inclusive per prompt
  const count = 2 + Math.floor(rng() * 9);

  const textPool = buildWeightedPool(context);
  const usedNames = new Set<string>();
  const usedTexts = new Set<string>();

  // Anchor timestamps cleanly between Oct 2026 and Nov 30, 2026 (always in the past)
  const anchorMs = Date.UTC(2026, 10, 30, 12, 0, 0);
  let minAllowedMs = anchorMs - 45 * 24 * 60 * 60 * 1000;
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
    for (let retry = 0; retry < 18 && usedTexts.has(text); retry++) {
      text = textPool[Math.floor(rng() * textPool.length)];
    }
    usedTexts.add(text);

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
