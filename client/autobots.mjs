// Несколько авто-игроков в одном процессе: каждый сам открывает карту в свой ход
// и голосует случайно во время голосования. Для нагрузочного/функционального теста.
import { io } from 'socket.io-client';

const URL = 'http://localhost:3001';
const CODE = (process.argv[2] || '7TTDN').toUpperCase();

const BOTS = [
  { name: 'Бот Аня', id: 'autobot-anya' },
  { name: 'Бот Боря', id: 'autobot-borya' },
  { name: 'Бот Вера', id: 'autobot-vera' },
  { name: 'Бот Гена', id: 'autobot-gena' },
];

for (const b of BOTS) makeBot(b.name, b.id);
console.log('autobots starting:', BOTS.map((b) => b.name).join(', '));

function makeBot(name, clientId) {
  const socket = io(URL, { forceNew: true });
  const revealActed = new Set();
  const voteActed = new Set();

  socket.on('connect', () =>
    socket.emit('room:join', { code: CODE, name, clientId }, (r) =>
      console.log('JOIN>', name, JSON.stringify(r)),
    ),
  );
  socket.on('game:error', (e) => console.log('ERROR>', name, e));

  socket.on('room:state', (s) => {
    if (s.phase !== 'playing') return;
    const me = s.players.find((p) => p.id === s.youId);
    if (!me || me.eliminated) return;

    // Свой ход — открываем первую неоткрытую характеристику.
    if (s.stage === 'reveal' && s.turnId === s.youId) {
      const key = `${s.round}:${s.turnId}`;
      if (revealActed.has(key)) return;
      revealActed.add(key);
      const trait = (s.self || []).find((t) => !t.revealed);
      if (trait) {
        setTimeout(() => {
          socket.emit('game:reveal', { key: trait.key });
          console.log(`${name} открывает ${trait.key}: ${trait.value}`);
        }, 700 + Math.random() * 600);
      }
    }

    // Голосование — выбираем случайного живого игрока (не себя).
    if (s.stage === 'vote') {
      const key = `${s.round}`;
      if (voteActed.has(key)) return;
      const targets = s.players.filter((p) => !p.eliminated && p.id !== s.youId);
      if (targets.length) {
        voteActed.add(key);
        const t = targets[Math.floor(Math.random() * targets.length)];
        setTimeout(() => {
          socket.emit('vote:cast', { targetId: t.id });
          console.log(`${name} голосует против ${t.name}`);
        }, 900 + Math.random() * 900);
      }
    }
  });
}
