import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import type { TraitKey } from './types';
import { createPlayer, createRoom, deleteRoom, findPlayerBySocket, getRoom } from './rooms';
import { castVote, restartToLobby, revealTrait, startGame, useAbility } from './game';
import { buildState } from './state';

const PORT = Number(process.env.PORT) || 3001;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || '*';

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN }));
app.get('/health', (_req, res) => res.json({ ok: true }));

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: CLIENT_ORIGIN },
});

/** Рассылает каждому игроку его персональный вид комнаты. */
function emitState(roomCode: string): void {
  const room = getRoom(roomCode);
  if (!room) return;
  for (const p of room.players) {
    if (p.connected) {
      io.to(p.socketId).emit('room:state', buildState(room, p.id));
    }
  }
}

function trimName(name: unknown): string {
  return String(name ?? '').trim().slice(0, 24) || 'Игрок';
}

io.on('connection', (socket) => {
  // ——— Создание комнаты ———
  socket.on('room:create', (payload, cb?: (res: any) => void) => {
    const name = trimName(payload?.name);
    const clientId = String(payload?.clientId || '');
    if (!clientId) return cb?.({ ok: false, error: 'Нет идентификатора игрока' });

    const host = createPlayer({ id: clientId, socketId: socket.id, name, isHost: true });
    const room = createRoom(host);
    socket.join(room.code);
    socket.data.roomCode = room.code;

    cb?.({ ok: true, code: room.code });
    emitState(room.code);
    console.log(`[room ${room.code}] создана игроком ${name}`);
  });

  // ——— Вход / переподключение ———
  socket.on('room:join', (payload, cb?: (res: any) => void) => {
    const code = String(payload?.code || '').toUpperCase();
    const name = trimName(payload?.name);
    const clientId = String(payload?.clientId || '');
    if (!clientId) return cb?.({ ok: false, error: 'Нет идентификатора игрока' });

    const room = getRoom(code);
    if (!room) return cb?.({ ok: false, error: 'Комната не найдена' });

    const existing = room.players.find((p) => p.id === clientId);
    if (existing) {
      // Переподключение: обновляем сокет и имя.
      existing.socketId = socket.id;
      existing.connected = true;
      existing.name = name;
    } else {
      if (room.phase !== 'lobby') {
        return cb?.({ ok: false, error: 'Игра уже идёт, нельзя присоединиться' });
      }
      if (room.players.length >= 16) {
        return cb?.({ ok: false, error: 'Комната заполнена (максимум 16)' });
      }
      const player = createPlayer({ id: clientId, socketId: socket.id, name, isHost: false });
      room.players.push(player);
    }

    socket.join(room.code);
    socket.data.roomCode = room.code;
    cb?.({ ok: true, code: room.code });
    emitState(room.code);
  });

  // ——— Редактирование профиля: имя (аватар-портрет подбирается автоматически) ———
  socket.on('profile:update', (payload) => {
    const found = findPlayerBySocket(socket.id);
    if (!found) return;
    const { room, player } = found;
    if (typeof payload?.name === 'string') {
      const n = payload.name.trim().slice(0, 24);
      if (n) player.name = n;
    }
    if (typeof payload?.avatar === 'string') {
      // Лимит ~150 КБ data-URL, чтобы не раздувать состояние комнаты.
      if (payload.avatar.length <= 200000) player.avatar = payload.avatar;
    }
    emitState(room.code);
  });

  // ——— Выбор стиля игры (только хост, в лобби) ———
  socket.on('room:setStyle', (payload) => {
    const found = findPlayerBySocket(socket.id);
    if (!found) return;
    const { room, player } = found;
    if (room.hostId !== player.id || room.phase !== 'lobby') return;
    const allowed = ['classic', 'crazy', 'combined'];
    if (!allowed.includes(payload?.style)) return;
    room.style = payload.style;
    emitState(room.code);
  });

  // ——— Старт игры (только хост) ———
  socket.on('game:start', () => {
    const found = findPlayerBySocket(socket.id);
    if (!found) return;
    const { room, player } = found;
    if (room.hostId !== player.id) return;
    const err = startGame(room);
    if (err) {
      socket.emit('game:error', err);
      return;
    }
    emitState(room.code);
  });

  // ——— Открытие характеристики ———
  socket.on('game:reveal', (payload) => {
    const found = findPlayerBySocket(socket.id);
    if (!found) return;
    const { room, player } = found;
    const key = payload?.key as TraitKey;
    const err = revealTrait(room, player, key);
    if (err) {
      socket.emit('game:error', err);
      return;
    }
    emitState(room.code);
  });

  // ——— Голосование ———
  socket.on('vote:cast', (payload) => {
    const found = findPlayerBySocket(socket.id);
    if (!found) return;
    const { room, player } = found;
    const targetId = String(payload?.targetId || '');
    const err = castVote(room, player, targetId);
    if (err) {
      socket.emit('game:error', err);
      return;
    }
    emitState(room.code);
  });

  // ——— Спец-возможность ———
  socket.on('ability:use', (payload) => {
    const found = findPlayerBySocket(socket.id);
    if (!found) return;
    const { room, player } = found;
    const targetId = payload?.targetId ? String(payload.targetId) : undefined;
    const result = useAbility(room, player, { targetId });
    if (result.error) {
      socket.emit('game:error', result.error);
      return;
    }
    if (result.peek) {
      io.to(result.peek.toSocketId).emit('ability:peek', {
        targetName: result.peek.targetName,
        label: result.peek.label,
        value: result.peek.value,
      });
    }
    emitState(room.code);
  });

  // ——— Сыграть заново (только хост) ———
  socket.on('game:restart', () => {
    const found = findPlayerBySocket(socket.id);
    if (!found) return;
    const { room, player } = found;
    if (room.hostId !== player.id) return;
    restartToLobby(room);
    emitState(room.code);
  });

  // ——— Отключение ———
  socket.on('disconnect', () => {
    const found = findPlayerBySocket(socket.id);
    if (!found) return;
    const { room, player } = found;
    player.connected = false;

    // В лобби отключившихся убираем из списка, чтобы не мешали.
    if (room.phase === 'lobby') {
      room.players = room.players.filter((p) => p.id !== player.id);
    }

    // Если ушёл хост — передаём роль первому подключённому.
    if (room.hostId === player.id) {
      const next = room.players.find((p) => p.connected);
      if (next) {
        room.hostId = next.id;
        room.players.forEach((p) => (p.isHost = p.id === next.id));
      }
    }

    // Пустую комнату удаляем.
    if (room.players.length === 0 || room.players.every((p) => !p.connected)) {
      deleteRoom(room.code);
      console.log(`[room ${room.code}] удалена (никого не осталось)`);
      return;
    }

    emitState(room.code);
  });
});

// Продакшен (single-service): сервер сам отдаёт собранный клиент из client/dist.
// В деве клиент крутит Vite на 5173, dist обычно нет — тогда этот блок пропускается.
const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));
const indexHtml = join(clientDist, 'index.html');
if (existsSync(indexHtml)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => res.sendFile(indexHtml)); // SPA-фолбэк для /room/:code
  console.log('Раздаю собранный клиент из', clientDist);
} else {
  app.get('/', (_req, res) => res.send('Bunker server is running (клиент не собран — режим разработки)'));
}

httpServer.listen(PORT, () => {
  console.log(`Bunker server слушает порт ${PORT}`);
});

// Защита от падения процесса на непойманных ошибках в одной комнате.
process.on('uncaughtException', (e) => console.error('uncaughtException', e));
process.on('unhandledRejection', (e) => console.error('unhandledRejection', e));
