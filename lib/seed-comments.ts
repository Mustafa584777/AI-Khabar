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
  'Hands look slightly off in my output, had to regenerate once',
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
  'bhai mere wale me bike ka mirror aur number plate thoda tedha bna',
];

const SAREE_TRADITIONAL_HINGLISH: readonly string[] = [
  'saree ki pleats aur border ekdum real lag rhi h 😍',
  'festive look ke liye best h ye jewellery details bhi sharp aayi',
  'mummy ko dikhaya to unko lga asli studio photo h 😂❤️',
  'blouse design thoda alag aya prompt se baki saree mast h',
];

const COUPLE_HINGLISH: readonly string[] = [
  'dono ki alag alag clear photo upload ki aur mast couple pic ban gyi ❤️',
  'pre-wedding photoshoot jaisa feel aa rha h bhai',
  'dono photos me ek jaisi lighting rkhna tab zyada real lgta h',
  'ek photo me face match hua dusre wale me thoda mix ho gya',
];

const POSTER_COVER_HINGLISH: readonly string[] = [
  'magazine cover wala text aur cutout ekdum clean aya 🔥',
  'dosto ne sach me maan liya ki designer se edit kraya h 😂',
  'poster ke text me thodi spelling galti aa rhi h gemini me',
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
      const tag2 = String(((uniqueCode + attempt * 97) % 90) + 10);
      candidate =
        rng() < 0.35
          ? `${first} ${midInitial}. ${last} ${tag2}`
          : `${first} ${last} ${tag3}`;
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

function buildWeightedPool(context?: SeedCommentContext): string[] {
  const title = (context?.title || '').toLowerCase();
  const category = (context?.category || '').toLowerCase();
  const aiTool = (context?.aiTool || '').toLowerCase();
  const combined = `${title} ${category}`;

  // Maintain ~90% Hinglish across praise, tips, incomplete, stories, requests (critiques are injected per-post below at 1-2 per prompt)
  const pool: string[] = [
    ...HINGLISH_NO_EMOJI_SHORT,
    ...HINGLISH_NO_EMOJI_SHORT,
    ...HINGLISH_INCOMPLETE_NO_PUNCT,
    ...HINGLISH_MULTILINE,
    ...HINGLISH_HEAVY_EMOJI,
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

  const seed = fnv1aHash(`zeena-comments-v3::${safeId}`);
  const rng = createRng(seed);

  // Added 2-3 more comments per prompt (now 4 to 12 comments per prompt)
  const count = 4 + Math.floor(rng() * 9);

  const textPool = buildWeightedPool(context);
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

  const generated: PromptComment[] = [];

  for (let i = 0; i < count; i++) {
    const userName = generateUniqueIndianCommenterName(safeId, i, rng, usedNames);

    // Guarantee 1 critique/mistake comment per prompt (and a 2nd on larger threads) so feedback feels real, not overly negative
    let text = '';
    if (i === 1 || (i === 6 && count >= 8)) {
      text = HINGLISH_CRITIQUE_MISTAKES[Math.floor(rng() * HINGLISH_CRITIQUE_MISTAKES.length)];
    } else {
      text = textPool[Math.floor(rng() * textPool.length)];
    }
    for (let retry = 0; retry < 20 && usedTexts.has(text); retry++) {
      text = textPool[Math.floor(rng() * textPool.length)];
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
