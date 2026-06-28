import type { Player, Room, TraitKey } from './types';
import { TRAIT_ORDER } from './types';
import { activePlayers } from './rooms';
import {
  ABILITY,
  BAGGAGE,
  BIO,
  FACTS,
  HEALTH,
  HOBBY,
  PHOBIA,
  PROFESSIONS,
  SCENARIOS,
  pick,
} from './data/cards';

function dealTraits(player: Player): void {
  player.traits = {
    bio: pick(BIO),
    profession: pick(PROFESSIONS),
    health: pick(HEALTH),
    hobby: pick(HOBBY),
    phobia: pick(PHOBIA),
    fact: pick(FACTS),
    ability: pick(ABILITY),
    baggage: pick(BAGGAGE),
  };
  for (const key of TRAIT_ORDER) player.revealed[key] = false;
  player.revealedThisRound = false;
  player.vote = null;
}

/** Запуск игры из лобби. Возвращает текст ошибки или null при успехе. */
export function startGame(room: Room): string | null {
  if (room.phase !== 'lobby') return 'Игра уже идёт';
  const present = room.players.filter((p) => p.connected);
  if (present.length < 2) return 'Нужно минимум 2 игрока';

  room.phase = 'playing';
  room.round = 1;
  room.stage = 'reveal';
  room.scenario = pick(SCENARIOS);
  room.capacity = Math.max(1, Math.floor(present.length / 2));
  room.lastEliminatedId = null;
  room.log = [
    `Игра началась. Игроков: ${present.length}, мест в бункере: ${room.capacity}.`,
  ];

  for (const p of room.players) {
    p.eliminated = false;
    dealTraits(p);
  }
  setTurnToFirst(room);
  return null;
}

/** Игрок открывает одну из своих характеристик. */
export function revealTrait(room: Room, player: Player, key: TraitKey): string | null {
  if (room.phase !== 'playing' || room.stage !== 'reveal') return 'Сейчас нельзя открывать карты';
  if (room.turnId !== player.id) return 'Сейчас не ваш ход';
  if (player.eliminated) return 'Вы выбыли из игры';
  if (player.revealed[key]) return 'Эта характеристика уже открыта';

  player.revealed[key] = true;
  player.revealedThisRound = true;
  room.log.push(`${player.name} открывает: ${labelValue(player, key)}`);

  advanceTurn(room);
  return null;
}

/** Игрок голосует за исключение другого игрока. */
export function castVote(room: Room, player: Player, targetId: string): string | null {
  if (room.phase !== 'playing' || room.stage !== 'vote') return 'Сейчас не время голосовать';
  if (player.eliminated) return 'Вы выбыли и не голосуете';
  if (player.id === targetId) return 'Нельзя голосовать против себя';
  const target = room.players.find((p) => p.id === targetId);
  if (!target || target.eliminated) return 'Нельзя голосовать за этого игрока';

  player.vote = targetId;

  // Если все живые подключённые игроки проголосовали — подводим итоги.
  const voters = activePlayers(room).filter((p) => p.connected);
  if (voters.length > 0 && voters.every((p) => p.vote)) {
    resolveVote(room);
  }
  return null;
}

/** Хост возвращает комнату в лобби, чтобы сыграть заново. */
export function restartToLobby(room: Room): void {
  room.phase = 'lobby';
  room.stage = null;
  room.round = 0;
  room.turnId = null;
  room.capacity = 0;
  room.scenario = null;
  room.lastEliminatedId = null;
  room.log = [];
  for (const p of room.players) {
    p.eliminated = false;
    p.revealedThisRound = false;
    p.vote = null;
    for (const key of TRAIT_ORDER) p.revealed[key] = false;
  }
}

// ——— Внутренняя механика ———

function setTurnToFirst(room: Room): void {
  const next = activePlayers(room).find((p) => p.connected && !p.revealedThisRound);
  room.turnId = next ? next.id : null;
  if (!room.turnId) beginVote(room);
}

function advanceTurn(room: Room): void {
  // Следующий живой, подключённый игрок, ещё не открывавший карту в этом раунде.
  const next = activePlayers(room).find((p) => p.connected && !p.revealedThisRound);
  if (next) {
    room.turnId = next.id;
  } else {
    beginVote(room);
  }
}

function beginVote(room: Room): void {
  room.stage = 'vote';
  room.turnId = null;
  for (const p of room.players) p.vote = null;
  room.log.push(`Раунд ${room.round}: голосование. Кого выгнать из бункера?`);
}

function resolveVote(room: Room): void {
  const active = activePlayers(room);
  const tally = new Map<string, number>();
  for (const p of active) {
    if (p.vote) tally.set(p.vote, (tally.get(p.vote) ?? 0) + 1);
  }

  let max = 0;
  for (const count of tally.values()) max = Math.max(max, count);

  if (max === 0) {
    // Никто не проголосовал — пропускаем исключение.
    room.log.push('Никто не проголосовал — в этом раунде никого не исключают.');
    nextRoundOrFinish(room, false);
    return;
  }

  const candidates = [...tally.entries()]
    .filter(([, count]) => count === max)
    .map(([id]) => id);
  // При равенстве голосов выбываем случайного из набравших максимум.
  const loserId = candidates[Math.floor(Math.random() * candidates.length)];
  const loser = room.players.find((p) => p.id === loserId)!;
  loser.eliminated = true;
  room.lastEliminatedId = loser.id;

  const tie = candidates.length > 1 ? ' (по жребию при равенстве голосов)' : '';
  room.log.push(`Из бункера изгнан: ${loser.name} — ${max} голос(ов)${tie}.`);

  nextRoundOrFinish(room, true);
}

function nextRoundOrFinish(room: Room, eliminated: boolean): void {
  const active = activePlayers(room);
  if (active.length <= room.capacity) {
    room.phase = 'finished';
    room.stage = null;
    room.turnId = null;
    const survivors = active.map((p) => p.name).join(', ');
    room.log.push(`Игра окончена. В бункере остаются: ${survivors}.`);
    return;
  }
  if (!eliminated && active.every((p) => p.revealedThisRound)) {
    // Тупик: исключения не было и все уже открылись — всё равно идём дальше,
    // открыв новый раунд (карты ещё остаются нераскрытыми).
  }
  room.round += 1;
  room.stage = 'reveal';
  for (const p of room.players) {
    p.revealedThisRound = false;
    p.vote = null;
  }
  setTurnToFirst(room);
}

function labelValue(player: Player, key: TraitKey): string {
  return player.traits[key];
}
