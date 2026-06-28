import { io } from 'socket.io-client';

// Куда подключать сокет:
// - прод (собранный клиент раздаётся самим сервером, напр. на Railway):
//   тот же origin, что и сайт — io() без URL;
// - дев: сервер на том же хосте, порт 3001 (удобно для игры по локальной сети);
// - можно явно переопределить через VITE_SERVER_URL.
const EXPLICIT = import.meta.env.VITE_SERVER_URL as string | undefined;

export const socket = EXPLICIT
  ? io(EXPLICIT, { autoConnect: true })
  : import.meta.env.PROD
    ? io({ autoConnect: true })
    : io(`http://${window.location.hostname}:3001`, { autoConnect: true });

const CLIENT_ID_KEY = 'bunker:clientId';
const NAME_KEY = 'bunker:name';

export function getClientId(): string {
  let id = localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

export function getName(): string {
  return localStorage.getItem(NAME_KEY) || '';
}

export function setName(name: string): void {
  localStorage.setItem(NAME_KEY, name.trim());
}

const AVATAR_KEY = 'bunker:avatar';

export function getAvatar(): string {
  return localStorage.getItem(AVATAR_KEY) || '';
}

export function setAvatar(avatar: string): void {
  localStorage.setItem(AVATAR_KEY, avatar);
}
