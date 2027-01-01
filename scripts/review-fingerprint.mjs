import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// The review covers the compiled question, its explanation and referenced images.
export function reviewFingerprint(bank, question) {
  const hash = createHash('sha256').update(JSON.stringify([bank, question]));
  const images = new Set([...(question.assets ?? []), ...(question.material?.assets ?? [])]);
  for (const name of images) {
    const bytes = readFileSync('dist/packs/assets/' + bank + '/' + name);
    hash.update(createHash('sha256').update(bytes).digest());
  }
  return hash.digest('hex');
}
