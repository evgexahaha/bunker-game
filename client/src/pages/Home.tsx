import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { socket, getClientId, getName, setName } from '../socket';

export default function Home() {
  const navigate = useNavigate();
  const [name, setNameState] = useState(getName());
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function createRoom() {
    const trimmed = name.trim();
    if (!trimmed) return setError('Введите имя');
    setName(trimmed);
    setBusy(true);
    setError(null);
    socket.emit(
      'room:create',
      { name: trimmed, clientId: getClientId() },
      (res: { ok: boolean; code?: string; error?: string }) => {
        setBusy(false);
        if (res?.ok && res.code) navigate(`/room/${res.code}`);
        else setError(res?.error || 'Не удалось создать комнату');
      },
    );
  }

  function joinRoom() {
    const trimmed = name.trim();
    if (!trimmed) return setError('Введите имя');
    const c = code.trim().toUpperCase();
    if (!c) return setError('Введите код комнаты');
    setName(trimmed);
    navigate(`/room/${c}`);
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4 py-10">
      <header className="text-center">
        <h1 className="text-4xl font-bold tracking-tight">🚪 Бункер</h1>
        <p className="mt-2 text-zinc-400">
          Создай комнату и позови друзей по ссылке. Кто достоин места в бункере?
        </p>
      </header>

      <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
        <label className="block">
          <span className="mb-1 block text-sm text-zinc-400">Ваше имя</span>
          <input
            value={name}
            onChange={(e) => setNameState(e.target.value)}
            placeholder="Например, Алекс"
            maxLength={24}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 outline-none focus:border-emerald-500"
          />
        </label>

        <button
          onClick={createRoom}
          disabled={busy}
          className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
        >
          Создать комнату
        </button>

        <div className="flex items-center gap-3 text-xs text-zinc-500">
          <div className="h-px flex-1 bg-zinc-800" />
          или войти по коду
          <div className="h-px flex-1 bg-zinc-800" />
        </div>

        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="КОД"
            maxLength={5}
            className="w-32 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-center font-mono tracking-widest outline-none focus:border-emerald-500"
          />
          <button
            onClick={joinRoom}
            className="flex-1 rounded-lg border border-zinc-700 px-4 py-2 font-medium transition hover:bg-zinc-800"
          >
            Войти
          </button>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>

      <p className="text-center text-xs text-zinc-600">
        Рекомендуется 4–8 игроков. Минимум для старта — 2.
      </p>
    </div>
  );
}
