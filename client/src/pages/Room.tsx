import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { socket, getClientId, getName, setName } from '../socket';
import type { PublicState, TraitKey } from '../types';
import Lobby from '../components/Lobby';
import Game from '../components/Game';
import Finished from '../components/Finished';

export default function Room() {
  const { code = '' } = useParams();
  const roomCode = code.toUpperCase();

  const [state, setState] = useState<PublicState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [hasName, setHasName] = useState(!!getName());

  const join = useCallback(
    (name: string) => {
      socket.emit(
        'room:join',
        { code: roomCode, name, clientId: getClientId() },
        (res: { ok: boolean; error?: string }) => {
          if (!res?.ok) setJoinError(res?.error || 'Не удалось войти в комнату');
        },
      );
    },
    [roomCode],
  );

  // Подписки на события сокета.
  useEffect(() => {
    function onState(s: PublicState) {
      setState(s);
      setJoinError(null);
    }
    function onGameError(msg: string) {
      setError(msg);
      window.setTimeout(() => setError(null), 3000);
    }
    function onConnect() {
      const n = getName();
      if (n) join(n);
    }
    socket.on('room:state', onState);
    socket.on('game:error', onGameError);
    socket.on('connect', onConnect);
    return () => {
      socket.off('room:state', onState);
      socket.off('game:error', onGameError);
      socket.off('connect', onConnect);
    };
  }, [join]);

  // Первичный вход, когда имя уже известно.
  useEffect(() => {
    const n = getName();
    if (n && socket.connected) join(n);
  }, [join]);

  function submitName() {
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    setName(trimmed);
    setHasName(true);
    join(trimmed);
  }

  // ——— Действия игрока ———
  const onStart = () => socket.emit('game:start');
  const onReveal = (key: TraitKey) => socket.emit('game:reveal', { key });
  const onVote = (targetId: string) => socket.emit('vote:cast', { targetId });
  const onRestart = () => socket.emit('game:restart');

  // Экран ввода имени (если зашли по прямой ссылке без сохранённого имени).
  if (!hasName) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4">
        <h1 className="text-2xl font-bold">
          Вход в комнату <span className="font-mono text-emerald-400">{roomCode}</span>
        </h1>
        <input
          autoFocus
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submitName()}
          placeholder="Ваше имя"
          maxLength={24}
          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 outline-none focus:border-emerald-500"
        />
        <button
          onClick={submitName}
          className="rounded-lg bg-emerald-600 px-4 py-2.5 font-medium text-white hover:bg-emerald-500"
        >
          Войти
        </button>
        <Link to="/" className="text-center text-sm text-zinc-500 hover:text-zinc-300">
          ← На главную
        </Link>
      </div>
    );
  }

  if (joinError) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4 text-center">
        <h1 className="text-2xl font-bold text-red-400">{joinError}</h1>
        <p className="text-zinc-400">
          Комната <span className="font-mono">{roomCode}</span> недоступна.
        </p>
        <Link
          to="/"
          className="mx-auto rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-500"
        >
          На главную
        </Link>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="flex min-h-screen items-center justify-center text-zinc-500">
        Подключение к комнате {roomCode}…
      </div>
    );
  }

  return (
    <div className="relative">
      {error && (
        <div className="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-lg bg-red-600 px-4 py-2 text-sm text-white shadow-lg">
          {error}
        </div>
      )}
      {state.phase === 'lobby' && <Lobby state={state} onStart={onStart} />}
      {state.phase === 'playing' && <Game state={state} onReveal={onReveal} onVote={onVote} />}
      {state.phase === 'finished' && <Finished state={state} onRestart={onRestart} />}
    </div>
  );
}
