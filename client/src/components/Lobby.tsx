import { useState } from 'react';
import type { PublicState } from '../types';
import Avatar from './Avatar';

export default function Lobby({
  state,
  onStart,
  onEditProfile,
  onSetStyle,
}: {
  state: PublicState;
  onStart: () => void;
  onEditProfile: () => void;
  onSetStyle: (style: 'classic' | 'crazy' | 'combined') => void;
}) {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/room/${state.code}`;

  function copyLink() {
    navigator.clipboard?.writeText(link).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-center text-3xl font-bold">Лобби</h1>

      <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 text-center">
        <p className="text-sm text-zinc-400">Код комнаты</p>
        <p className="my-2 font-mono text-5xl font-bold tracking-[0.3em] text-emerald-400">
          {state.code}
        </p>
        <button
          onClick={copyLink}
          className="mt-2 rounded-lg border border-zinc-700 px-4 py-2 text-sm transition hover:bg-zinc-800"
        >
          {copied ? '✓ Ссылка скопирована' : '🔗 Скопировать ссылку-приглашение'}
        </button>
        <p className="mt-3 break-all text-xs text-zinc-600">{link}</p>
      </div>

      <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-medium">
            Игроки <span className="text-zinc-500">({state.players.length})</span>
          </h2>
          <button
            onClick={onEditProfile}
            className="rounded-lg border border-zinc-700 px-3 py-1.5 text-sm transition hover:bg-zinc-800"
          >
            ✏️ Профиль
          </button>
        </div>
        <ul className="space-y-2">
          {state.players.map((p) => (
            <li
              key={p.id}
              className="flex items-center gap-3 rounded-lg bg-zinc-950/60 px-3 py-2"
            >
              <Avatar src={p.avatar || undefined} name={p.name} size={36} />
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  p.connected ? 'bg-emerald-500' : 'bg-zinc-600'
                }`}
              />
              <span className="font-medium">{p.name}</span>
              {p.isHost && <span title="Хост">👑</span>}
              {p.id === state.youId && (
                <span className="text-xs text-zinc-500">(вы)</span>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Стиль игры */}
      <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
        <h2 className="mb-3 text-lg font-medium">Стиль игры</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {(
            [
              { id: 'classic', title: 'Классический', desc: 'Реалистичные характеристики' },
              { id: 'crazy', title: 'Пиздецовый', desc: 'Мемный треш-набор' },
              { id: 'combined', title: 'Объединённый', desc: 'Все характеристики сразу' },
            ] as const
          ).map((s) => {
            const active = state.style === s.id;
            return (
              <button
                key={s.id}
                onClick={() => state.isHost && onSetStyle(s.id)}
                disabled={!state.isHost}
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-950/30'
                    : 'border-zinc-700 bg-zinc-950/40 hover:bg-zinc-800'
                } ${!state.isHost ? 'cursor-default opacity-80' : ''}`}
              >
                <div className="flex items-center gap-2 font-medium">
                  {active && <span className="text-emerald-400">✓</span>}
                  {s.title}
                </div>
                <p className="mt-1 text-xs text-zinc-400">{s.desc}</p>
              </button>
            );
          })}
        </div>
        {!state.isHost && <p className="mt-2 text-xs text-zinc-500">Стиль выбирает хост</p>}
      </div>

      <div className="mt-6 text-center">
        {state.isHost ? (
          <button
            onClick={onStart}
            disabled={!state.canStart}
            className="rounded-lg bg-emerald-600 px-8 py-3 text-lg font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Начать игру
          </button>
        ) : (
          <p className="text-zinc-400">Ждём, пока хост начнёт игру…</p>
        )}
        {state.isHost && !state.canStart && (
          <p className="mt-2 text-sm text-zinc-500">Нужно минимум 2 игрока</p>
        )}
      </div>
    </div>
  );
}
