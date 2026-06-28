import { Link } from 'react-router-dom';
import type { PublicState } from '../types';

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
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-center text-4xl font-bold">Игра окончена</h1>
      <p className="mt-2 text-center text-lg">
        {youSurvived ? (
          <span className="text-emerald-400">Вы попали в бункер! 🎉</span>
        ) : (
          <span className="text-red-400">Вы остались снаружи… ☠️</span>
        )}
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-800/60 bg-emerald-950/20 p-5">
          <h2 className="mb-3 font-medium text-emerald-400">🚪 В бункере</h2>
          <ul className="space-y-1">
            {survivors.map((p) => (
              <li key={p.id}>
                {p.name}
                {p.id === state.youId && <span className="text-xs text-zinc-500"> (вы)</span>}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
          <h2 className="mb-3 font-medium text-zinc-400">☠️ Снаружи</h2>
          <ul className="space-y-1 text-zinc-400">
            {eliminated.map((p) => (
              <li key={p.id} className="line-through">
                {p.name}
              </li>
            ))}
          </ul>
        </div>
      </div>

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
