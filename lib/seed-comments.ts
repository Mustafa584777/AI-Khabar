import { PromptComment } from '@/types/prompt';

export interface SeedCommentContext {
  title?: string;
  category?: string;
  aiTool?: string;
  postDate?: string;
}

const INDIAN_FIRST_NAMES: readonly string[] = [
  'Aarav', 'Aditya', 'Aakash', 'Aman', 'Amit', 'Ananya', 'Anjali', 'Ankit', 'Arjun', 'Aryan',
  'Ashish', 'Ayush', 'Bhavna', 'Bilal', 'Deepak', 'Devansh', 'Divya', 'Diya', 'Farhan', 'Gaurav',
  'Harsh', 'Ishita', 'Jhanvi', 'Kabir', 'Kajal', 'Karan', 'Kartik', 'Kavya', 'Keshav', 'Komal',
  'Kritika', 'Kunal', 'Manish', 'Manpreet', 'Meera', 'Mehak', 'Mohit', 'Muskan', 'Nandini', 'Neha',
  'Niharika', 'Nikhil', 'Nitin', 'Noor', 'Omkar', 'Pallavi', 'Pankaj', 'Pooja', 'Prachi', 'Pranav',
  'Priya', 'Rahul', 'Rajat', 'Rashi', 'Rehan', 'Rhea', 'Rishabh', 'Ritik', 'Ritu', 'Rohan',
  'Rohit', 'Sagar', 'Sahil', 'Sakshi', 'Sameer', 'Sandeep', 'Saurabh', 'Shraddha', 'Shreya', 'Shruti',
  'Siddharth', 'Simran', 'Sneha', 'Sohail', 'Sonali', 'Sumit', 'Tanya', 'Tarun', 'Tushar', 'Vaishnavi',
  'Varun', 'Vikas', 'Vikram', 'Vivek', 'Yash', 'Yusuf', 'Zoya',
];

const INDIAN_LAST_NAMES: readonly string[] = [
  'Sharma', 'Verma', 'Kumar', 'Patel', 'Gupta', 'Yadav', 'Nair', 'Rajput', 'Chauhan', 'Joshi',
  'Tiwari', 'Shaikh', 'Pandey', 'Kulkarni', 'Singh', 'Reddy', 'Deshmukh', 'Agarwal', 'Mishra', 'Thakur',
  'Bansal', 'Iyer', 'Khan', 'Ali', 'Kaur', 'Siddiqui', 'Menon', 'Kapoor', 'Jain', 'Roy',
  'Sen', 'Gill', 'Rao', 'Bhatia', 'Bose', 'Qureshi', 'Shetty', 'Malhotra', 'Choudhary',
  'Srivastava', 'Saxena', 'Dubey', 'Mehta', 'Desai', 'Chatterjee', 'Banerjee', 'Patil', 'Bhardwaj',
  'Rathore', 'Solanki', 'Khandelwal', 'Bhattacharya', 'Tripathi', 'Dwivedi', 'Soni', 'Prajapati',
];

const WEIRD_EMAIL_HANDLES: readonly string[] = [
  'Shadow',
  'iphone 15 cover',
  'redmi_note13',
  'dark_knight',
  'freefire_king',
  'samsung_a54',
  'unknown_user',
  'broken_star',
  'cricket_lover',
  'oneplus_nord',
  'bhai_ka_id',
  'vivo_v29',
  'mr_nobody',
  'night_owl',
  'chai_sutta',
  'realme_gt',
  'study_laptop',
  'gamer_op',
  'insta_id_new',
  'black_cobra',
  'temp_mail',
  'rocky_bhai',
  'pubg_pro',
  'mahakal_bhakt',
  'dil_jale',
  'backbencher',
  'no_name',
  'silent_killer',
  'kalyug_boy',
  'android_user',
  'google_play_id',
  'my_phone_acc',
  'bholenath_ji',
  'bgmi_squad',
  'college_pc',
  'old_id_backup',
  'poco_x6_pro',
  'hostel_wifi',
  'nothing_phone2',
  'motog54_user',
  'random_guy',
  'exam_over',
  'midnight_tea',
  'last_bench',
];

const HANDLE_SUFFIXES: readonly string[] = [
  'edits', 'vfx', 'clicks', 'ai', 'psd', 'raw', 'studio', 'frames', 'creates', 'art', 'official', '07', '18', '99',
  'snaps', 'visuals', 'fx', 'lens', 'zone', 'hub',
];

// ~90% Hinglish across: no-emoji short, emoji-heavy, incomplete/no-punctuation, 2-3 line stories, mistakes/critiques, and prompt requests; ~10% simple Indian English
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
  'bina kisi glitch ke ban gya first time me',
  'maine bas kapde ka color change kiya baki sab same rkha',
  'bhai ye wala ab tak ka best prompt laga mujhe',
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

const HINGLISH_LIGHT_EMOJI: readonly string[] = [
  'bhai ekdum real DSLR jaisa nikla h 🔥',
  'gemini me 1st try me face match ho gya 😍',
  'lighting bht sahi aayi h isme ✨',
  'insta dp ke liye ekdum perfect bana h ❤️',
  'chatgpt pe try kiya bht crisp output aya 👌',
  'save kr liya bhai next week try krunga 🙌',
  'mere dost puch rhe the kaha shoot kraya 😂',
  'natural skin tone rha bilkul fake nhi laga 💯',
  'background blur bht realistic lag rha h 🤩',
  'ekdum movie scene jaisa vibe aa rha h 🎬🔥',
];

const HINGLISH_INCOMPLETE_NO_PUNCT: readonly string[] = [
  'gemini me try kiya mast',
  'lighting achi h iski baki',
  'ye wala chatgpt me chlega kya',
  'dhoop wali selfie se try krke dekho',
  'bina chashme wali pic lagana tab sahi',
  'sahi lag rha h try krta hu abhi',
  'copy kaise krna h isko',
  'background thoda change krke dekha',
  'mere phone me gallery wali photo se bna liya',
  'clear front photo upload krna tabhi best',
  '1st try me hi bdiya aa gya',
  'outfit color change krke bna liya mast',
];

const HINGLISH_CRITIQUE_MISTAKES: readonly string[] = [
  'bhai isme haath ki ungliyan thodi weird aa rhi h 2 baar try kiya',
  'mere photo me chashma pehna tha to face bilkul change ho gya yaar',
  'background thoda fake aur AI jaisa lag rha h is prompt me',
  'bhai gemini ne isme text me spelling mistake kar di',
  'dress ka color prompt ke hisaab se nhi aya mere wale me',
  'side face wali selfie pe bilkul kaam nhi krta sirf front photo chalti h',
  'skin thodi zyada smooth kr di AI ne real texture kam h',
  '3 baar generate kiya fir bhi ek eye thodi alag lag rhi h',
  'bhai meri natural skin tone ko thoda zyada gora kr diya isne',
  'vertical ratio dene ke baad bhi image upar se crop ho gyi',
  'piche background me faltu log aa gye jabki solo photo bola tha',
  'hairline thodi ajeeb aur cut si lag rhi h forehead ke paas',
  'lighting thodi over-exposed aa rhi h face par detailing ud gyi',
  'chatgpt pe try kiya to policy error aa gya is wale me',
  'zoom krne pe ears aur accessories thode mix lagte h',
  'itna khaas nhi lga mujhe purane wale prompts isse better the',
  'bhai mere wale me bike ka mirror aur number plate thoda tedha bna',
  'blouse design thoda alag aya prompt se baki saree mast h',
  'ek photo me face match hua dusre wale me thoda mix ho gya',
  'poster ke text me thodi spelling galti aa rhi h gemini me',
];

const HINGLISH_MULTILINE: readonly string[] = [
  'Pehle maine low light wali selfie dali thi to sahi nhi bna tha.\nFir din ki clear photo upload ki to ekdum real DSLR jaisa nikla bhai\nFace bhi bilkul same rha',
  'Bhai ye prompt gemini me 2 baar run kiya.\nSecond wala result itna clean aya ki seedha insta dp lga liya\nHands aur eyes me koi glitch nhi aya',
  'Agar kisi ka face thoda alag aa rha hai to close-up portrait upload karo.\nAur sunglasses mat pehnna photo me\nEk baar me accurate match kr deta h',
  'Maine isme bas outfit ka color change kiya baki sab same rakha.\nSach me studio shoot jaisa look aa gya\nThanks bhai aise prompts aur dalo',
  'Chatgpt me thoda time lga approx 20 second.\nLekin jab image aayi to ekdum original photography lag rhi thi\nShadows bht natural h',
  'Bhai maine apne dost ki photo pe try kiya tha mazak me.\nAb wo khud link maang rha h ki kaha se banwaya\nEkdum real lagta h',
];

const HINGLISH_REQUEST_NO_EMOJI: readonly string[] = [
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
  'linkedin corporate blazer headshot ke aur prompts dalo bhai',
  'manali snowfall jacket aesthetic wala prompt add kr do please',
  'bhai vintage old money aesthetic male portrait aur chahiye',
  'ganpati visarjan ya dahi handi festival wala prompt dalo na',
  'bhai iphone mirror selfie cafe look wale aur prompts banao',
  'shadi reception sherwani look ke liye koi naya prompt dalo pls',
];

const HINGLISH_REQUEST_WITH_EMOJI: readonly string[] = [
  'bhai diwali sparkles aur ethnic wear ka couple prompt dalo na please ✨🪔',
  'kashmir shikara boat ride aesthetic wala prompt upload kro bhai ❤️🏔️',
  'bhai black suit mafia / gangster aesthetic wala prompt dalo na 😎🔥',
  'sunset beach aesthetic solo portrait prompt add kro pls 🌅✨',
  'mahadev / bholenath bhakt aesthetic ka koi naya prompt banao bhai 🙏🔱',
  'college farewell saree & suit look ka prompt chahiye yaar 😍✨',
  'cricket stadium jersey celebration look ka prompt dalo na bhai 🏏🔥',
  'aesthetic rainy window coffee shop portrait aur dalo pls ☕🌧️',
  'royal wedding dulha dulhan entry wala prompt kab daloge 💍❤️',
  'bhai neon gaming setup ke saath portrait prompt add kro 🎮🔥',
];

const INDIAN_ENGLISH_COMMENTS: readonly string[] = [
  'Tried in Gemini and the face matched really well',
  'Nice one bro worked on first try',
  'Looks super realistic, saved for later',
  'Tried with daylight selfie and it came out great',
  'Clean lighting and sharp details on first attempt',
];

const GEMINI_HINGLISH: readonly string[] = [
  'gemini me ek baar me face match ho gya bhai',
  'gemini pe try kro bht fast aur clean bnta h',
  'gemini me bas achi lighting wali solo photo dalna best aata h',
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

const AUTOMOTIVE_BIKE_NO_EMOJI: readonly string[] = [
  'bike ke tank aur wheel spokes bilkul real lag rhe h isme',
  'biker jacket aur road reflection bht natural aya h',
];

const AUTOMOTIVE_BIKE_EMOJI: readonly string[] = [
  'bullet wale pose me ekdum asli lag rha h bhai 🔥',
  'ladakh trip wali feel aa gyi bhai is photo me ❤️🔥',
];

const SAREE_TRADITIONAL_NO_EMOJI: readonly string[] = [
  'festive look ke liye best h ye jewellery details bhi sharp aayi',
  'saree border aur lighting ekdum natural studio look deti h',
];

const SAREE_TRADITIONAL_EMOJI: readonly string[] = [
  'saree ki pleats aur border ekdum real lag rhi h 😍',
  'mummy ko dikhaya to unko lga asli studio photo h 😂❤️',
];

const COUPLE_NO_EMOJI: readonly string[] = [
  'pre-wedding photoshoot jaisa feel aa rha h bhai',
  'dono photos me ek jaisi lighting rkhna tab zyada real lgta h',
];

const COUPLE_EMOJI: readonly string[] = [
  'dono ki alag alag clear photo upload ki aur mast couple pic ban gyi ❤️',
  'ekdum romantic movie poster jaisa look aaya h 😍✨',
];

const POSTER_COVER_NO_EMOJI: readonly string[] = [
  'typography aur cutout edges ekdum clean nikle h',
];

const POSTER_COVER_EMOJI: readonly string[] = [
  'magazine cover wala text aur cutout ekdum clean aya 🔥',
  'dosto ne sach me maan liya ki designer se edit kraya h 😂',
];

const ANIME_3D_NO_EMOJI: readonly string[] = [
  'face bhi pehchan me aa rha h aur 3d style bhi mast bna h',
  'colors aur glow bilkul animated movie jaisa aya',
];

const ANIME_3D_EMOJI: readonly string[] = [
  'bhai wallpaper ke liye ekdum bawal lag rha h 🔥',
  '3d render finish ekdum pixar movie jaisa nikla 🤩✨',
];

const TRAVEL_OUTDOOR_NO_EMOJI: readonly string[] = [
  'golden hour sunlight ekdum real lag rhi h koi fake filter nhi lgta',
  'outdoor daylight photo ke saath mast match krta h ye',
];

const TRAVEL_OUTDOOR_EMOJI: readonly string[] = [
  'dekh ke hi trip pe jane ka mann kr gya bhai ❤️',
  'sky aur sunlight tones ekdum DSLR jaise aye h 🌅🔥',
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

function generateUniqueIndianCommenterName(
  safeId: string,
  index: number,
  rng: () => number,
  usedNames: Set<string>
): string {
  const uniqueCode = fnv1aHash(`${safeId}::u::${index}`);
  const altCode = fnv1aHash(`${index}::tag::${safeId}`);

  for (let attempt = 0; attempt < 25; attempt++) {
    const roll = rng();
    const tag4 = String(((uniqueCode + attempt * 7919) % 8999) + 1000);
    const tag3 = String(((altCode + attempt * 3571) % 899) + 100);
    let candidate = '';

    if (roll < 0.3) {
      // Weird email-derived / random handles (like Shadow254, iphone 15 cover 482, redmi_note13_4821)
      const base = WEIRD_EMAIL_HANDLES[Math.floor(rng() * WEIRD_EMAIL_HANDLES.length)];
      if (base === 'Shadow') {
        candidate = `Shadow${(uniqueCode % 9000) + 254}`;
      } else if (base === 'iphone 15 cover') {
        candidate = `iphone 15 cover ${tag3}`;
      } else {
        const sep = rng() < 0.5 ? '_' : '';
        candidate = `${base}${sep}${tag4}`;
      }
    } else if (roll < 0.72) {
      // Casual lowercase Instagram/email-style Indian handles (huge collision-free space)
      const first = INDIAN_FIRST_NAMES[Math.floor(rng() * INDIAN_FIRST_NAMES.length)].toLowerCase();
      const last = INDIAN_LAST_NAMES[Math.floor(rng() * INDIAN_LAST_NAMES.length)].toLowerCase();
      const suffix = HANDLE_SUFFIXES[Math.floor(rng() * HANDLE_SUFFIXES.length)];
      const sep = rng() < 0.5 ? '.' : '_';
      candidate =
        rng() < 0.5
          ? `${first}${sep}${last}${sep}${tag4}`
          : `${first}${sep}${suffix}${sep}${tag4}`;
    } else {
      // Full realistic Indian display names (First M. Last or First Last + subtle numeric tag)
      const first = INDIAN_FIRST_NAMES[Math.floor(rng() * INDIAN_FIRST_NAMES.length)];
      const last = INDIAN_LAST_NAMES[Math.floor(rng() * INDIAN_LAST_NAMES.length)];
      const realisticInitials = 'ABDGJKMNPRSV';
      const midInitial = realisticInitials[(altCode + attempt) % realisticInitials.length];
      candidate =
        rng() < 0.35
          ? `${first} ${midInitial}. ${last} ${tag3}`
          : `${first} ${last} ${tag4}`;
    }

    if (!usedNames.has(candidate.toLowerCase())) {
      usedNames.add(candidate.toLowerCase());
      return candidate;
    }
  }

  const fallbackFirst = INDIAN_FIRST_NAMES[(uniqueCode + index) % INDIAN_FIRST_NAMES.length].toLowerCase();
  const fallbackName = `${fallbackFirst}_${((uniqueCode ^ altCode) % 89999) + 10000}`;
  usedNames.add(fallbackName.toLowerCase());
  return fallbackName;
}

interface WeightedPools {
  regularNoEmoji: string[];
  regularWithEmoji: string[];
  requestNoEmoji: string[];
  requestWithEmoji: string[];
}

function buildWeightedPools(context?: SeedCommentContext): WeightedPools {
  const title = (context?.title || '').toLowerCase();
  const category = (context?.category || '').toLowerCase();
  const aiTool = (context?.aiTool || '').toLowerCase();
  const combined = `${title} ${category}`;

  const regularNoEmoji: string[] = [
    ...HINGLISH_NO_EMOJI_SHORT,
    ...HINGLISH_NO_EMOJI_SHORT,
    ...HINGLISH_INCOMPLETE_NO_PUNCT,
    ...HINGLISH_MULTILINE,
    ...INDIAN_ENGLISH_COMMENTS,
  ];

  const regularWithEmoji: string[] = [
    ...HINGLISH_LIGHT_EMOJI,
    ...HINGLISH_LIGHT_EMOJI,
    ...HINGLISH_HEAVY_EMOJI,
  ];

  if (aiTool.includes('gemini')) {
    regularNoEmoji.push(...GEMINI_HINGLISH, ...GEMINI_HINGLISH);
  } else if (aiTool.includes('chatgpt') || aiTool.includes('gpt')) {
    regularNoEmoji.push(...CHATGPT_HINGLISH, ...CHATGPT_HINGLISH);
  } else if (aiTool.includes('midjourney')) {
    regularNoEmoji.push(...MIDJOURNEY_HINGLISH, ...MIDJOURNEY_HINGLISH);
  }

  if (/(bike|biker|enfield|yamaha|car|vehicle|automotive|motor|ride)/.test(combined)) {
    regularNoEmoji.push(...AUTOMOTIVE_BIKE_NO_EMOJI);
    regularWithEmoji.push(...AUTOMOTIVE_BIKE_EMOJI, ...AUTOMOTIVE_BIKE_EMOJI);
  }
  if (/(saree|lehenga|ethnic|traditional|kurta|festive|diwali)/.test(combined)) {
    regularNoEmoji.push(...SAREE_TRADITIONAL_NO_EMOJI);
    regularWithEmoji.push(...SAREE_TRADITIONAL_EMOJI, ...SAREE_TRADITIONAL_EMOJI);
  }
  if (/(couple|eyes|romantic|valentine|wedding)/.test(combined)) {
    regularNoEmoji.push(...COUPLE_NO_EMOJI);
    regularWithEmoji.push(...COUPLE_EMOJI, ...COUPLE_EMOJI);
  }
  if (/(poster|magazine|cover|sticker|gta|cutout|typography|graphic|logo)/.test(combined)) {
    regularNoEmoji.push(...POSTER_COVER_NO_EMOJI);
    regularWithEmoji.push(...POSTER_COVER_EMOJI, ...POSTER_COVER_EMOJI);
  }
  if (/(anime|manga|3d|cgi|fantasy|illustration|ghibli|pixar|cyberpunk|sci-fi)/.test(combined)) {
    regularNoEmoji.push(...ANIME_3D_NO_EMOJI);
    regularWithEmoji.push(...ANIME_3D_EMOJI, ...ANIME_3D_EMOJI);
  }
  if (/(travel|hanoi|street|outdoor|golden hour|beach|mountain|trip|city)/.test(combined)) {
    regularNoEmoji.push(...TRAVEL_OUTDOOR_NO_EMOJI);
    regularWithEmoji.push(...TRAVEL_OUTDOOR_EMOJI, ...TRAVEL_OUTDOOR_EMOJI);
  }

  return {
    regularNoEmoji,
    regularWithEmoji,
    requestNoEmoji: [...HINGLISH_REQUEST_NO_EMOJI],
    requestWithEmoji: [...HINGLISH_REQUEST_WITH_EMOJI],
  };
}

function pickFromBucket(
  bucket: string[],
  rng: () => number,
  usedTexts: Set<string>
): string {
  let text = bucket[Math.floor(rng() * bucket.length)];
  for (let retry = 0; retry < 20 && usedTexts.has(text); retry++) {
    text = bucket[Math.floor(rng() * bucket.length)];
  }
  return text;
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

  const seed = fnv1aHash(`zeena-comments-v3::${safeId}`);
  const rng = createRng(seed);

  // 4 to 12 comments per prompt
  const count = 4 + Math.floor(rng() * 9);

  const pools = buildWeightedPools(context);
  const usedNames = new Set<string>();
  const usedTexts = new Set<string>();

  // Anchor timestamps cleanly between Oct 2026 and Nov 30, 2026 (always in the past)
  const anchorMs = Date.UTC(2026, 10, 30, 16, 0, 0);
  let minAllowedMs = anchorMs - 45 * 24 * 60 * 60 * 1000;
  if (context?.postDate) {
    const parsedPostMs = Date.parse(context.postDate);
    if (Number.isFinite(parsedPostMs) && parsedPostMs < anchorMs && parsedPostMs > minAllowedMs) {
      minAllowedMs = parsedPostMs;
    }
  }
  const spanMs = Math.max(12 * 60 * 60 * 1000, anchorMs - minAllowedMs);

  // Plan slot roles:
  // 1) ~1% critique across the entire app
  // 2) ~30% prompt requests across the entire app
  // 3) At least 30% of comments inside EVERY prompt contain 1+ emojis
  const isCritiqueSlot = Array.from({ length: count }, (_, idx) => {
    return fnv1aHash(`${safeId}::critique::${idx}`) % 103 === 0;
  });

  const isRequestSlot = Array.from({ length: count }, (_, idx) => {
    if (isCritiqueSlot[idx]) return false;
    return rng() < 0.303;
  });

  const needsEmojiSlot = Array.from({ length: count }, (_, idx) => {
    if (isCritiqueSlot[idx]) return false;
    return rng() < 0.34;
  });

  const minEmojiRequired = Math.ceil(count * 0.3);
  let currentEmojiCount = needsEmojiSlot.filter(Boolean).length;
  if (currentEmojiCount < minEmojiRequired) {
    const candidateIndices = Array.from({ length: count }, (_, idx) => idx).filter(
      (idx) => !isCritiqueSlot[idx] && !needsEmojiSlot[idx]
    );
    // Deterministic Fisher-Yates shuffle
    for (let idx = candidateIndices.length - 1; idx > 0; idx--) {
      const swapIdx = Math.floor(rng() * (idx + 1));
      const tmp = candidateIndices[idx];
      candidateIndices[idx] = candidateIndices[swapIdx];
      candidateIndices[swapIdx] = tmp;
    }
    for (const idx of candidateIndices) {
      if (currentEmojiCount >= minEmojiRequired) break;
      needsEmojiSlot[idx] = true;
      currentEmojiCount++;
    }
  }

  const generated: PromptComment[] = [];

  for (let i = 0; i < count; i++) {
    const userName = generateUniqueIndianCommenterName(safeId, i, rng, usedNames);

    let text = '';
    if (isCritiqueSlot[i]) {
      text = pickFromBucket(HINGLISH_CRITIQUE_MISTAKES as string[], rng, usedTexts);
    } else if (isRequestSlot[i]) {
      text = pickFromBucket(
        needsEmojiSlot[i] ? pools.requestWithEmoji : pools.requestNoEmoji,
        rng,
        usedTexts
      );
    } else {
      text = pickFromBucket(
        needsEmojiSlot[i] ? pools.regularWithEmoji : pools.regularNoEmoji,
        rng,
        usedTexts
      );
    }
    usedTexts.add(text);

    const offsetFraction = rng();
    const createdMs = Math.floor(minAllowedMs + offsetFraction * spanMs);

    generated.push({
      id: `cmt_seed_${safeId}_${i}`,
      postId: safeId,
      userId: `seed_u_${safeId}_${i}`,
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
