import type { RevealedTrait } from '../types';

// Минималистичный SVG-портрет, который достраивается по мере открытия
// характеристик игрока. Раса/возраст берутся из «Биологии», состояние — из
// «Здоровья», остальные категории добавляют свои детали.

function getVal(traits: RevealedTrait[], key: string): string | null {
  const t = traits.find((x) => x.key === key);
  return t ? t.value.toLowerCase() : null;
}
function kw(s: string | null, ...words: string[]): boolean {
  return s ? words.some((w) => s.includes(w)) : false;
}

export default function Portrait({
  traits,
  size = 72,
}: {
  traits: RevealedTrait[];
  size?: number;
}) {
  const has = (key: string) => traits.some((t) => t.key === key);
  const bio = getVal(traits, 'bio');
  const health = getVal(traits, 'health');

  // ——— Раса / кожа / уши / клыки из биологии ———
  let skin = '#e7b48f';
  let pointyEars = false;
  let tusks = false;
  let fangs = false;
  let antenna = false;
  if (bio) {
    if (kw(bio, 'эльф')) { skin = '#f0dcc6'; pointyEars = true; }
    else if (kw(bio, 'орк', 'гоблин', 'тролль', 'огр')) { skin = '#86b25c'; tusks = true; }
    else if (kw(bio, 'вампир')) { skin = '#e4e8ee'; fangs = true; }
    else if (kw(bio, 'робот', 'киборг', 'андроид', 'дроид')) { skin = '#b7c1cb'; antenna = true; }
    else if (kw(bio, 'зомби')) { skin = '#9cc088'; }
    else if (kw(bio, 'мутант', 'оборотень', 'примат', 'орангутан', 'зверь')) { skin = '#bb8a5d'; }
    else if (kw(bio, 'демон', 'дьявол', 'сатир', 'чёрт', 'черт')) { skin = '#cf6a5a'; }
    else if (kw(bio, 'скелет', 'нежить', 'лич', 'призрак', 'дух')) { skin = '#dfe1e3'; }
    else if (kw(bio, 'дворф', 'гном')) { skin = '#e8b07a'; }
  }
  const ageMatch = bio ? bio.match(/(\d{1,4})\s*(?:лет|год)/) : null;
  const age = ageMatch ? parseInt(ageMatch[1], 10) : null;
  const old = age != null && age >= 60;
  const female = kw(bio, 'женщина', 'девушка', 'милфа', 'девочка', 'дама', 'бабка', 'фурри');

  // ——— Здоровье ———
  const scar = kw(health, 'порез', 'кров', 'рана', 'шрам', 'ожог', 'геморрой');
  const sick = kw(health, 'проказа', 'чесотк', 'паразит', 'холера', 'чума', 'вирус', 'жуть', 'гниль', 'инфекц', 'зараж');
  const bandage = kw(health, 'перелом', 'ушиб', 'травма', 'ранение', 'гипс', 'протез');
  const healthy = kw(health, 'здоров', 'идеально', 'отличн', 'крепк', 'иммунит');

  // ——— Прочие категории (по факту открытия) ———
  const phobia = has('phobia');
  const profession = has('profession');
  const ability = has('ability');
  const baggage = has('baggage');
  const fact = has('fact');
  const hobby = has('hobby');

  const hairColor = old ? '#cfd3d8' : female ? '#6b4a86' : '#5a4632';
  const showHair = !antenna && !kw(bio, 'скелет', 'лысый', 'агент 47');

  const stroke = '#3a2f28';

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label="Портрет игрока"
      style={{ display: 'block' }}
    >
      {/* фон-бейдж */}
      <circle cx="50" cy="50" r="48" fill="#18181b" stroke="#27272a" strokeWidth="2" />

      {/* уши */}
      {pointyEars ? (
        <>
          <path d="M26 44 L16 36 L28 50 Z" fill={skin} stroke={stroke} strokeWidth="1.5" />
          <path d="M74 44 L84 36 L72 50 Z" fill={skin} stroke={stroke} strokeWidth="1.5" />
        </>
      ) : (
        <>
          <ellipse cx="25" cy="54" rx="5" ry="7" fill={skin} stroke={stroke} strokeWidth="1.5" />
          <ellipse cx="75" cy="54" rx="5" ry="7" fill={skin} stroke={stroke} strokeWidth="1.5" />
        </>
      )}

      {/* голова */}
      <ellipse cx="50" cy="53" rx="26" ry="29" fill={skin} stroke={stroke} strokeWidth="2" />

      {/* волосы */}
      {showHair && (
        <path
          d="M24 50 Q26 24 50 24 Q74 24 76 50 Q66 36 50 36 Q34 36 24 50 Z"
          fill={hairColor}
        />
      )}

      {/* антенна робота */}
      {antenna && (
        <g stroke="#9aa3ad" strokeWidth="2">
          <line x1="50" y1="24" x2="50" y2="14" />
          <circle cx="50" cy="12" r="3" fill="#f5d76e" stroke="none" />
        </g>
      )}

      {/* морщины (возраст) */}
      {old && (
        <g stroke={stroke} strokeWidth="1" fill="none" opacity="0.5">
          <path d="M38 44 Q42 42 46 44" />
          <path d="M54 44 Q58 42 62 44" />
        </g>
      )}

      {/* глаза */}
      <ellipse cx="41" cy="52" rx="4.5" ry="5" fill="#fff" stroke={stroke} strokeWidth="1" />
      <ellipse cx="59" cy="52" rx="4.5" ry="5" fill="#fff" stroke={stroke} strokeWidth="1" />
      <circle cx="41" cy="53" r="2" fill="#222" />
      <circle cx="59" cy="53" r="2" fill="#222" />

      {/* брови: испуг при фобии, иначе обычные */}
      {phobia ? (
        <g stroke={stroke} strokeWidth="2" strokeLinecap="round" fill="none">
          <path d="M35 44 L46 47" />
          <path d="M65 44 L54 47" />
        </g>
      ) : (
        <g stroke={stroke} strokeWidth="2" strokeLinecap="round">
          <line x1="36" y1="45" x2="46" y2="45" />
          <line x1="54" y1="45" x2="64" y2="45" />
        </g>
      )}

      {/* капля пота при фобии */}
      {phobia && <path d="M70 46 q3 5 0 7 q-3 -2 0 -7 Z" fill="#6cb6ff" />}

      {/* рот */}
      {sick ? (
        <path d="M42 67 Q50 62 58 67" stroke={stroke} strokeWidth="2" fill="none" />
      ) : healthy ? (
        <path d="M42 65 Q50 72 58 65" stroke={stroke} strokeWidth="2" fill="none" />
      ) : (
        <line x1="43" y1="66" x2="57" y2="66" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      )}

      {/* клыки орка (вверх) */}
      {tusks && (
        <g fill="#fff" stroke={stroke} strokeWidth="0.7">
          <path d="M44 66 L42 60 L46 66 Z" />
          <path d="M56 66 L58 60 L54 66 Z" />
        </g>
      )}
      {/* клыки вампира (вниз) */}
      {fangs && (
        <g fill="#fff" stroke={stroke} strokeWidth="0.7">
          <path d="M45 66 L47 71 L49 66 Z" />
          <path d="M51 66 L53 71 L55 66 Z" />
        </g>
      )}

      {/* здоровые щёки */}
      {healthy && !sick && (
        <g fill="#ef9a9a" opacity="0.6">
          <circle cx="34" cy="60" r="3.5" />
          <circle cx="66" cy="60" r="3.5" />
        </g>
      )}
      {/* болезненные пятна */}
      {sick && (
        <g fill="#5f8f3a" opacity="0.7">
          <circle cx="35" cy="58" r="2.5" />
          <circle cx="63" cy="62" r="2" />
          <circle cx="58" cy="44" r="1.8" />
        </g>
      )}
      {/* шрам/порез */}
      {scar && <line x1="60" y1="44" x2="66" y2="56" stroke="#c0392b" strokeWidth="2" strokeLinecap="round" />}
      {/* повязка */}
      {bandage && (
        <g>
          <rect x="33" y="40" width="16" height="6" rx="1" fill="#f3ede1" transform="rotate(-18 41 43)" />
          <line x1="36" y1="40" x2="46" y2="46" stroke="#cbb994" strokeWidth="0.8" />
        </g>
      )}

      {/* шапка-профессия */}
      {profession && (
        <g>
          <rect x="30" y="26" width="40" height="5" rx="2" fill="#3b82f6" />
          <rect x="36" y="14" width="28" height="14" rx="3" fill="#2563eb" />
        </g>
      )}

      {/* искра-способность */}
      {ability && (
        <g transform="translate(80 22)" fill="#f5d76e">
          <path d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z" />
        </g>
      )}

      {/* факт — бейдж «!» */}
      {fact && (
        <g transform="translate(20 24)">
          <circle r="7" fill="#a855f7" />
          <text x="0" y="3.5" textAnchor="middle" fontSize="9" fill="#fff" fontFamily="sans-serif">!</text>
        </g>
      )}

      {/* хобби — звёздочка */}
      {hobby && (
        <g transform="translate(20 76)" fill="#34d399">
          <path d="M0 -5 L1.3 -1.3 L5 0 L1.3 1.3 L0 5 L-1.3 1.3 L-5 0 L-1.3 -1.3 Z" />
        </g>
      )}

      {/* багаж — сумка */}
      {baggage && (
        <g transform="translate(74 74)">
          <rect x="-8" y="-4" width="16" height="13" rx="2" fill="#a16207" stroke="#713f12" strokeWidth="1" />
          <path d="M-4 -4 Q0 -10 4 -4" fill="none" stroke="#713f12" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
}
