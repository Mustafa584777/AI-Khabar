export type PreferredGender = 'male' | 'female';

export function normalizePreferredGenders(raw: unknown): PreferredGender[] {
  if (!Array.isArray(raw)) return [];
  const out: PreferredGender[] = [];
  if (raw.includes('male')) out.push('male');
  if (raw.includes('female')) out.push('female');
  return out;
}

export function inferPreferredGenders(
  promptText?: string,
  title?: string
): PreferredGender[] {
  const txt = typeof promptText === 'string' ? promptText : '';
  const full = `${txt} ${typeof title === 'string' ? title : ''}`;

  const hasHe = /\b(he|his|him|himself)\b/i.test(txt);
  const hasShe = /\b(she|her|hers|herself)\b/i.test(txt);

  if (hasHe && hasShe) return ['male', 'female'];
  if (hasHe) return ['male'];
  if (hasShe) return ['female'];

  if (/\b(couple|couples|bride and groom|husband and wife|male and female)\b/i.test(full)) {
    return ['male', 'female'];
  }

  const hasMale = /\b(man|men|mens|menswear|boy|boys|male|groom|gentleman|guy|guys|masculine|beard|mustache)\b/i.test(full);
  const hasFemale = /\b(woman|women|girl|girls|female|bride|lady|feminine|girly|saree|lehenga|dupatta|kurta|jhumka|bindi)\b/i.test(full);

  if (hasMale && hasFemale) return ['male', 'female'];
  if (hasMale && !hasFemale) return ['male'];
  if (hasFemale && !hasMale) return ['female'];

  return ['male', 'female'];
}

export function resolvePostPreferredGenders(
  post?: {
    preferredGender?: PreferredGender[];
    promptText?: string;
    title?: string;
  } | null
): PreferredGender[] {
  if (!post) return [];
  if (Array.isArray(post.preferredGender)) {
    return normalizePreferredGenders(post.preferredGender);
  }
  return inferPreferredGenders(post.promptText, post.title);
}
