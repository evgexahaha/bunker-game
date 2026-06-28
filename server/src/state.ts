import type { Player, PublicPlayer, PublicState, Room, SelfTrait } from './types';
import { TRAIT_LABELS, TRAIT_ORDER } from './types';
import { activePlayers } from './rooms';

function revealedTraits(player: Player) {
  return TRAIT_ORDER.filter((key) => player.revealed[key]).map((key) => ({
    key,
    label: TRAIT_LABELS[key],
    value: player.traits[key],
  }));
}

function selfTraits(player: Player): SelfTrait[] {
  return TRAIT_ORDER.map((key) => ({
    key,
    label: TRAIT_LABELS[key],
    value: player.traits[key],
    revealed: player.revealed[key],
  }));
}

function publicPlayer(room: Room, p: Player): PublicPlayer {
  return {
    id: p.id,
    name: p.name,
    isHost: p.id === room.hostId,
    connected: p.connected,
    eliminated: p.eliminated,
    hasVoted: room.stage === 'vote' && !p.eliminated ? p.vote !== null : false,
    isTurn: room.turnId === p.id,
    revealedTraits: revealedTraits(p),
  };
}

/** Собирает состояние комнаты с точки зрения конкретного игрока. */
export function buildState(room: Room, viewerId: string): PublicState {
  const me = room.players.find((p) => p.id === viewerId);
  const present = room.players.filter((p) => p.connected).length;
  const last = room.lastEliminatedId
    ? room.players.find((p) => p.id === room.lastEliminatedId)
    : null;

  return {
    code: room.code,
    phase: room.phase,
    stage: room.stage,
    round: room.round,
    turnId: room.turnId,
    youId: viewerId,
    isHost: room.hostId === viewerId,
    capacity: room.capacity,
    activeCount: activePlayers(room).length,
    canStart: room.phase === 'lobby' && present >= 2,
    scenario: room.scenario,
    players: room.players.map((p) => publicPlayer(room, p)),
    self: me && room.phase !== 'lobby' ? selfTraits(me) : null,
    log: room.log.slice(-30),
    lastEliminated: last ? { id: last.id, name: last.name } : null,
  };
}
