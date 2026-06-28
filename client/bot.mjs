// Игрок, которым управляет ассистент: держит постоянное соединение с комнатой,
// печатает состояние и выполняет ходы из файла-команд (.bot-move.txt).
import { io } from 'socket.io-client';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const URL = 'http://localhost:3001';
const CODE = (process.argv[2] || '7TTDN').toUpperCase();
const NAME = process.argv[3] || 'Клод 🤖';
const CLIENT_ID = 'klod-bot-fixed-id-001';
const MOVE_FILE = 'C:/Users/evgexahaha/Desktop/bunkerGame/.bot-move.txt';

const socket = io(URL, { forceNew: true });

socket.on('connect', () => {
  console.log('CONNECTED>');
  socket.emit('room:join', { code: CODE, name: NAME, clientId: CLIENT_ID }, (r) => {
    console.log('JOIN>', JSON.stringify(r));
  });
});
socket.on('disconnect', () => console.log('DISCONNECTED>'));
socket.on('game:error', (e) => console.log('ERROR>', e));
socket.on('room:state', (s) => printState(s));

function printState(s) {
  console.log(
    `STATE> phase=${s.phase} stage=${s.stage} round=${s.round} myTurn=${s.turnId === s.youId} capacity=${s.capacity} active=${s.activeCount}`,
  );
  if (s.self) {
    console.log('HAND>');
    s.self.forEach((t) => console.log(`   ${t.key} = ${t.value}${t.revealed ? '   [ОТКРЫТО]' : ''}`));
  }
  console.log('PLAYERS>');
  s.players.forEach((p) => {
    const tags = [
      p.id === s.youId ? '(это я)' : '',
      p.isHost ? '(хост)' : '',
      p.eliminated ? '(изгнан)' : '',
      p.isTurn ? '<-сейчас ходит' : '',
      p.hasVoted ? 'проголосовал' : '',
      p.connected ? '' : '(отключён)',
    ]
      .filter(Boolean)
      .join(' ');
    console.log(`   • ${p.name}  id=${p.id}  ${tags}`);
    p.revealedTraits.forEach((t) => console.log(`       ${t.label}: ${t.value}`));
  });
  console.log('LOG> ' + s.log.slice(-4).join('  ||  '));
  console.log('-----');
}

// Канал команд: пишем в .bot-move.txt строку "reveal <ключ>" или "vote <id>".
setInterval(() => {
  try {
    if (!existsSync(MOVE_FILE)) return;
    const cmd = readFileSync(MOVE_FILE, 'utf8').trim();
    if (!cmd) return;
    writeFileSync(MOVE_FILE, '');
    const [action, arg] = cmd.split(/\s+/);
    if (action === 'reveal' && arg) {
      socket.emit('game:reveal', { key: arg });
      console.log('DID> reveal ' + arg);
    } else if (action === 'vote' && arg) {
      socket.emit('vote:cast', { targetId: arg });
      console.log('DID> vote ' + arg);
    } else {
      console.log('BADCMD> ' + cmd);
    }
  } catch (e) {
    console.log('MOVEERR> ' + e.message);
  }
}, 400);
