import type { Player } from './types';

// Сколько арт-портретов в каждой категории (см. client/public/avatars/<cat>/<n>.webp).
export const AVATAR_COUNTS = { basic: 12, fatness: 5, leprosy: 12, thin: 11 } as const;
type Cat = keyof typeof AVATAR_COUNTS;

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function conditionFromText(text: string): Cat | null {
  const s = text.toLowerCase();
  if (/проказ|лепр/.test(s)) return 'leprosy';
  if (/ожирени|тучн|лишний вес|полная|полный|толст|обжор|120 кг/.test(s)) return 'fatness';
  if (/дистрофи|истощ|худощав|тощ|тюбик|анорекс|астеник|хрупк|спичк|исхудав|40 кг/.test(s)) return 'thin';
  return null;
}

/** Подбирает арт-портрет игрока по ОТКРЫТЫМ характеристикам (телосложение/болезнь).
 *  По умолчанию Basic; при открытии болезни/телосложения переключается. */
export function playerArt(p: Player): string {
  let cat: Cat = 'basic';
  const texts: string[] = [];
  if (p.revealed.bio) texts.push(p.traits.bio);
  if (p.revealed.health) texts.push(p.traits.health);
  for (const t of texts) {
    const c = conditionFromText(t);
    if (c === 'leprosy') {
      cat = 'leprosy'; // болезнь в приоритете
      break;
    }
    if (c) cat = c;
  }
  const count = AVATAR_COUNTS[cat];
  const idx = (hash(p.id) % count) + 1;
  return `/avatars/${cat}/${idx}.webp`;
}
