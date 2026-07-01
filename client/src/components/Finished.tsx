import { Link } from 'react-router-dom';
import type { PublicPlayer, PublicState } from '../types';
import Avatar from './Avatar';

function PlayerCard({ p, you, survived }: { p: PublicPlayer; you: boolean; survived: boolean }) {
  return (
    <div
      className={`rounded-xl border p-3 ${
        survived ? 'border-emerald-800/60 bg-emerald-950/20' : 'border-zinc-800 bg-zinc-900/50'
      }`}
    >
      <div className="flex items-start gap-3">
        <img
          src={p.art}
          alt=""
          className="h-14 w-14 shrink-0 rounded-xl border border-zinc-700 object-cover"
        />
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center gap-2">
            <Avatar src={p.avatar || undefined} name={p.name} size={20} />
            <span className={`truncate font-medium ${p.eliminated ? 'text-zinc-400 line-through' : ''}`}>
              {p.name}
            </span>
            {p.isHost && <span title="Хост">👑</span>}
            {you && <span className="text-xs text-zinc-500">(вы)</span>}
          </div>
          <ul className="space-y-1 text-sm">
            {p.revealedTraits.map((t) => (
              <li key={t.key}>
                <span className="text-zinc-500">{t.label}: </span>
                <span className="text-zinc-200">{t.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function Finished({
  state,
  onRestart,
}: {
  state: PublicState;
  onRestart: () => void;
}) {
  const survivors = state.players.filter((p) => !p.eliminated);
  const eliminated = state.players.filter((p) => p.eliminated);
  const youSurvived = survivors.some((p) => p.id === state.youId);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-center text-4xl font-bold">Игра окончена</h1>
      <p className="mt-2 text-center text-lg">
        {youSurvived ? (
          <span className="text-emerald-400">Вы попали в бункер! 🎉</span>
        ) : (
          <span className="text-red-400">Вы остались снаружи… ☠️</span>
        )}
      </p>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-medium text-emerald-400">
          🚪 В бункере ({survivors.length})
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {survivors.map((p) => (
            <PlayerCard key={p.id} p={p} you={p.id === state.youId} survived />
          ))}
        </div>
      </section>

      {eliminated.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-medium text-zinc-400">
            ☠️ Остались снаружи ({eliminated.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {eliminated.map((p) => (
              <PlayerCard key={p.id} p={p} you={p.id === state.youId} survived={false} />
            ))}
          </div>
        </section>
      )}

      <div className="mt-8 flex justify-center gap-3">
        {state.isHost ? (
          <button
            onClick={onRestart}
            className="rounded-lg bg-emerald-600 px-6 py-2.5 font-medium text-white hover:bg-emerald-500"
          >
            Сыграть заново
          </button>
        ) : (
          <p className="text-zinc-400">Ждём, пока хост начнёт новую игру…</p>
        )}
        <Link
          to="/"
          className="rounded-lg border border-zinc-700 px-6 py-2.5 font-medium hover:bg-zinc-800"
        >
          На главную
        </Link>
      </div>
    </div>
  );
}
