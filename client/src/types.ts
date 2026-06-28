// Зеркало серверных публичных типов (server/src/types.ts).
// Держи синхронным с сервером.

export type TraitKey =
  | 'bio'
  | 'profession'
  | 'health'
  | 'hobby'
  | 'phobia'
  | 'fact'
  | 'ability'
  | 'baggage';

export type Phase = 'lobby' | 'playing' | 'finished';
export type Stage = 'reveal' | 'vote' | null;

export interface Scenario {
  catastrophe: string;
  bunker: string;
}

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
