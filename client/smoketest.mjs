// Быстрый сетевой тест игрового цикла на нескольких сокет-клиентах.
// Запуск из папки client:  node smoketest.mjs
import { io } from 'socket.io-client';

const URL = 'http://localhost:3001';
const N = 4;
const clients = [];
let roomCode = null;
const revealActed = new Set(); // ключи "clientIdx:round:turnId"
const voteActed = new Set(); // ключи "clientIdx:round"

function makeClient(idx) {
  const clientId = `test-client-${idx}-${Math.random().toString(36).slice(2)}`;
  const socket = io(URL, { forceNew: true });
  const c = { idx, clientId, socket, state: null, myId: clientId };
  socket.on('room:state', (s) => {
    c.state = s;
    drive(c);
  });
  socket.on('game:error', (e) => console.log(`[client ${idx}] game:error: ${e}`));
  clients.push(c);
  return c;
}

let finished = false;
function drive(c) {
  const s = c.state;
  if (!s || finished) return;

  if (s.phase === 'finished') {
    finished = true;
    const survivors = s.players.filter((p) => !p.eliminated).map((p) => p.name);
    console.log('\n=== ИГРА ОКОНЧЕНА ===');
    console.log('Выжившие в бункере:', survivors.join(', '));
    console.log('\nЖурнал:');
    s.log.forEach((l) => console.log('  •', l));
    setTimeout(() => {
      clients.forEach((cl) => cl.socket.close());
      process.exit(0);
    }, 200);
    return;
  }

  if (s.phase !== 'playing') return;
  const me = s.players.find((p) => p.id === s.youId);
  if (!me || me.eliminated) return;

  if (s.stage === 'reveal' && s.turnId === s.youId) {
    const key = `${c.idx}:${s.round}:${s.turnId}`;
    if (revealActed.has(key)) return;
    revealActed.add(key);
    const trait = (s.self || []).find((t) => !t.revealed);
    if (trait) {
      setTimeout(() => c.socket.emit('game:reveal', { key: trait.key }), 30);
    }
  }

  if (s.stage === 'vote') {
    const key = `${c.idx}:${s.round}`;
    if (voteActed.has(key)) return;
    const target = s.players.find((p) => !p.eliminated && p.id !== s.youId);
    if (target) {
      voteActed.add(key);
      setTimeout(() => c.socket.emit('vote:cast', { targetId: target.id }), 30);
    }
  }
}

// Сценарий: клиент 0 создаёт комнату, остальные подключаются, затем старт.
const host = makeClient(0);
host.socket.on('connect', () => {
  host.socket.emit('room:create', { name: 'Хост', clientId: host.clientId }, (res) => {
    if (!res?.ok) {
      console.error('Не удалось создать комнату:', res);
      process.exit(1);
    }
    roomCode = res.code;
    console.log('Комната создана:', roomCode);

    for (let i = 1; i < N; i++) {
      const c = makeClient(i);
      c.socket.on('connect', () => {
        c.socket.emit('room:join', { code: roomCode, name: `Игрок${i}`, clientId: c.clientId }, (r) => {
          if (!r?.ok) console.error(`Игрок${i} не вошёл:`, r);
        });
      });
    }

    // Стартуем, когда все подключились.
    setTimeout(() => {
      console.log('Старт игры...');
      host.socket.emit('game:start');
    }, 800);
  });
});

setTimeout(() => {
  if (!finished) {
    console.error('\n[ТАЙМАУТ] Игра не завершилась за 15 секунд — возможна логическая ошибка.');
    process.exit(1);
  }
}, 15000);
