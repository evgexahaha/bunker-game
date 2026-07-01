import { useEffect, useState } from 'react';
import type { PublicState, TraitKey } from '../types';
import Avatar from './Avatar';

export default function Game({
  state,
  onReveal,
  onVote,
  onEditProfile,
  onUseAbility,
}: {
  state: PublicState;
  onReveal: (key: TraitKey) => void;
  onVote: (targetId: string) => void;
  onEditProfile: () => void;
  onUseAbility: (targetId?: string) => void;
}) {
  const [myVote, setMyVote] = useState<string | null>(null);
  const [logOpen, setLogOpen] = useState(false);

  // Сбрасываем выбор при смене раунда/стадии.
  useEffect(() => {
    setMyVote(null);
  }, [state.round, state.stage]);

  const me = state.players.find((p) => p.id === state.youId);
  const iAmActive = me && !me.eliminated;
  const isMyTurn = state.turnId === state.youId;
  const turnPlayer = state.players.find((p) => p.id === state.turnId);
  const ab = state.ability;
  const abilityRevealed = !!state.self?.find((t) => t.key === 'ability')?.revealed;

  function vote(targetId: string) {
    setMyVote(targetId);
    onVote(targetId);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      {/* Шапка */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-mono text-zinc-500">Комната {state.code}</span>
        <div className="flex items-center gap-4 text-zinc-400">
          <span>Раунд {state.round}</span>
          <span>В бункере мест: {state.capacity}</span>
          <span>Осталось игроков: {state.activeCount}</span>
          <button
            onClick={onEditProfile}
            className="rounded-lg border border-zinc-700 px-2.5 py-1 text-xs transition hover:bg-zinc-800"
          >
            ✏️ Профиль
          </button>
        </div>
      </div>

      {/* Сценарий */}
      {state.scenario && (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-red-900/50 bg-red-950/30 p-4">
            <h3 className="text-sm font-medium text-red-400">☢️ Катастрофа</h3>
            <p className="mt-1 text-sm text-zinc-300">{state.scenario.catastrophe}</p>
          </div>
          <div className="rounded-xl border border-emerald-900/50 bg-emerald-950/20 p-4">
            <h3 className="text-sm font-medium text-emerald-400">🚪 Бункер</h3>
            <p className="mt-1 text-sm text-zinc-300">{state.scenario.bunker}</p>
          </div>
        </div>
      )}

      {/* Статус-баннер */}
      <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-center">
        {state.stage === 'reveal' && (
          <>
            {isMyTurn ? (
              <p className="font-medium text-emerald-400">
                Ваш ход — откройте одну характеристику
              </p>
            ) : (
              <p className="text-zinc-300">
                Ход игрока: <span className="font-medium">{turnPlayer?.name ?? '…'}</span>
              </p>
            )}
            {state.roundsUntilVote > 0 && (
              <p className="mt-1 text-xs text-zinc-500">
                До голосования: {state.roundsUntilVote} раунд(а)
              </p>
            )}
          </>
        )}
        {state.stage === 'vote' && (
          <div className="space-y-2">
            <p className="font-medium text-amber-400">
              Голосование — выберите, кого выгнать из бункера
            </p>
            {iAmActive && state.canSkipVote && (
              <button
                onClick={() => vote('skip')}
                className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
                  myVote === 'skip'
                    ? 'bg-zinc-200 text-zinc-900'
                    : 'border border-zinc-600 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                {myVote === 'skip' ? '✓ Вы за пропуск' : 'Пропустить — никого не выгонять'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Спец-возможность */}
      {iAmActive && ab && ab.type && (
        <div className="mt-4 rounded-xl border border-purple-800/50 bg-purple-950/20 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs uppercase tracking-wide text-purple-300">
                ⭐ Спец-возможность
              </span>
              <p className="font-medium">{ab.label}</p>
            </div>
            {ab.used ? (
              <span className="text-sm text-zinc-500">использована</span>
            ) : !abilityRevealed ? (
              <span className="text-xs text-zinc-500">откройте карту, чтобы применить</span>
            ) : ab.canUse && !ab.needsTarget ? (
              <button
                onClick={() => onUseAbility()}
                className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-purple-500"
              >
                Использовать
              </button>
            ) : ab.canUse && ab.needsTarget ? null : (
              <span className="text-xs text-zinc-500">сейчас недоступно</span>
            )}
          </div>
          {ab.canUse && ab.needsTarget && abilityRevealed && !ab.used && (
            <div className="mt-3">
              <p className="mb-1 text-xs text-zinc-400">Подсмотреть карту у игрока:</p>
              <div className="flex flex-wrap gap-2">
                {state.players
                  .filter((p) => !p.eliminated && p.id !== state.youId)
                  .map((p) => (
                    <button
                      key={p.id}
                      onClick={() => onUseAbility(p.id)}
                      className="rounded-lg border border-purple-600/60 px-3 py-1.5 text-sm text-purple-300 transition hover:bg-purple-950/40"
                    >
                      {p.name}
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Игроки */}
      <div className="mt-6">
        <h2 className="mb-2 text-lg font-medium">Игроки</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {state.players.map((p) => {
            const isYou = p.id === state.youId;
            const canVoteFor = state.stage === 'vote' && iAmActive && !isYou && !p.eliminated;
            return (
              <div
                key={p.id}
                className={`rounded-xl border p-3 transition-all duration-150 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/40 ${
                  p.eliminated
                    ? 'border-zinc-800 bg-zinc-950/40 opacity-50'
                    : p.isTurn
                      ? 'border-emerald-600 bg-emerald-950/20'
                      : 'border-zinc-800 bg-zinc-900/60'
                }`}
              >
                <div className="flex items-start gap-3">
                  <img
                    src={p.art}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-xl border border-zinc-700 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Avatar src={p.avatar || undefined} name={p.name} size={20} />
                      <span
                        className={`h-2 w-2 rounded-full ${
                          p.connected ? 'bg-emerald-500' : 'bg-zinc-600'
                        }`}
                      />
                      <span className={`truncate font-medium ${p.eliminated ? 'line-through' : ''}`}>
                        {p.name}
                      </span>
                      {p.isHost && <span title="Хост">👑</span>}
                      {p.immune && <span title="Иммунитет к голосованию">🛡️</span>}
                      {isYou && <span className="text-xs text-zinc-500">(вы)</span>}
                      {p.eliminated && <span className="ml-auto text-xs text-red-400">изгнан</span>}
                      {!p.eliminated && state.stage === 'vote' && p.hasVoted && (
                        <span className="ml-auto text-xs text-amber-400">голос</span>
                      )}
                    </div>

                    {/* Открытые характеристики */}
                    <ul className="mt-2 space-y-1">
                      {p.revealedTraits.length === 0 ? (
                        <li className="text-xs text-zinc-600">Ничего не открыто</li>
                      ) : (
                        p.revealedTraits.map((t) => (
                          <li key={t.key} className="text-sm">
                            <span className="text-zinc-500">{t.label}: </span>
                            {t.value}
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                </div>

                {canVoteFor && (
                  <button
                    onClick={() => vote(p.id)}
                    className={`mt-3 w-full rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                      myVote === p.id
                        ? 'bg-amber-500 text-zinc-900'
                        : 'border border-amber-600/60 text-amber-400 hover:bg-amber-950/40'
                    }`}
                  >
                    {myVote === p.id ? '✓ Ваш голос' : 'Голосовать против'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Ваши характеристики */}
      {state.self && (
        <div className="mt-6">
          <h2 className="mb-2 text-lg font-medium">
            Ваши характеристики {!iAmActive && <span className="text-red-400">(вы изгнаны)</span>}
          </h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {state.self.map((t) => (
              <div
                key={t.key}
                className={`rounded-xl border p-3 transition-all duration-150 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/40 ${
                  t.revealed
                    ? 'border-emerald-700/60 bg-emerald-950/20'
                    : 'border-zinc-800 bg-zinc-900/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wide text-zinc-500">
                    {t.label}
                  </span>
                  {t.revealed && <span className="text-xs text-emerald-500">открыто</span>}
                </div>
                <p className="mt-1 text-sm">{t.value}</p>
                {!t.revealed && (
                  <button
                    onClick={() => onReveal(t.key)}
                    disabled={!isMyTurn || state.stage !== 'reveal' || !iAmActive}
                    className="mt-2 w-full rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Открыть
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Журнал (сворачиваемый) */}
      <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-900/60">
        <button
          onClick={() => setLogOpen((o) => !o)}
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium text-zinc-400 transition hover:text-zinc-200"
        >
          <span>Ход игры ({state.log.length})</span>
          <span className={`transition-transform ${logOpen ? 'rotate-180' : ''}`}>▾</span>
        </button>
        {logOpen && (
          <ul className="max-h-64 space-y-1 overflow-y-auto border-t border-zinc-800 px-4 py-3 text-sm text-zinc-400">
            {state.log.map((line, i) => (
              <li key={i}>• {line}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
