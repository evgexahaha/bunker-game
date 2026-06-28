import type { AbilityType, Player, Room, TraitKey } from './types';
import { TRAIT_LABELS, TRAIT_ORDER } from './types';
import { activePlayers } from './rooms';
import { classifyAbility, HEALTHY_VALUE } from './abilities';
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

const SKIP = 'skip';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Раздаёт характеристики всем игрокам так, чтобы значения в каждой
 *  категории не повторялись между игроками (тянем из перемешанных колод). */
function dealAllTraits(room: Room): void {
  const pools: Record<TraitKey, string[]> = {
    bio: shuffle(BIO),
    profession: shuffle(PROFESSIONS),
    health: shuffle(HEALTH),
    hobby: shuffle(HOBBY),
    phobia: shuffle(PHOBIA),
    fact: shuffle(FACTS),
    ability: shuffle(ABILITY),
    baggage: shuffle(BAGGAGE),
  };
  room.players.forEach((p, i) => {
    p.traits = Object.fromEntries(
      TRAIT_ORDER.map((k) => [k, pools[k][i % pools[k].length]]),
    ) as Record<TraitKey, string>;
    for (const key of TRAIT_ORDER) p.revealed[key] = false;
    p.revealedThisRound = false;
    p.vote = null;
    p.abilityType = classifyAbility(p.traits.ability);
    p.abilityUsed = false;
    p.immune = false;
    p.doubleVote = false;
  });
}

/** Голосование раз во столько раундов открытия — зависит от числа игроков. */
function computeVotingInterval(playerCount: number): number {
  if (playerCount <= 3) return 1;
  if (playerCount <= 6) return 2;
  return 3;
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
  room.votingInterval = computeVotingInterval(present.length);
  room.roundsSinceVote = 0;
  room.lastEliminatedId = null;
  room.log = [
    `Игра началась. Игроков: ${present.length}, мест в бункере: ${room.capacity}.`,
    `Голосование — раз в ${room.votingInterval} раунд(а) открытия.`,
  ];

  for (const p of room.players) p.eliminated = false;
  dealAllTraits(room);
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
  room.log.push(`${player.name} открывает: ${player.traits[key]}`);

  advanceTurn(room);
  return null;
}

/** Игрок голосует за исключение другого игрока или за пропуск (targetId = 'skip'). */
export function castVote(room: Room, player: Player, targetId: string): string | null {
  if (room.phase !== 'playing' || room.stage !== 'vote') return 'Сейчас не время голосовать';
  if (player.eliminated) return 'Вы выбыли и не голосуете';

  if (targetId === SKIP) {
    if (!canSkipVote(room)) return 'Пропуск недоступен: все характеристики уже открыты';
    player.vote = SKIP;
  } else {
    if (player.id === targetId) return 'Нельзя голосовать против себя';
    const target = room.players.find((p) => p.id === targetId);
    if (!target || target.eliminated) return 'Нельзя голосовать за этого игрока';
    player.vote = targetId;
  }

  // Когда все живые подключённые игроки проголосовали — подводим итоги.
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
  room.roundsSinceVote = 0;
  room.scenario = null;
  room.lastEliminatedId = null;
  room.log = [];
  for (const p of room.players) {
    p.eliminated = false;
    p.revealedThisRound = false;
    p.vote = null;
    p.abilityType = null;
    p.abilityUsed = false;
    p.immune = false;
    p.doubleVote = false;
    for (const key of TRAIT_ORDER) p.revealed[key] = false;
  }
}

/** Можно ли голосовать за пропуск: только пока кому-то есть что открывать. */
export function canSkipVote(room: Room): boolean {
  return anyUnrevealed(room);
}

export interface PeekResult {
  toSocketId: string;
  targetName: string;
  label: string;
  value: string;
}

/** Можно ли игроку сейчас активировать свою спецвозможность. */
export function abilityUsable(room: Room, player: Player): boolean {
  if (room.phase !== 'playing' || player.eliminated) return false;
  if (!player.abilityType || player.abilityUsed || !player.revealed.ability) return false;
  if (player.abilityType === 'doubleVote' || player.abilityType === 'skipVote') {
    return room.stage === 'vote';
  }
  return true;
}

/** Применяет спецвозможность. Возвращает ошибку или (для peek) результат. */
export function useAbility(
  room: Room,
  player: Player,
  payload: { targetId?: string },
): { error?: string; peek?: PeekResult } {
  if (!abilityUsable(room, player)) return { error: 'Сейчас способность недоступна' };
  const type: AbilityType = player.abilityType!;

  switch (type) {
    case 'immunity':
      player.immune = true;
      room.log.push(`${player.name} получает иммунитет к голосованию.`);
      break;
    case 'doubleVote':
      player.doubleVote = true;
      room.log.push(`${player.name} усиливает свой голос (×2).`);
      break;
    case 'heal':
      player.traits.health = HEALTHY_VALUE;
      room.log.push(`${player.name} вылечился спецвозможностью.`);
      break;
    case 'revive': {
      const t = room.lastEliminatedId
        ? room.players.find((p) => p.id === room.lastEliminatedId)
        : null;
      if (!t || !t.eliminated) return { error: 'Сейчас некого возвращать' };
      t.eliminated = false;
      room.lastEliminatedId = null;
      room.log.push(`${player.name} возвращает в бункер: ${t.name}.`);
      break;
    }
    case 'skipVote':
      player.abilityUsed = true;
      room.log.push(`${player.name} срывает голосование — в этом раунде никого не выгоняют.`);
      clearVoteFlags(room);
      room.roundsSinceVote = 0;
      nextRoundOrFinish(room);
      return {};
    case 'peek': {
      const target = room.players.find((p) => p.id === payload.targetId);
      if (!target || target.eliminated || target.id === player.id) {
        return { error: 'Выберите другого живого игрока' };
      }
      const hidden = TRAIT_ORDER.filter((k) => !target.revealed[k]);
      if (hidden.length === 0) return { error: 'У игрока всё уже открыто' };
      const key = hidden[Math.floor(Math.random() * hidden.length)];
      player.abilityUsed = true;
      room.log.push(`${player.name} подсматривает карту игрока ${target.name}.`);
      return {
        peek: {
          toSocketId: player.socketId,
          targetName: target.name,
          label: TRAIT_LABELS[key],
          value: target.traits[key],
        },
      };
    }
  }

  player.abilityUsed = true;
  return {};
}

// ——— Внутренняя механика ———

function hasUnrevealed(p: Player): boolean {
  return TRAIT_ORDER.some((k) => !p.revealed[k]);
}

function anyUnrevealed(room: Room): boolean {
  return activePlayers(room).some((p) => hasUnrevealed(p));
}

function pickNextRevealer(room: Room): Player | undefined {
  return activePlayers(room).find(
    (p) => p.connected && !p.revealedThisRound && hasUnrevealed(p),
  );
}

function setTurnToFirst(room: Room): void {
  const next = pickNextRevealer(room);
  if (next) {
    room.turnId = next.id;
  } else {
    room.turnId = null;
    completeRevealRound(room);
  }
}

function advanceTurn(room: Room): void {
  const next = pickNextRevealer(room);
  if (next) {
    room.turnId = next.id;
  } else {
    completeRevealRound(room);
  }
}

/** Раунд открытия завершён: либо начинаем новый раунд, либо голосование. */
function completeRevealRound(room: Room): void {
  room.roundsSinceVote += 1;
  if (room.roundsSinceVote >= room.votingInterval || !anyUnrevealed(room)) {
    beginVote(room);
  } else {
    startNextRevealRound(room);
  }
}

function startNextRevealRound(room: Room): void {
  room.round += 1;
  room.stage = 'reveal';
  for (const p of room.players) {
    p.revealedThisRound = false;
    p.vote = null;
  }
  setTurnToFirst(room);
}

/** Сбрасывает одноразовые боевые флаги (иммунитет, двойной голос). */
function clearVoteFlags(room: Room): void {
  for (const p of room.players) {
    p.immune = false;
    p.doubleVote = false;
  }
}

function beginVote(room: Room): void {
  room.stage = 'vote';
  room.turnId = null;
  for (const p of room.players) p.vote = null;
  room.log.push(`Голосование (раунд ${room.round}): кого выгнать из бункера?`);
}

function resolveVote(room: Room): void {
  const active = activePlayers(room);
  const tally = new Map<string, number>();
  for (const p of active) {
    if (p.vote) {
      const weight = p.doubleVote ? 2 : 1; // двойной голос
      tally.set(p.vote, (tally.get(p.vote) ?? 0) + weight);
    }
  }

  const skipVotes = tally.get(SKIP) ?? 0;
  tally.delete(SKIP);

  // Иммунные не могут быть исключены — убираем их из подсчёта на вылет.
  const protectedByImmunity = active.some((p) => p.immune && (tally.get(p.id) ?? 0) > 0);
  for (const p of active) if (p.immune) tally.delete(p.id);

  let max = 0;
  for (const count of tally.values()) max = Math.max(max, count);

  const fullyRevealed = !anyUnrevealed(room);
  room.roundsSinceVote = 0;

  const finish = () => {
    clearVoteFlags(room);
    nextRoundOrFinish(room);
  };

  // Пропуск победил (и он ещё разрешён) — никого не выгоняем.
  if (!fullyRevealed && skipVotes > 0 && skipVotes >= max) {
    room.log.push(`Решили никого не выгонять (${skipVotes} за пропуск).`);
    finish();
    return;
  }

  if (max === 0) {
    if (protectedByImmunity) {
      room.log.push('Иммунитет спас от исключения — в этом раунде никого не выгоняют.');
      finish();
      return;
    }
    if (fullyRevealed) {
      // Все карты раскрыты — игра обязана двигаться: жребий среди живых (не иммунных).
      const pool = active.filter((p) => !p.immune);
      const list = pool.length ? pool : active;
      const victim = list[Math.floor(Math.random() * list.length)];
      victim.eliminated = true;
      room.lastEliminatedId = victim.id;
      room.log.push(`Голоса не набраны — по жребию изгнан ${victim.name}.`);
      finish();
      return;
    }
    room.log.push('В этом раунде никого не исключают.');
    finish();
    return;
  }

  const candidates = [...tally.entries()]
    .filter(([, count]) => count === max)
    .map(([id]) => id);
  const loserId = candidates[Math.floor(Math.random() * candidates.length)];
  const loser = room.players.find((p) => p.id === loserId)!;
  loser.eliminated = true;
  room.lastEliminatedId = loser.id;

  const tie = candidates.length > 1 ? ' (по жребию при равенстве)' : '';
  room.log.push(`Из бункера изгнан: ${loser.name} — ${max} голос(ов)${tie}.`);

  finish();
}

function nextRoundOrFinish(room: Room): void {
  const active = activePlayers(room);
  if (active.length <= room.capacity) {
    room.phase = 'finished';
    room.stage = null;
    room.turnId = null;
    const survivors = active.map((p) => p.name).join(', ');
    room.log.push(`Игра окончена. В бункере остаются: ${survivors}.`);
    return;
  }
  startNextRevealRound(room);
}
