import type { Player, Room, TraitKey } from './types';
import { TRAIT_ORDER } from './types';

// Все комнаты живут в памяти процесса. Перезапустил сервер — комнаты пропали.
// Для MVP этого достаточно; позже можно подключить Redis.
const rooms = new Map<string, Room>();

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // без похожих 0/O, 1/I

function generateCode(): string {
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 5; i++) {
      code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
  } while (rooms.has(code));
  return code;
}

function emptyTraits(): Record<TraitKey, string> {
  return Object.fromEntries(TRAIT_ORDER.map((k) => [k, ''])) as Record<TraitKey, string>;
}

function emptyRevealed(): Record<TraitKey, boolean> {
  return Object.fromEntries(TRAIT_ORDER.map((k) => [k, false])) as Record<TraitKey, boolean>;
}

export function createPlayer(opts: {
  id: string;
  socketId: string;
  name: string;
  isHost: boolean;
}): Player {
  return {
    id: opts.id,
    socketId: opts.socketId,
    name: opts.name,
    avatar: '',
    isHost: opts.isHost,
    connected: true,
    eliminated: false,
    traits: emptyTraits(),
    revealed: emptyRevealed(),
    revealedThisRound: false,
    vote: null,
    abilityType: null,
    abilityUsed: false,
    immune: false,
    doubleVote: false,
  };
}

export function createRoom(host: Player): Room {
  const code = generateCode();
  const room: Room = {
    code,
    hostId: host.id,
    phase: 'lobby',
    stage: null,
    round: 0,
    turnId: null,
    style: 'classic',
    capacity: 0,
    votingInterval: 1,
    roundsSinceVote: 0,
    scenario: null,
    players: [host],
    log: [],
    lastEliminatedId: null,
  };
  rooms.set(code, room);
  return room;
}

export function getRoom(code: string): Room | undefined {
  return rooms.get(code.toUpperCase());
}

export function deleteRoom(code: string): void {
  rooms.delete(code.toUpperCase());
}

export function findPlayerBySocket(socketId: string): { room: Room; player: Player } | null {
  for (const room of rooms.values()) {
    const player = room.players.find((p) => p.socketId === socketId);
    if (player) return { room, player };
  }
  return null;
}

export function activePlayers(room: Room): Player[] {
  return room.players.filter((p) => !p.eliminated);
}
