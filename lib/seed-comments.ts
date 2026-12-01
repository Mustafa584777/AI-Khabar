import { PromptComment } from '@/types/prompt';

export interface SeedCommentContext {
  title?: string;
  category?: string;
  aiTool?: string;
  postDate?: string;
  mediaType?: 'image' | 'video';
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
  'Varun', 'Vikas', 'Vikram', 'Vivek', 'Yash', 'Yusuf', 'Zoya', 'Abhishek', 'Aditi', 'Alok',
  'Ansh', 'Arpit', 'Chaitanya', 'Darshan', 'Dhruv', 'Ekta', 'Faizan', 'Gautam', 'Harshita', 'Himanshu',
  'Ishan', 'Jatin', 'Kiran', 'Kshitij', 'Lakshay', 'Madhav', 'Mayank', 'Mansi', 'Naveen', 'Nikita',
  'Parth', 'Piyush', 'Prashant', 'Radhika', 'Raghav', 'Rakshit', 'Richa', 'Roshni', 'Sachin', 'Saloni',
  'Sanika', 'Shashank', 'Shivam', 'Shubham', 'Sonam', 'Swati', 'Tanvi', 'Udit', 'Utkarsh', 'Vedant',
  'Vishal', 'Zaid',
];

const INDIAN_LAST_NAMES: readonly string[] = [
  'Sharma', 'Verma', 'Kumar', 'Patel', 'Gupta', 'Yadav', 'Nair', 'Rajput', 'Chauhan', 'Joshi',
  'Tiwari', 'Shaikh', 'Pandey', 'Kulkarni', 'Singh', 'Reddy', 'Deshmukh', 'Agarwal', 'Mishra', 'Thakur',
  'Bansal', 'Iyer', 'Khan', 'Ali', 'Kaur', 'Siddiqui', 'Menon', 'Kapoor', 'Jain', 'Roy',
  'Sen', 'Gill', 'Rao', 'Bhatia', 'Bose', 'Qureshi', 'Shetty', 'Malhotra', 'Choudhary',
  'Srivastava', 'Saxena', 'Dubey', 'Mehta', 'Desai', 'Chatterjee', 'Banerjee', 'Patil', 'Bhardwaj',
  'Rathore', 'Solanki', 'Khandelwal', 'Bhattacharya', 'Tripathi', 'Dwivedi', 'Soni', 'Prajapati',
  'Goswami', 'Ahirwar', 'Kushwaha', 'Maurya', 'Chhabra', 'Khanna', 'Bajaj', 'Arora', 'Awasthi', 'Shukla',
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
  's23_ultra_user',
  'pixel_fan_in',
  'jio_fiber_user',
  'chai_tapri',
  'vibe_checker',
  'metro_traveller',
];

const HANDLE_SUFFIXES: readonly string[] = [
  'edits', 'vfx', 'clicks', 'ai', 'psd', 'raw', 'studio', 'frames', 'creates', 'art', 'official',
  'snaps', 'visuals', 'fx', 'lens', 'zone', 'hub', 'reels', 'cuts', 'renders', 'lab', 'shots',
];

const LIGHT_EMOJIS: readonly string[] = [
  '🔥', '😍', '✨', '👌', '❤️', '🙌', '💯', '🤩', '😂', '😎', '🎬', '⚡', '💫', '👏', '🫶',
];

const HEAVY_EMOJI_CLUSTERS: readonly string[] = [
  '🔥🔥🔥😍', '😍😍😍👌🔥', '❤️❤️❤️🙌🔥', '🤯🔥🔥💥', '😍🥰✨💖', '😎🔥🔥💯',
  '🤩🔥👌✨', '🎬🔥🔥💯', '⚡🔥🔥🙌', '😍😍💕✨', '🙌🔥💯✨', '👌🔥🔥😍',
];

const REQUEST_EMOJIS: readonly string[] = [
  '✨', '🔥', '🙏', '😍', '❤️', '🙌', '💯', '🎬', '✨🔥', '❤️🙏', '😍✨', '🔥🙌',
];

// ---------------------------------------------------------------------------
// Deterministic Hashing & Combinatorial Helpers
// ---------------------------------------------------------------------------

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

function pickHashed<T>(arr: readonly T[], hash: number, salt = 0): T {
  const idx = ((hash + Math.imul(salt, 2654435761)) >>> 0) % arr.length;
  return arr[idx];
}

function applyHinglishLexicalVariants(text: string, h: number): string {
  let out = text;
  const v1 = h % 3;
  const v2 = (h >>> 3) % 3;
  const v3 = (h >>> 6) % 3;
  const v4 = (h >>> 9) % 3;
  const v5 = (h >>> 12) % 3;
  const v6 = (h >>> 15) % 3;

  if (v1 === 1) out = out.replace(/\bbht\b/g, 'bohot');
  else if (v1 === 2) out = out.replace(/\bbht\b/g, 'bahut');

  if (v2 === 1) out = out.replace(/\bh\b/g, 'hai');
  else if (v2 === 2) out = out.replace(/\bhai\b/g, 'h');

  if (v3 === 1) out = out.replace(/\bgya\b/g, 'gaya');
  else if (v3 === 2) out = out.replace(/\bgaya\b/g, 'gya');

  if (v4 === 1) out = out.replace(/\bkr\b/g, 'kar');
  else if (v4 === 2) out = out.replace(/\bkrna\b/g, 'karna');

  if (v5 === 1) out = out.replace(/\bmast\b/g, 'kadak');
  else if (v5 === 2) out = out.replace(/\bmast\b/g, 'solid');

  if (v6 === 1) out = out.replace(/\bekdum\b/g, 'bilkul');
  else if (v6 === 2) out = out.replace(/\bbilkul\b/g, 'ekdum');

  return out;
}

function extractCleanTopicCue(context?: SeedCommentContext): string | null {
  const title = (context?.title || '').toLowerCase();
  const category = (context?.category || '').toLowerCase();
  const combined = `${title} ${category}`;

  if (/(aura\s*farming)/.test(combined)) return 'aura farming';
  if (/(bullet|enfield)/.test(combined)) return 'bullet bike';
  if (/(bike|biker|yamaha|ktm|kawasaki|motor)/.test(combined)) return 'biker';
  if (/(g-?wagon|thar|fortuner|bmw|porsche|car|supercar)/.test(combined)) return 'car';
  if (/(saree)/.test(combined)) return 'saree';
  if (/(lehenga|dulhan|bridal)/.test(combined)) return 'lehenga';
  if (/(sherwani|kurta)/.test(combined)) return 'kurta';
  if (/(couple|pre-?wedding|romantic)/.test(combined)) return 'couple';
  if (/(diwali|diya|firework)/.test(combined)) return 'diwali';
  if (/(holi|rang|gulal)/.test(combined)) return 'holi';
  if (/(navratri|garba)/.test(combined)) return 'garba';
  if (/(kedarnath|mahadev|shiva|temple)/.test(combined)) return 'temple';
  if (/(blazer|suit|mafia|old money|corporate)/.test(combined)) return 'blazer';
  if (/(hoodie|streetwear|urban|street)/.test(combined)) return 'streetwear';
  if (/(beach|sunset|golden hour)/.test(combined)) return 'sunset';
  if (/(mountain|snow|manali|kashmir|ladakh)/.test(combined)) return 'mountain';
  if (/(rain|monsoon|umbrella)/.test(combined)) return 'rainy vibe';
  if (/(gym|fitness|workout)/.test(combined)) return 'gym';
  if (/(anime|ghibli|pixar|3d|cartoon)/.test(combined)) return '3d anime';
  if (/(poster|magazine|cover|gta)/.test(combined)) return 'magazine cover';
  if (/(neon|cyberpunk|gaming)/.test(combined)) return 'neon glow';
  if (/(cafe|coffee)/.test(combined)) return 'cafe';
  return null;
}

function detectIsVideoContext(context?: SeedCommentContext): boolean {
  if (context?.mediaType === 'video') return true;
  if (context?.mediaType === 'image') return false;
  const combined = `${context?.title || ''} ${context?.category || ''}`.toLowerCase();
  return /(\bvideo\b|\breel\b|\breels\b|kling|runway|\bveo\b|\bsora\b|motion\s*sync|face\s*swap\s*video|ai\s*video\s*editing)/.test(
    combined
  );
}

// ---------------------------------------------------------------------------
// 1. Globally Unique Indian Commenter Names & Handles
// ---------------------------------------------------------------------------

function generateUniqueIndianCommenterName(
  safeId: string,
  index: number,
  rng: () => number,
  usedNames: Set<string>
): string {
  const u1 = fnv1aHash(`uname1::${safeId}::${index}`);
  const u2 = fnv1aHash(`uname2::${index}::${safeId}`);
  const u3 = fnv1aHash(`uname3::${safeId}::${index * 31 + 7}`);

  const base36Chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const code2 =
    base36Chars[u1 % base36Chars.length] + base36Chars[(u2 >>> 4) % base36Chars.length];

  for (let attempt = 0; attempt < 25; attempt++) {
    const roll = rng();
    const tag5 = String(((u1 + attempt * 7919) % 89999) + 10000);
    const tag4 = String(((u2 + attempt * 3571) % 8999) + 1000);
    const tag3 = String(((u3 + attempt * 1999) % 899) + 100);
    let candidate = '';

    if (roll < 0.3) {
      // Weird email-derived / random handles (~30%)
      const base = WEIRD_EMAIL_HANDLES[(u1 + attempt * 13) % WEIRD_EMAIL_HANDLES.length];
      if (base === 'Shadow') {
        candidate = `Shadow${((u1 ^ u2) % 890000) + 10254}`;
      } else if (base === 'iphone 15 cover') {
        candidate = `iphone 15 cover ${tag5}`;
      } else {
        const sep = (u2 & 1) === 0 ? '_' : '';
        candidate = `${base}${sep}${tag4}${code2}`;
      }
    } else if (roll < 0.72) {
      // Casual lowercase Instagram/email-style Indian handles (~42%)
      const first =
        INDIAN_FIRST_NAMES[(u1 + attempt * 17) % INDIAN_FIRST_NAMES.length].toLowerCase();
      const last =
        INDIAN_LAST_NAMES[(u2 + attempt * 19) % INDIAN_LAST_NAMES.length].toLowerCase();
      const suffix = HANDLE_SUFFIXES[(u3 + attempt * 11) % HANDLE_SUFFIXES.length];
      const sep = (u1 & 1) === 0 ? '.' : '_';
      candidate =
        (u2 & 2) === 0
          ? `${first}${sep}${last}${sep}${tag4}${code2}`
          : `${first}${sep}${suffix}${sep}${tag4}${code2}`;
    } else {
      // Full realistic Indian display names (~28%)
      const first = INDIAN_FIRST_NAMES[(u2 + attempt * 23) % INDIAN_FIRST_NAMES.length];
      const last = INDIAN_LAST_NAMES[(u3 + attempt * 29) % INDIAN_LAST_NAMES.length];
      const realisticInitials = 'ABDGJKMNPRSV';
      const midInitial = realisticInitials[(u1 + attempt) % realisticInitials.length];
      const variant = u3 % 3;
      if (variant === 0) {
        candidate = `${first} ${midInitial}. ${last} ${tag4}`;
      } else if (variant === 1) {
        candidate = `${first} ${last} ${tag5}`;
      } else {
        candidate = `${first} ${last} · ${tag3}${code2}`;
      }
    }

    if (!usedNames.has(candidate.toLowerCase())) {
      usedNames.add(candidate.toLowerCase());
      return candidate;
    }
  }

  const fallbackFirst =
    INDIAN_FIRST_NAMES[(u1 + index) % INDIAN_FIRST_NAMES.length].toLowerCase();
  const fallbackName = `${fallbackFirst}_${((u1 ^ u2) % 899999) + 100000}${code2}`;
  usedNames.add(fallbackName.toLowerCase());
  return fallbackName;
}

// ---------------------------------------------------------------------------
// 2. Combinatorial Natural Photo Comment Pools
// ---------------------------------------------------------------------------

const PHOTO_OPENERS: readonly string[] = [
  '', '', '',
  'bhai ', 'bro ', 'yaar ', 'dosto ', 'arey wah, ', 'sach me, ', 'honest bolu to, ',
  'pehle doubt tha, par ', 'abhi check kiya, ', 'subah try kiya tha, ', 'rat ko test kiya, ',
  'bina soche run kiya, ', 'mere bhai, ', 'genuine feedback — ', 'sunno yaar, ',
];

const PHOTO_ACTIONS: readonly string[] = [
  'gemini me try kiya',
  'gemini 2.5 pe run kiya',
  'chatgpt me try kiya',
  'nano banana me bna liya',
  'normal phone selfie se banaya',
  'front camera pic upload krke dekha',
  'din ki dhoop wali photo lagayi',
  'bina chashme wali pic upload ki',
  'gallery ki purani photo dali',
  'clear close-up portrait diya',
  '1st try me hi chal gya',
  '2nd attempt me nikla',
  'bas outfit color change krke run kiya',
  'vertical ratio rkh ke try kiya',
  'same to same prompt copy kiya',
  'indoor wali selfie upload ki thi',
  'outdoor natural light wali photo dali',
  'thoda prompt tweak krke generate kiya',
];

const PHOTO_OBSERVATIONS: readonly string[] = [
  'face bilkul match ho gya',
  'ekdum real DSLR jaisa look aya h',
  'skin tone ekdum natural rha plastic nhi bna',
  'lighting aur shadows bht sahi aaye h',
  'hairline aur eyes bilkul sharp aayi',
  'background bokeh ekdum original lag rha h',
  'kapdo ka texture aur folds ekdum asli lage',
  'koi extra finger ya pixel glitch nhi aya',
  'pose aur expression bilkul accurate baithe',
  'color grading ekdum movie scene jaisi nikli',
  'bilkul studio photoshoot jaisa result mila',
  'insta dp aur story ke liye perfect bna h',
  'koi fake AI feel nhi aa rhi bilkul',
  'face detailing aur jawline ekdum crisp rhi',
  'bilkul asli photography lag rhi h',
  'contrast aur depth ekdum balanced aya h',
  'chhoti details aur textures bhi sharp aayi',
  'face cut aur smile same to same rhi',
  'dosto ne sach me maan liya asli shoot h',
  'dp lagate hi sab link maangne lage',
  'purane prompts se kaafi clean output diya',
  'low blur aur high clarity me image nikli',
  'eyes reflection aur skin grain bht realistic h',
  'background depth ekdum natural camera jaisi h',
];

const PHOTO_CLOSERS: readonly string[] = [
  'save kr liya baad ke liye',
  'ab tak ka best prompt laga mujhe',
  'dekh ke maza aa gya',
  'bas clear front photo upload krna',
  'sunglasses hata ke dalna best aata h',
  'thoda time lga par result worth it tha',
  '10 me se 10 h bhai',
  'seedha whatsapp dp lga liya',
  'bina kisi error ke ban gya',
  'aage bhi aise prompts dalte rho',
  'mummy ko dikhaya unko real photo lgi',
  'mera dost puch rha tha kaha shoot kraya',
  'zoom krke dekha fir bhi clean tha',
  'normal lighting wale pic pe bhi chal gya',
  'kisi ko pta hi nhi chala AI se bna h',
  'ek aur variation try krne wala hu',
  'bilkul mast vibe aa rhi h',
  'baki sab prompts se zyada natural lga',
  'portrait lovers ke liye must try h',
  'ekdum clean finish aaya h',
];

const PHOTO_NUANCES: readonly string[] = [
  'seedha copy paste krke',
  'bina kisi extra edit ke',
  'clear daylight pic lagake',
  'front angle photo se',
  'normal gallery selfie pe',
  'bina filter lagaye',
  'original face features ke saath',
  'first attempt me hi',
  'sharp resolution pe',
  'natural expression ke saath',
];

const PHOTO_INCOMPLETE_PART1: readonly string[] = [
  'bhai', 'bro', 'yaar', 'sach me', 'subah', 'raat ko', 'abhi just', 'dhoop me',
  'phone se', 'gallery wali', 'clear front', 'bina chashme wali', 'outfit change krke', 'same prompt',
];

const PHOTO_INCOMPLETE_PART2: readonly string[] = [
  'gemini pe try kiya', 'chatgpt me run kiya', 'nano banana me bnaya', 'selfie upload krke dekha',
  'lighting check ki', 'ratio 9:16 rkh ke dekha', 'close-up photo lagayi', '1st attempt me hi',
  '2nd try me nikla', 'background tweak krke dekha', 'normal pic pe chalaya', 'copy paste krke bnaya',
];

const PHOTO_INCOMPLETE_PART3: readonly string[] = [
  'ekdum mast nikla', 'face match sahi rha', 'kaafi realistic bna', 'bdiya output aa gya',
  'koi glitch nhi aya', 'natural skin rha', 'studio jaisa lga', 'insta dp ke liye best',
  'dosto ne pucha kaise bnaya', 'detailing sharp aayi', 'bilkul DSLR look aya', 'bina plastic feel ke',
];

const PHOTO_INCOMPLETE_PART4: readonly string[] = [
  'yaar', 'bhai', 'tabhi sahi bnta h', 'baki sab same rkha', 'try krta hu aur',
  'save kr liya', 'sahi lga mujhe', 'dekho tum bhi', 'worth try h', 'koi dikkat nhi', 'abhi check kro',
  'seedha dp lga li',
];

const PHOTO_INCOMPLETE_TAILS: readonly string[] = [
  'ek baar aur run krunga',
  'bina edit ke mast lga',
  'clean result mila',
  'friend ko bhi bheja',
  'sab match ho gya',
  'lighting top notch rhi',
  'koi fake look nhi',
  'bilkul original jaisa',
  'time waste nhi hua',
  'best prompt h ye',
];

const PHOTO_STORY_SETUP_A: readonly string[] = [
  'Pehle maine low light wali selfie dali thi',
  'Pehli baar me side angle photo upload ki thi',
  'Subah bina filter wali phone selfie try ki',
  'Chatgpt aur Gemini dono pe ek ek baar chalaya',
  'Gallery ki purani outdoor pic upload krke dekhi',
  'Dost bol rha tha AI me face kharab ho jata h',
  'Pehle lga skin tone thoda artificial ho jayega',
  'Maine bas kapdo ka color badal ke prompt copy kiya',
  'Thoda 20 second wait krna pda generate hone me',
  'Normal indoor bulb lighting wali photo dali thi',
  'Bina chashme aur cap wali clear portrait lagayi',
  'Raat ko bore ho rha tha to random try kiya',
];

const PHOTO_STORY_SETUP_B: readonly string[] = [
  'to utna clean result nhi aya tha.',
  'isliye pehle output me thoda mismatch tha.',
  'aur result itni jaldi ban ke samne aya.',
  'socha dekhte h kitna real lagta h.',
  'bina kisi prompt engineering ke direct paste krke.',
  'par test krte hi saara doubt khatam ho gya.',
];

const PHOTO_STORY_MID_A: readonly string[] = [
  'Fir din ki sharp photo upload ki',
  'Second try me jab output khula',
  'Lekin final image dekh ke',
  'Is baar shadows aur face alignment',
  'Hairline aur eyes ka detail',
  'Background depth aur skin grain',
  'Outfit folds aur sunlight reflection',
  'Studio shoot jaisi clarity aur pose',
  'Natural Indian complexion aur jawline',
  'Har chhoti detailing aur framing',
];

const PHOTO_STORY_MID_B: readonly string[] = [
  'to ekdum real DSLR portrait nikla',
  'bilkul original camera shoot lag rha tha',
  'ekdum natural aur realistic nikla bina plastic feel ke',
  'itna accurate match hua ki pehchan na mushkil tha',
  'bht crisp aur balanced shadows ke saath aya',
  'bilkul kisi pro photographer ke shoot jaisa lga',
];

const PHOTO_STORY_END_A: readonly string[] = [
  'Seedha insta dp pe lga liya',
  'Ghar walo ko dikhaya to unhe real photo lgi',
  'Ab dost puch rhe kaha shoot krwaya',
  'Save kr liya next profile update ke liye',
  '10 me se 10 result aya',
  'Thanks bhai itne clean prompts lane ke liye',
  'Maza aa gya bina kisi extra edit ke',
  'Kisi ko shaq bhi nhi hua AI edit h',
];

const PHOTO_STORY_END_B: readonly string[] = [
  'sab log prompt link maang rhe h',
  'aage bhi aise realistic prompts dalo',
  'first attempt me hi kaam ban gya',
  'ekdum natural vibe maintain rhi',
  'aur category wale bhi try krne wala hu',
  'sach me time save ho jata h isse',
];

const PHOTO_ENGLISH_PREFIX: readonly string[] = [
  '', 'Honestly, ', 'Surprisingly, ', 'Just tested — ', 'No exaggeration, ', 'Tried twice and ',
  'For anyone wondering, ', 'Quick review: ', 'Honestly speaking, ', 'Just tried it out — ',
  'Gotta say, ', 'Not gonna lie, ',
];

const PHOTO_ENGLISH_OPENERS: readonly string[] = [
  'ran this in Gemini',
  'tested this in ChatGPT',
  'used a clear daylight selfie',
  'tried with a normal phone photo',
  'copied the exact prompt as-is',
  'uploaded a clean front portrait',
  'tweaked just the outfit color',
  'ran it in Nano Banana',
  'tested with outdoor natural light',
  'tried a close-up without glasses',
  'used portrait framing on first try',
  'tested an evening indoor selfie',
  'paired it with a sharp studio headshot',
  'used a gallery photo from last month',
];

const PHOTO_ENGLISH_BODIES: readonly string[] = [
  'and facial proportions stayed completely accurate',
  'with clean lighting and natural skin texture',
  'and it looks just like a real DSLR portrait',
  'with sharp eyes and zero hand glitches',
  'and the background bokeh looks totally authentic',
  'and friends genuinely thought it was a studio shoot',
  'without smoothing out natural skin details',
  'and the shadows blended smoothly with the scene',
  'with crisp outfit folds and balanced contrast',
  'and zero plastic or over-processed look',
  'while keeping my natural jawline and expression intact',
  'with realistic depth of field and soft highlights',
];

const PHOTO_ENGLISH_DETAILS: readonly string[] = [
  '',
  'right from the first attempt',
  'even without changing any camera keywords',
  'despite uploading a regular phone selfie',
  'with crisp hairline and eye reflections',
  'better than most trending prompts here',
  'even when checked at full resolution',
  'with natural shadows around the face',
  'and natural colors throughout the frame',
  'without distorting ears or background details',
];

const PHOTO_ENGLISH_TAILS: readonly string[] = [
  '',
  'worked on the very first run',
  'totally worth bookmarking',
  'solid 10/10 prompt',
  'cleanest output I got today',
  'definitely keeping this saved',
  'super impressed with the realism',
  'zero artifacts when zoomed in',
  'great for profile pictures',
  'easy to customize too',
  'highly recommend using daylight pics',
  'instantly went onto my insta DP',
];

// ---------------------------------------------------------------------------
// 3. Combinatorial Natural VIDEO REFERENCE Comment Pools
// ---------------------------------------------------------------------------

const VIDEO_OPENERS: readonly string[] = [
  '', '', '',
  'bhai ', 'bro ', 'yaar ', 'dosto ', 'sach bolu to, ', 'reels ke liye try kiya, ',
  'reference video ke saath ', 'pehle lga face drift hoga, par ', 'abhi render krke dekha, ',
  'seriously, ', 'multi-shot dekh ke try kiya, ', 'honest review: ', 'aura check — ',
];

const VIDEO_ACTIONS: readonly string[] = [
  'reference video aur apni clear front photo upload ki',
  'source video clip ke saath bina chashme wali pic lagayi',
  'same reference clip pe apna face aur outfit sync kiya',
  'reference video ke motion ke saath apni portrait photo dali',
  'uploaded photo ke kapde rkh ke reference sequence run kiya',
  'kling / veo reference mode me ye prompt copy kiya',
  'runway / gemini video edit me reference clip ke saath test kiya',
  '1st render me soft tha fir HD front selfie lagayi',
  'reference video ke camera cuts aur angles ke hisaab se chalaya',
  'walking shot se lekar close-up tak same portrait photo diya',
  'reference footage ki timing aur rhythm rkh ke apna look dala',
  'original performer ka face hatane ke liye clean front pic upload ki',
  'reference clip ke saath apni solid outfit wali photo di',
  'instagram reel transition ke liye ye reference prompt test kiya',
  'shot-by-shot rules follow krke apni daylight photo upload ki',
  'reference video me jo movement thi uske saath face replace kiya',
];

const VIDEO_OBSERVATIONS: readonly string[] = [
  'har ek shot me face bilkul lock rha bilkul drift nhi hua',
  'walking shot se close-up aur seated scene tak identity ekdum same rhi',
  'reference performer ke purane baal aur face bilkul hat gye',
  'jacket aur blazer wale cut me wardrobe bhi exact match hua',
  'fast scene cuts ke beech me bhi koi morphing nhi hui',
  'motion blur me bhi face features aur jawline clear dikhe',
  'reference video ka camera angle aur pose ekdum same nikla',
  'frame-by-frame dekha kahin bhi skin tone badla nhi',
  'lighting transition ek shot se dusre shot me bilkul smooth rha',
  'expressions aur hand gestures reference video jaise exact aaye',
  'mere uploaded kapde poore video me intact rahe',
  'opening frame se last shot tak hairstyle bilkul consistent rhi',
  'dosto ko reel bheji to bole tune asli video shoot kab krwaya',
  'saare shots ka flow bina kisi glitch ke seamlessly connect ho gya',
  'close-up angle me eyes aur eyebrows bilkul meri photo jaise nikle',
  'reference clip ke background aur framing ke saath natural blend hua',
  'reels pe daalte hi log puchne lage kaunsa AI video tool use kiya',
  'slow-mo movement aur look ekdum cinematic movie cut jaisa aya',
  'hairline leak bilkul zero rhi kisi bhi angle pe',
  'head turn aur sideways gaze me bhi face shape bilkul stable rha',
];

const VIDEO_CLOSERS: readonly string[] = [
  'bas sharp front-facing photo upload krna best result aata h',
  'motion wale cuts me sunglasses mat pehnna face lock strong rehta h',
  'render hone me 1-2 minute lge par output worth it tha',
  'save kr liya abhi ek aur reference clip pe try krunga',
  'ab tak ka sabse accurate reference video prompt laga',
  'agar hairstyle leak ho to uploaded pic me forehead clear rkhna',
  'timing aur shot sequence bilkul original reel jaisi rhi',
  '9:16 export krke seedha insta reel upload kr di',
  '1st attempt me hi itna clean video edit ban gya',
  'aage bhi trending reels ke reference video prompts dalte rho',
  'koi flicker ya double-face glitch nhi aya kisi cut me',
  'wardrobe consistency ke liye solid outfit wali pic best chalti h',
  'background pacing aur transitions bilkul source video jaise nikle',
  '10 me se 10 h bhai ye reference video prompt',
  'camera pans bilkul original video se match ho gye',
  'ekdum studio reel edit jaisa flow nikla',
];

const VIDEO_NUANCES: readonly string[] = [
  'bina extra keyframes diye',
  'seedha reference prompt paste krke',
  'sharp daylight headshot lagake',
  'front angle portrait ke saath',
  'bina filter wali clear photo se',
  'original outfit colors rkh ke',
  '9:16 vertical mode me',
  'smooth motion setting pe',
  'first render me hi',
  'clean hairline wali pic deke',
];

const VIDEO_INCOMPLETE_PART1: readonly string[] = [
  'bhai', 'bro', 'yaar', 'reels ke liye', 'reference video pe', 'kling me', 'veo me',
  'clear front pic lagake', 'bina chashme ke', 'walking shot se', 'fast cut me bhi', 'uploaded outfit ke saath',
];

const VIDEO_INCOMPLETE_PART2: readonly string[] = [
  'reference clip sync ki', 'face swap try kiya', 'shot sequence run kiya', 'apna face aur hair lagaya',
  'motion follow kraya', 'transition test kiya', 'blazer shot check kiya', 'close-up render dekha',
  '1st try me chalaya', '2nd render krke dekha',
];

const VIDEO_INCOMPLETE_PART3: readonly string[] = [
  'zero face drift aya', 'har shot me face lock rha', 'ekdum smooth transition nikla',
  'original hair bilkul hat gye', 'koi flicker nhi aya', 'bdiya reel edit ban gya',
  'identity bilkul same rhi', 'camera angle exact match hua', 'skin tone stable rha', 'wardrobe clean bna',
];

const VIDEO_INCOMPLETE_PART4: readonly string[] = [
  'yaar', 'bhai', 'tabhi best aata h', 'save kr liya', 'reels pe dal diya',
  'try krke dekho', 'kaafi clean h', '10/10 result', 'mast flow aya', 'bina kisi cut glitch ke',
];

const VIDEO_INCOMPLETE_TAILS: readonly string[] = [
  'ek aur clip pe try krunga',
  'insta reels pe mast chala',
  'clean render mila',
  'dosto ko bhi bheja',
  'saare cuts sync rhe',
  'lighting natural rhi',
  'koi face blend nhi hua',
  'ekdum original vibe aayi',
  'render worth it tha',
  'best video prompt h ye',
];

const VIDEO_STORY_SETUP_A: readonly string[] = [
  'Pehle maine side-angle photo dali thi',
  'Reference video dekh ke lga multi-shot me face toot jayega',
  'Apni daylight wali clear front portrait aur reference clip lagayi',
  'Render hone me lagbhag 1 minute laga',
  'Iske shot-by-shot wardrobe instructions bilkul same copy kiye',
  'Pehli baar me hairstyle thodi blend hui thi kyuki pic soft thi',
  'Instagram reel ke liye clean reference edit dhundh rha tha',
  'Dost bol rha tha 6 shots ek saath stable nhi reh paate',
];

const VIDEO_STORY_SETUP_B: readonly string[] = [
  'to close-up cut me thoda mismatch aa gya tha.',
  'aur curiosity thi ki identity lock rhegi ya nhi.',
  'taaki walking aur blazer cuts me consistency bani rhe.',
  'par jab final video preview open hua to maza aa gya.',
  'bina reference performer ke baal mix hue.',
];

const VIDEO_STORY_MID_A: readonly string[] = [
  'Fir sharp front photo upload ki',
  'Jab render complete hua',
  'Opening walking shot se lekar',
  'Original performer ka face aur haircut',
  'Motion blur aur head turn me bhi',
  'Uploaded outfit poore sequence me',
  'Close-up gaze aur sideways shot me bhi',
  'Camera movement aur attitude',
];

const VIDEO_STORY_MID_B: readonly string[] = [
  'to har single frame me face ekdum lock rha',
  'ekdum seamless transition aur zero flicker dikha',
  '100% replace ho gya bina kisi identity leak ke',
  'bilkul reference video ki timing pe sync ho gya',
  'natural skin texture ke saath sharp nikal ke aya',
];

const VIDEO_STORY_END_A: readonly string[] = [
  'Reels pe post krte hi comments bhar gye',
  'Sach me ab tak ka best reference video prompt lga',
  'Aise hi multi-shot video prompts aur dalo',
  'Save kr liya next reel isi format me bnaunga',
  'Koi pta hi nhi kr paya AI se face swap kiya h',
  '10/10 execution h trending reel edits ke liye',
];

const VIDEO_STORY_END_B: readonly string[] = [
  'sab reference video aur prompt maang rhe h',
  'har cut bilkul crisp aur realistic aya',
  'bilkul professional editor wala feel de rha',
  'ab next trend pe bhi yahi workflow use krunga',
  'bht badiya kaam kiya h details pe',
];

const VIDEO_ENGLISH_PREFIX: readonly string[] = [
  '', 'Honestly, ', 'Surprisingly, ', 'For reels, ', 'Tested twice — ', 'Worth noting: ',
  'Quick review: ', 'Just rendered this — ', 'Not gonna lie, ', 'Best part: ',
];

const VIDEO_ENGLISH_OPENERS: readonly string[] = [
  'tested with the reference video',
  'uploaded my front portrait alongside the reference clip',
  'tried this multi-shot video prompt',
  'ran the reference sequence in video mode',
  'followed the shot-by-shot wardrobe rules',
  'tested this for an Instagram reel edit',
  'replaced the performer using my clear selfie',
  'rendered the full sequence in Kling/Veo style',
  'paired the source motion clip with a clean headshot',
  'kept only the reference camera cuts and actions',
  'checked every cut against the original footage',
  'synced my daylight portrait with the source clip',
];

const VIDEO_ENGLISH_BODIES: readonly string[] = [
  'and facial identity stayed locked across every cut',
  'with zero hairstyle leakage or morphing between shots',
  'and the wardrobe replacement stayed consistent in all frames',
  'while keeping the exact camera angles and motion timing',
  'and transitions came out super smooth without flicker',
  'and friends actually asked where we filmed the reel',
  'with crisp close-ups and stable skin tone throughout',
  'without blending with the original performer face',
  'and head turns stayed natural even in motion blur',
  'while keeping the uploaded outfit intact scene by scene',
];

const VIDEO_ENGLISH_DETAILS: readonly string[] = [
  '',
  'from the opening walk to the final frame',
  'even during fast camera movement',
  'without losing facial sharpness on wide shots',
  'and the lighting matched every scene cut',
  'with zero flickering along the hairline',
  'better than standard face-swap tools',
  'even in close-up gaze shots',
];

const VIDEO_ENGLISH_TAILS: readonly string[] = [
  '',
  'super clean video result',
  'zero face drift across cuts',
  'best reference video prompt here',
  'worked cleanly on first render',
  'definitely using this for reels',
  'frame consistency is spot on',
  'no weird artifacts during motion',
  'ready to post straight to reels',
  'saved this workflow for next edits',
];

// ---------------------------------------------------------------------------
// 4. Combinatorial ~1% Critiques (Photo & Video Reference)
// ---------------------------------------------------------------------------

const CRITIQUE_OPENERS: readonly string[] = [
  'bhai ', 'yaar ', 'bro ', 'honest bolu to, ', 'ek chhoti dikkat aayi: ', '', 'try kiya tha, par ', 'mere wale me ',
  'sach batau to, ', '2 baar dekha, par ', 'subah check kiya tha, ', 'generate to ho gya par ',
];

const PHOTO_CRITIQUE_ISSUES: readonly string[] = [
  'haath ki ungliyan thodi weird aa rhi thi',
  'chashma pehna tha photo me to face thoda change ho gya',
  'background thoda fake aur over-blurred lag rha tha',
  'poster ke text me thodi spelling mistake aa gyi',
  'outfit ka color prompt ke hisaab se exact nhi aya',
  'side face selfie pe kaam nhi kiya front photo mangta h',
  'skin thodi zyada smooth kr di AI ne natural texture kam rha',
  '2-3 baar generate kiya fir bhi ek eye thodi alag lag rhi thi',
  'natural skin tone ko thoda zyada bright kr diya isne',
  'vertical ratio dene ke baad bhi image upar se halka crop hui',
  'piche background me random extra log aa gye',
  'hairline thodi ajeeb aur cut si lag rhi thi forehead pe',
  'face par lighting thodi over-exposed aa rhi thi',
  'zoom krne pe ears aur accessories thode mix lagte h',
  'bike ka mirror aur small detail thoda tedha bna',
  'blouse / collar design thoda alag nikla reference se',
];

const VIDEO_CRITIQUE_ISSUES: readonly string[] = [
  'fast transition wale cut me 1-2 frame me face thoda blur hua',
  'dusre shot me original reference performer ke baal halke dikh gye',
  'walking shot sahi tha par sideways close-up me face thoda drift hua',
  'blazer wale scene me andar ki shirt ka color change ho gya',
  'indoor se outdoor cut hote time lighting flicker aa rha tha',
  'wide walking shot me distant face thoda soft aur less sharp lga',
  'pointing hand gesture me fingers ek frame ke liye ajeeb hui',
  'side-profile pic upload krne par face morphing dikh rhi thi',
  'sofa scene me background outfit thoda reference jaisa mix ho gya',
  'slow-mo render me hair edges thode jitter kr rhe the',
];

const CRITIQUE_CONDITIONS: readonly string[] = [
  '',
  'jab close-up angle dekha',
  'pehle render ke baad',
  'normal indoor selfie pe',
  'dark background pic lagane par',
  'full zoom krke check krne par',
  'mobile screen pe dekhne me',
  'jab 2nd output nikala',
];

const CRITIQUE_TAILS: readonly string[] = [
  '',
  '2 baar try kiya fir bhi same rha',
  'shayad meri photo low light thi isliye',
  'baki sab to mast bna h',
  'thoda prompt tweak krna pda',
  'chatgpt pe thoda better hua fir',
  'clear front pic se kam hota h shayad',
  'par overall look theek tha',
  'baki lighting sahi aayi thi',
  'next try me improve ho gya thoda',
];

// ---------------------------------------------------------------------------
// 5. Combinatorial ~30% Prompt Requests (Photo & Video Reference)
// ---------------------------------------------------------------------------

const REQUEST_OPENERS: readonly string[] = [
  '', '', 'bhai ', 'bro ', 'yaar ', 'pls bhai ', 'admin bhai ', 'ek request h ',
  'next post me ', 'please ', 'bhai log ke liye ', 'agar time mile to ',
  'kya aap ', 'ho sake to ', 'mere liye ', 'agla prompt ',
];

const REQUEST_QUALIFIERS: readonly string[] = [
  '', '', 'realistic ', 'cinematic ', 'aesthetic ', 'trending ', '4k DSLR ',
  'natural lighting ', 'dark moody ', 'soft golden ', 'desi style ', 'modern ',
  'retro ', 'high detail ',
];

const PHOTO_REQUEST_THEMES: readonly string[] = [
  'diwali traditional kurta aur diyas',
  'navratri garba chaniya choli',
  'holi colors aur festive couple',
  'raksha bandhan siblings traditional',
  'eid chand raat white kurta',
  'durga puja pandal saree look',
  'kedarnath mandir mahadev bhakt',
  'wedding haldi aur mehendi couple',
  'royal enfield bullet ladakh ride',
  'black saree rainy evening',
  'gym mirror selfie aesthetic',
  'birthday cake aur balloons girl portrait',
  '15 august tricolor independence theme',
  'night street luxury car aesthetic',
  'linkedin corporate blazer headshot',
  'manali snowfall winter jacket',
  'vintage old money male suit',
  'ganpati visarjan festive look',
  'iphone mirror cafe selfie',
  'shadi reception royal sherwani',
  'kashmir shikara boat ride',
  'black suit mafia gangster look',
  'sunset beach solo golden hour',
  'college farewell saree aur suit',
  'cricket stadium jersey celebration',
  'rainy window coffee shop',
  'royal dulha dulhan entry',
  'neon gaming room setup portrait',
  '90s retro bollywood film look',
  'rooftop city lights night portrait',
  'library cozy aesthetic reading',
  'taj mahal sunrise ethnic look',
  'monsoon umbrella street walk',
  'black and white studio dramatic shadow',
  'metro station cinematic evening',
  'superbike helmet night highway',
  'varanasi ghat evening aarti look',
  'pahadi trek backpack sunrise',
  'goa beach floral shirt aesthetic',
  'diwali sparklers ethnic couple',
  'vrindavan holi phoolon wali',
  'kurta pajama desi village sunset',
  'hoodie urban night neon sign',
  'graduation gown celebration portrait',
  'mirror selfie luxury hotel lobby',
  'vintage polaroid frame best friends',
  'cyberpunk glowing glasses portrait',
  'indian army tribute patriotic edit',
  'kashi ghat boat ride sunrise',
  'shimla mall road winter walk',
  'vintage royal palace courtyard',
  'guitar rooftop evening aesthetic',
  'monochrome editorial magazine cover',
  'traditional bengali saree sindoor khela',
  'punjabi turban royal kurta look',
  'south indian temple veshti look',
  'rainy car window bokeh portrait',
  'street cricket gully boys look',
  'late night chai tapri aesthetic',
  'autumn park fallen leaves walk',
];

const PHOTO_REQUEST_FORMATS: readonly string[] = [
  'wala prompt',
  'aesthetic wala prompt',
  'theme ka naya prompt',
  'look ke liye prompt',
  'jaisa trending prompt',
  'special prompt',
  'ka gemini prompt',
  'ke liye chatgpt prompt',
  'ka couple version',
  'ka solo HD portrait prompt',
  'wala night prompt',
  'ka DSLR portrait prompt',
  'type ka realistic prompt',
  'ke upar ek prompt',
];

const VIDEO_REQUEST_THEMES: readonly string[] = [
  'aura farming jaisa 6-shot blazer',
  'royal enfield bike slow-mo entry',
  'g-wagon car door open attitude',
  'couple pre-wedding slow motion transition',
  'gym transformation before-after',
  'hindi song beat-sync walking',
  'saree cinematic twirl aur wind effect',
  'diwali sparklers slow-mo night',
  'manali snowfall jacket walk',
  'black suit mafia slow-mo corridor',
  'cricket stadium entry celebration',
  'rainy street umbrella cinematic walk',
  'college farewell reel transition',
  'wedding haldi dhol dance entry',
  'neon cyberpunk night street walk',
  'old money vintage car drive',
  'kedarnath temple morning fog walk',
  'superbike highway night chase',
  'cafe window coffee aesthetic slow-mo',
  'hoodie street transition beat drop',
  'dulha dulhan royal entry slow-mo',
  'beach sunset hair flip transition',
  'mirror outfit change transition',
  'office glow-up blazer transformation',
  'navratri garba spinning slow-mo',
  'rooftop golden hour camera orbit',
  'thar offroad entry slow-mo',
  'retro bollywood rain walk',
  'taj mahal sunrise pan shot',
  'airport arrival travel vlog transition',
  'varanasi aarti night slow-mo',
  'luxury watch wrist flex cut',
];

const VIDEO_REQUEST_FORMATS: readonly string[] = [
  'wala reference video prompt',
  'ka face swap video prompt',
  'type ka reel transition prompt',
  'wala multi-shot video editing prompt',
  'jaisa slow-mo reference prompt',
  'ke liye kling / veo video prompt',
  'ka seamless cut video prompt',
  'wala instagram trending video prompt',
  'ke liye reference clip prompt',
  'ka cinematic reel prompt',
];

const REQUEST_VERBS: readonly string[] = [
  'dalo na',
  'upload kro',
  'add kr do',
  'banao na',
  'kab daloge',
  'bhi add krna',
  'chahiye tha',
  'milega kya',
  'post kr do',
  'share kro',
  'bana ke dalo',
  'bhi lao',
  'upload kr do',
  'lagao site pe',
];

const REQUEST_TAILS: readonly string[] = [
  '', '', ' please', ' yaar', ' bhai', ' jaldi', ' next week', ' zarur', ' wait kr rha hu', ' try krna h',
  ' bhai pls', ' abhi',
];

// ---------------------------------------------------------------------------
// 6. Generators for Each Slot Type
// ---------------------------------------------------------------------------

function formatEmojiSuffix(hasEmoji: boolean, h: number, heavyBias = false): string {
  if (!hasEmoji) return '';
  if (heavyBias || h % 5 === 0) {
    return ` ${pickHashed(HEAVY_EMOJI_CLUSTERS, h, 31)}`;
  }
  const e1 = pickHashed(LIGHT_EMOJIS, h, 17);
  if ((h & 3) === 0) {
    const e2 = pickHashed(LIGHT_EMOJIS, h >>> 5, 29);
    return e1 === e2 ? ` ${e1}` : ` ${e1}${e2}`;
  }
  return ` ${e1}`;
}

function buildPhotoRegularComment(
  safeId: string,
  index: number,
  hasEmoji: boolean,
  context?: SeedCommentContext
): string {
  const h1 = fnv1aHash(`p1::${safeId}::${index}`);
  const h2 = fnv1aHash(`p2::${index}::${safeId}`);
  const h3 = fnv1aHash(`p3::${safeId}::${index * 13 + 5}`);
  const h4 = fnv1aHash(`p4::${index * 7 + 3}::${safeId}`);
  const h5 = fnv1aHash(`p5::${safeId}::${index * 37 + 19}`);
  const h6 = fnv1aHash(`p6::${index * 53 + 29}::${safeId}`);

  const styleRoll = h1 % 100;
  const topicCue = extractCleanTopicCue(context);
  const aiTool = (context?.aiTool || '').toLowerCase();

  // ~10% natural Indian English
  if (styleRoll < 10) {
    const p = pickHashed(PHOTO_ENGLISH_PREFIX, h4, 2);
    const o = pickHashed(PHOTO_ENGLISH_OPENERS, h6, 3);
    const b = pickHashed(PHOTO_ENGLISH_BODIES, h2, 7);
    const d = pickHashed(PHOTO_ENGLISH_DETAILS, h5, 13);
    const t = pickHashed(PHOTO_ENGLISH_TAILS, h3, 11);
    const topicInsert = topicCue && (h4 % 3 === 0) ? ` (${topicCue})` : '';
    const detailPart = d ? ` ${d}` : '';
    const base = t
      ? `${p}${o}${topicInsert} ${b}${detailPart} — ${t}`
      : `${p}${o}${topicInsert} ${b}${detailPart}`;
    return `${base}${formatEmojiSuffix(hasEmoji, h3 ^ h5 ^ h6)}`;
  }

  // ~12% multi-line 2-3 line Hinglish story
  if (styleRoll < 22) {
    const s1 = `${pickHashed(PHOTO_STORY_SETUP_A, h6, 5)} ${pickHashed(PHOTO_STORY_SETUP_B, h2, 7)}`;
    const s2 = `${pickHashed(PHOTO_STORY_MID_A, h3, 9)} ${pickHashed(PHOTO_STORY_MID_B, h4, 11)}`;
    const s3 = `${pickHashed(PHOTO_STORY_END_A, h5, 13)}, ${pickHashed(PHOTO_STORY_END_B, h2 ^ h6, 17)}`;
    const combined = `${s1}\n${s2}\n${s3}${formatEmojiSuffix(hasEmoji, h3 ^ h5 ^ h6)}`;
    return applyHinglishLexicalVariants(combined, h2 ^ h4 ^ h5 ^ h6);
  }

  // ~14% incomplete / no-punctuation casual short
  if (styleRoll < 36) {
    const p1 = pickHashed(PHOTO_INCOMPLETE_PART1, h6, 7);
    const p2 = pickHashed(PHOTO_INCOMPLETE_PART2, h2, 11);
    const p3 = pickHashed(PHOTO_INCOMPLETE_PART3, h3, 13);
    const p4 = pickHashed(PHOTO_INCOMPLETE_PART4, h4, 17);
    const p5 = pickHashed(PHOTO_INCOMPLETE_TAILS, h5, 19);
    const tag = topicCue && (h5 % 3 === 0) ? ` ${topicCue} me` : '';
    const sep = h5 % 2 === 0 ? ' ' : ' — ';
    const raw = `${p1} ${p2}${tag}${sep}${p3} ${p4} ${p5}${formatEmojiSuffix(hasEmoji, h3 ^ h5 ^ h6)}`;
    return applyHinglishLexicalVariants(raw, h3 ^ h4 ^ h5 ^ h6);
  }

  // ~64% rich combinatorial Hinglish reaction
  const opener = pickHashed(PHOTO_OPENERS, h6, 13);
  let action = pickHashed(PHOTO_ACTIONS, h2, 17);
  if (h4 % 4 === 0) {
    if (aiTool.includes('chatgpt') || aiTool.includes('gpt')) {
      action = h2 % 2 === 0 ? 'chatgpt pe run kiya' : 'chatgpt me try kiya';
    } else if (aiTool.includes('midjourney')) {
      action = 'midjourney me generate kiya';
    } else if (aiTool.includes('gemini')) {
      action = h2 % 2 === 0 ? 'gemini me try kiya' : 'gemini 2.5 pe run kiya';
    }
  }
  const nuance = (h6 & 1) === 0 ? ` ${pickHashed(PHOTO_NUANCES, h4, 29)}` : '';
  const obs = pickHashed(PHOTO_OBSERVATIONS, h3, 19);
  const closer = pickHashed(PHOTO_CLOSERS, h5, 23);

  const topicPrefix =
    topicCue && (h4 % 3 === 1) ? `ye ${topicCue} wala look ` : '';
  const joiner = h5 % 2 === 0 ? ', ' : ' aur ';
  const tailPart = h4 % 2 === 0 ? `, ${closer}` : ` — ${closer}`;

  const sentence = `${opener}${topicPrefix}${action}${nuance}${joiner}${obs}${tailPart}${formatEmojiSuffix(
    hasEmoji,
    h3 ^ h5 ^ h6,
    (h6 % 6) === 0
  )}`;
  return applyHinglishLexicalVariants(sentence, h1 ^ h3 ^ h4 ^ h5 ^ h6);
}

function buildVideoReferenceComment(
  safeId: string,
  index: number,
  hasEmoji: boolean,
  context?: SeedCommentContext
): string {
  const h1 = fnv1aHash(`v1::${safeId}::${index}`);
  const h2 = fnv1aHash(`v2::${index}::${safeId}`);
  const h3 = fnv1aHash(`v3::${safeId}::${index * 19 + 3}`);
  const h4 = fnv1aHash(`v4::${index * 11 + 5}::${safeId}`);
  const h5 = fnv1aHash(`v5::${safeId}::${index * 41 + 13}`);
  const h6 = fnv1aHash(`v6::${index * 59 + 31}::${safeId}`);

  const styleRoll = h1 % 100;
  const topicCue = extractCleanTopicCue(context);

  // ~10% natural Indian English video reference comment
  if (styleRoll < 10) {
    const p = pickHashed(VIDEO_ENGLISH_PREFIX, h4, 2);
    const o = pickHashed(VIDEO_ENGLISH_OPENERS, h6, 3);
    const b = pickHashed(VIDEO_ENGLISH_BODIES, h2, 7);
    const d = pickHashed(VIDEO_ENGLISH_DETAILS, h5, 13);
    const t = pickHashed(VIDEO_ENGLISH_TAILS, h3, 11);
    const topicNote = topicCue && (h4 % 3 === 0) ? ` for this ${topicCue} edit` : '';
    const detailPart = d ? ` ${d}` : '';
    const base = t
      ? `${p}${o}${topicNote} ${b}${detailPart} — ${t}`
      : `${p}${o}${topicNote} ${b}${detailPart}`;
    return `${base}${formatEmojiSuffix(hasEmoji, h3 ^ h5 ^ h6)}`;
  }

  // ~14% multi-line 2-3 line Hinglish video story
  if (styleRoll < 24) {
    const s1 = `${pickHashed(VIDEO_STORY_SETUP_A, h6, 5)} ${pickHashed(VIDEO_STORY_SETUP_B, h2, 7)}`;
    const s2 = `${pickHashed(VIDEO_STORY_MID_A, h3, 9)} ${pickHashed(VIDEO_STORY_MID_B, h4, 11)}`;
    const s3 = `${pickHashed(VIDEO_STORY_END_A, h5, 13)}, ${pickHashed(VIDEO_STORY_END_B, h2 ^ h6, 17)}`;
    const combined = `${s1}\n${s2}\n${s3}${formatEmojiSuffix(hasEmoji, h3 ^ h5 ^ h6)}`;
    return applyHinglishLexicalVariants(combined, h2 ^ h4 ^ h5 ^ h6);
  }

  // ~12% short incomplete video comment
  if (styleRoll < 36) {
    const p1 = pickHashed(VIDEO_INCOMPLETE_PART1, h6, 7);
    const p2 = pickHashed(VIDEO_INCOMPLETE_PART2, h2, 11);
    const p3 = pickHashed(VIDEO_INCOMPLETE_PART3, h3, 13);
    const p4 = pickHashed(VIDEO_INCOMPLETE_PART4, h4, 17);
    const p5 = pickHashed(VIDEO_INCOMPLETE_TAILS, h5, 19);
    const tag = topicCue && (h5 % 3 === 0) ? ` (${topicCue})` : '';
    const sep = h5 % 2 === 0 ? ' ' : ' — ';
    const raw = `${p1} ${p2}${tag}${sep}${p3} ${p4} ${p5}${formatEmojiSuffix(hasEmoji, h3 ^ h5 ^ h6)}`;
    return applyHinglishLexicalVariants(raw, h3 ^ h4 ^ h5 ^ h6);
  }

  // ~64% rich combinatorial Hinglish reference-video comment
  const opener = pickHashed(VIDEO_OPENERS, h6, 13);
  const action = pickHashed(VIDEO_ACTIONS, h2, 17);
  const nuance = (h6 & 1) === 0 ? ` ${pickHashed(VIDEO_NUANCES, h4, 29)}` : '';
  const obs = pickHashed(VIDEO_OBSERVATIONS, h3, 19);
  const closer = pickHashed(VIDEO_CLOSERS, h5, 23);

  const topicPrefix =
    topicCue && (h4 % 3 === 1) ? `ye ${topicCue} wale edit me ` : '';
  const joiner = h5 % 2 === 0 ? ', ' : ' aur ';
  const tailPart = h4 % 2 === 0 ? `, ${closer}` : ` — ${closer}`;

  const sentence = `${opener}${topicPrefix}${action}${nuance}${joiner}${obs}${tailPart}${formatEmojiSuffix(
    hasEmoji,
    h3 ^ h5 ^ h6,
    (h6 % 6) === 0
  )}`;
  return applyHinglishLexicalVariants(sentence, h1 ^ h3 ^ h4 ^ h5 ^ h6);
}

function buildRequestComment(
  safeId: string,
  index: number,
  hasEmoji: boolean,
  isVideo: boolean
): string {
  const h1 = fnv1aHash(`req1::${safeId}::${index}`);
  const h2 = fnv1aHash(`req2::${index}::${safeId}`);
  const h3 = fnv1aHash(`req3::${safeId}::${index * 23 + 11}`);
  const h4 = fnv1aHash(`req4::${index * 17 + 1}::${safeId}`);

  const opener = pickHashed(REQUEST_OPENERS, h1, 5);
  const qualifier = pickHashed(REQUEST_QUALIFIERS, h4, 3);
  const theme = isVideo
    ? pickHashed(VIDEO_REQUEST_THEMES, h2, 7)
    : pickHashed(PHOTO_REQUEST_THEMES, h2, 7);
  const format = isVideo
    ? pickHashed(VIDEO_REQUEST_FORMATS, h3, 11)
    : pickHashed(PHOTO_REQUEST_FORMATS, h3, 11);
  const verb = pickHashed(REQUEST_VERBS, h1 ^ h4, 13);
  const tail = pickHashed(REQUEST_TAILS, h2 ^ h4, 17);

  const endEmoji = hasEmoji ? ` ${pickHashed(REQUEST_EMOJIS, h3 ^ h4, 19)}` : '';
  const raw = `${opener}${qualifier}${theme} ${format} ${verb}${tail}${endEmoji}`;
  return applyHinglishLexicalVariants(raw, h1 ^ h2 ^ h4);
}

function buildCritiqueComment(
  safeId: string,
  index: number,
  isVideo: boolean
): string {
  const h1 = fnv1aHash(`crit1::${safeId}::${index}`);
  const h2 = fnv1aHash(`crit2::${index}::${safeId}`);
  const h3 = fnv1aHash(`crit3::${safeId}::${index * 29 + 5}`);
  const h4 = fnv1aHash(`crit4::${index * 43 + 9}::${safeId}`);

  const opener = pickHashed(CRITIQUE_OPENERS, h1, 3);
  const issue = isVideo
    ? pickHashed(VIDEO_CRITIQUE_ISSUES, h2, 7)
    : pickHashed(PHOTO_CRITIQUE_ISSUES, h2, 7);
  const cond = pickHashed(CRITIQUE_CONDITIONS, h4, 13);
  const tail = pickHashed(CRITIQUE_TAILS, h3, 11);
  const condPart = cond ? `, ${cond}` : '';
  const tailPart = tail ? ` — ${tail}` : '';
  return applyHinglishLexicalVariants(`${opener}${issue}${condPart}${tailPart}`, h1 ^ h2 ^ h3 ^ h4);
}

// ---------------------------------------------------------------------------
// 7. Public API
// ---------------------------------------------------------------------------

export function getSeededCommentsForPost(
  postId: string,
  context?: SeedCommentContext
): PromptComment[] {
  const safeId = String(postId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 120);
  if (!safeId) return [];

  const isVideo = detectIsVideoContext(context);
  const seed = fnv1aHash(`zeena-comments-v4::${safeId}`);
  const rng = createRng(seed);

  // 4 to 12 comments per prompt
  const count = 4 + Math.floor(rng() * 9);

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
    return fnv1aHash(`${safeId}::critique::${idx}`) % 99 === 0;
  });

  const isRequestSlot = Array.from({ length: count }, (_, idx) => {
    if (isCritiqueSlot[idx]) return false;
    return rng() < 0.305;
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
    for (let attempt = 0; attempt < 10; attempt++) {
      const saltIdx = i + attempt * 97;
      if (isCritiqueSlot[i]) {
        text = buildCritiqueComment(safeId, saltIdx, isVideo);
      } else if (isRequestSlot[i]) {
        text = buildRequestComment(safeId, saltIdx, needsEmojiSlot[i], isVideo);
      } else if (isVideo) {
        text = buildVideoReferenceComment(safeId, saltIdx, needsEmojiSlot[i], context);
      } else {
        text = buildPhotoRegularComment(safeId, saltIdx, needsEmojiSlot[i], context);
      }

      const norm = text.trim().toLowerCase();
      if (!usedTexts.has(norm)) {
        usedTexts.add(norm);
        break;
      }
    }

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
