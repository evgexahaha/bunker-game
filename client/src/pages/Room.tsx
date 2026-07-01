import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { socket, getClientId, getName, setName, getAvatar, setAvatar } from '../socket';
import type { PublicState, TraitKey } from '../types';
import Lobby from '../components/Lobby';
import Game from '../components/Game';
import Finished from '../components/Finished';
import ProfileEditor from '../components/ProfileEditor';

export default function Room() {
  const { code = '' } = useParams();
  const roomCode = code.toUpperCase();

  const [state, setState] = useState<PublicState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [hasName, setHasName] = useState(!!getName());
  const [editOpen, setEditOpen] = useState(false);
  const [peek, setPeek] = useState<{ targetName: string; label: string; value: string } | null>(
    null,
  );

  const join = useCallback(
    (name: string) => {
      socket.emit(
        'room:join',
        { code: roomCode, name, clientId: getClientId() },
        (res: { ok: boolean; error?: string }) => {
          if (!res?.ok) {
            setJoinError(res?.error || 'Не удалось войти в комнату');
            return;
          }
          const av = getAvatar();
          if (av) socket.emit('profile:update', { avatar: av });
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
    function onPeek(p: { targetName: string; label: string; value: string }) {
      setPeek(p);
    }
    socket.on('room:state', onState);
    socket.on('game:error', onGameError);
    socket.on('connect', onConnect);
    socket.on('ability:peek', onPeek);
    return () => {
      socket.off('room:state', onState);
      socket.off('game:error', onGameError);
      socket.off('connect', onConnect);
      socket.off('ability:peek', onPeek);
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
  const onProfileUpdate = (newName: string, avatar: string) => {
    setName(newName);
    setAvatar(avatar);
    socket.emit('profile:update', { name: newName, avatar });
  };
  const onUseAbility = (targetId?: string) => socket.emit('ability:use', { targetId });
  const onSetStyle = (style: 'classic' | 'crazy' | 'combined') =>
    socket.emit('room:setStyle', { style });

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

  const me = state.players.find((p) => p.id === state.youId);

  return (
    <div className="relative">
      {error && (
        <div className="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-lg bg-red-600 px-4 py-2 text-sm text-white shadow-lg">
          {error}
        </div>
      )}
      {state.phase === 'lobby' && (
        <Lobby
          state={state}
          onStart={onStart}
          onEditProfile={() => setEditOpen(true)}
          onSetStyle={onSetStyle}
        />
      )}
      {state.phase === 'playing' && (
        <Game
          state={state}
          onReveal={onReveal}
          onVote={onVote}
          onEditProfile={() => setEditOpen(true)}
          onUseAbility={onUseAbility}
        />
      )}
      {state.phase === 'finished' && <Finished state={state} onRestart={onRestart} />}
      {editOpen && me && (
        <ProfileEditor
          currentName={me.name}
          currentAvatar={me.avatar}
          onSave={onProfileUpdate}
          onClose={() => setEditOpen(false)}
        />
      )}
      {peek && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPeek(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-zinc-700 bg-zinc-900 p-6 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-medium">🔍 Подсмотрено у {peek.targetName}</h2>
            <p className="mt-3 text-xs uppercase tracking-wide text-zinc-500">{peek.label}</p>
            <p className="mt-1 text-base">{peek.value}</p>
            <button
              onClick={() => setPeek(null)}
              className="mt-5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
