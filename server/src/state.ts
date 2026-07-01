import type { AbilityInfo, Player, PublicPlayer, PublicState, Room, SelfTrait } from './types';
import { ABILITY_LABELS, TRAIT_LABELS, TRAIT_ORDER } from './types';
import { activePlayers } from './rooms';
import { abilityUsable } from './game';
import { playerArt } from './avatarArt';

function anyUnrevealed(room: Room): boolean {
  return activePlayers(room).some((p) => TRAIT_ORDER.some((k) => !p.revealed[k]));
}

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

function allTraits(player: Player) {
  return TRAIT_ORDER.map((key) => ({
    key,
    label: TRAIT_LABELS[key],
    value: player.traits[key],
  }));
}

function publicPlayer(room: Room, p: Player): PublicPlayer {
  // На финале раскрываем все характеристики всех игроков.
  const traits = room.phase === 'finished' ? allTraits(p) : revealedTraits(p);
  return {
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    art: playerArt(p),
    isHost: p.id === room.hostId,
    connected: p.connected,
    eliminated: p.eliminated,
    hasVoted: room.stage === 'vote' && !p.eliminated ? p.vote !== null : false,
    isTurn: room.turnId === p.id,
    immune: p.immune,
    revealedTraits: traits,
  };
}

function selfAbility(room: Room, me: Player | undefined): AbilityInfo | null {
  if (!me || room.phase !== 'playing') return null;
  return {
    type: me.abilityType,
    label: me.abilityType ? ABILITY_LABELS[me.abilityType] : '',
    used: me.abilityUsed,
    canUse: abilityUsable(room, me),
    needsTarget: me.abilityType === 'peek',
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
    style: room.style,
    capacity: room.capacity,
    activeCount: activePlayers(room).length,
    canStart: room.phase === 'lobby' && present >= 2,
    votingInterval: room.votingInterval,
    roundsUntilVote:
      room.stage === 'reveal' ? Math.max(0, room.votingInterval - room.roundsSinceVote) : 0,
    canSkipVote: room.stage === 'vote' && anyUnrevealed(room),
    scenario: room.scenario,
    players: room.players.map((p) => publicPlayer(room, p)),
    self: me && room.phase !== 'lobby' ? selfTraits(me) : null,
    ability: selfAbility(room, me),
    log: room.log.slice(-30),
    lastEliminated: last ? { id: last.id, name: last.name } : null,
  };
}
