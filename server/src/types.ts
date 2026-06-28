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

export interface Scenario {
  catastrophe: string;
  bunker: string;
}

// ——— Внутреннее состояние сервера ———

export interface Player {
  id: string; // стабильный clientId (живёт в localStorage браузера)
  socketId: string; // текущий socket.id (меняется при переподключении)
  name: string;
  isHost: boolean;
  connected: boolean;
  eliminated: boolean;
  traits: Record<TraitKey, string>;
  revealed: Record<TraitKey, boolean>;
  revealedThisRound: boolean;
  vote: string | null; // id игрока, за исключение которого голосует, во время голосования
}

export interface Room {
  code: string;
  hostId: string;
  phase: Phase;
  stage: Stage;
  round: number;
  turnId: string | null; // чей сейчас ход открывать карту
  capacity: number; // сколько мест в бункере (сколько выживут)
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
  isHost: boolean;
  connected: boolean;
  eliminated: boolean;
  hasVoted: boolean;
  isTurn: boolean;
  revealedTraits: RevealedTrait[];
}

export interface PublicState {
  code: string;
  phase: Phase;
  stage: Stage;
  round: number;
  turnId: string | null;
  youId: string;
  isHost: boolean;
  capacity: number;
  activeCount: number;
  canStart: boolean;
  scenario: Scenario | null;
  players: PublicPlayer[];
  self: SelfTrait[] | null;
  log: string[];
  lastEliminated: { id: string; name: string } | null;
}
