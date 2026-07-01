// Типы и константы игры. Эти же типы продублированы на клиенте
// (client/src/types.ts) — держи их синхронными.

export type TraitKey =
  | 'bio'
  | 'profession'
  | 'health'
  | 'hobby'
  | 'phobia'
  | 'fact'
  | 'ability'
  | 'baggage';

export const TRAIT_ORDER: TraitKey[] = [
  'bio',
  'profession',
  'health',
  'hobby',
  'phobia',
  'fact',
  'ability',
  'baggage',
];

export const TRAIT_LABELS: Record<TraitKey, string> = {
  bio: 'Возраст и биология',
  profession: 'Профессия',
  health: 'Здоровье',
  hobby: 'Хобби',
  phobia: 'Фобия',
  fact: 'Факт (доп. инфа)',
  ability: 'Спец. возможность',
  baggage: 'Багаж',
};

export type Phase = 'lobby' | 'playing' | 'finished';
export type Stage = 'reveal' | 'vote' | null;

// Стиль игры: classic — реалистичный (PDF), crazy — мемный (v2), combined — обе колоды сразу.
export type GameStyle = 'classic' | 'crazy' | 'combined';

// ——— Спец-возможности (реальные механики) ———
export type AbilityType =
  | 'immunity' // иммунитет к ближайшему голосованию
  | 'doubleVote' // твой голос на ближайшем голосовании считается за два
  | 'revive' // вернуть последнего изгнанного игрока
  | 'skipVote' // сорвать текущее голосование (никого не выгоняют)
  | 'heal' // вылечить свою болезнь (заменить здоровье на «здоров»)
  | 'peek'; // подсмотреть одну закрытую характеристику другого игрока

export const ABILITY_LABELS: Record<AbilityType, string> = {
  immunity: 'Иммунитет к голосованию',
  doubleVote: 'Двойной голос',
  revive: 'Вернуть изгнанного',
  skipVote: 'Сорвать голосование',
  heal: 'Вылечиться',
  peek: 'Подсмотреть карту',
};

export interface Scenario {
  catastrophe: string;
  bunker: string;
}

// ——— Внутреннее состояние сервера ———

export interface Player {
  id: string; // стабильный clientId (живёт в localStorage браузера)
  socketId: string; // текущий socket.id (меняется при переподключении)
  name: string;
  avatar: string; // загруженная картинка-лого (data-URL) или ''
  isHost: boolean;
  connected: boolean;
  eliminated: boolean;
  traits: Record<TraitKey, string>;
  revealed: Record<TraitKey, boolean>;
  revealedThisRound: boolean;
  vote: string | null; // id игрока, за исключение которого голосует, во время голосования
  abilityType: AbilityType | null; // механика спецвозможности (если распознана)
  abilityUsed: boolean; // использована ли спецвозможность (раз за игру)
  immune: boolean; // защищён от ближайшего исключения
  doubleVote: boolean; // голос на ближайшем голосовании весит вдвое
}

export interface Room {
  code: string;
  hostId: string;
  phase: Phase;
  stage: Stage;
  round: number;
  turnId: string | null; // чей сейчас ход открывать карту
  style: GameStyle; // выбранный стиль игры
  capacity: number; // сколько мест в бункере (сколько выживут)
  votingInterval: number; // раз во сколько раундов открытия проходит голосование
  roundsSinceVote: number; // сколько раундов открытия прошло после последнего голосования
  scenario: Scenario | null;
  players: Player[];
  log: string[];
  lastEliminatedId: string | null;
}

// ——— Публичное состояние, которое уходит конкретному игроку ———

export interface RevealedTrait {
  key: TraitKey;
  label: string;
  value: string;
}

export interface SelfTrait extends RevealedTrait {
  revealed: boolean;
}

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: string; // загруженная картинка-лого (или '')
  art: string; // путь к арт-портрету (/avatars/<cat>/<n>.webp)
  isHost: boolean;
  connected: boolean;
  eliminated: boolean;
  hasVoted: boolean;
  isTurn: boolean;
  immune: boolean;
  revealedTraits: RevealedTrait[];
}

export interface AbilityInfo {
  type: AbilityType | null;
  label: string;
  used: boolean;
  canUse: boolean;
  needsTarget: boolean;
}

export interface PublicState {
  code: string;
  phase: Phase;
  stage: Stage;
  round: number;
  turnId: string | null;
  youId: string;
  isHost: boolean;
  style: GameStyle;
  capacity: number;
  activeCount: number;
  canStart: boolean;
  votingInterval: number;
  roundsUntilVote: number; // сколько раундов открытия осталось до голосования
  canSkipVote: boolean; // можно ли проголосовать за пропуск (пока есть что открывать)
  scenario: Scenario | null;
  players: PublicPlayer[];
  self: SelfTrait[] | null;
  ability: AbilityInfo | null;
  log: string[];
  lastEliminated: { id: string; name: string } | null;
}
