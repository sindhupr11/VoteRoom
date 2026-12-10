import axios from 'axios';

// Same-origin /api by default: Vercel routes it to Django, and `npm start` proxies it to localhost:8000.
// Set REACT_APP_API_URL at build time only if the API lives on another domain.
const baseURL = (process.env.REACT_APP_API_URL || '/api').replace(/\/+$/, '');

const api = axios.create({ baseURL });

export default api;

export function errorMessage(error) {
  const data = error?.response?.data;
  if (data && typeof data === 'object') {
    const first = Object.values(data).flat()[0];
    if (first) return String(first);
  }
  if (!error?.response) return "Can't reach VoteRoom. Check your connection.";
  return 'Something went wrong. Try again.';
}

// Room codes: 6 characters, no 0/O/1/I.
export const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;
export const normalizeCode = (value = '') => value.toUpperCase().replace(/[^A-Z0-9]/g, '');

export const letter = (i) => String.fromCharCode(65 + i);

export const siteHost = () => window.location.host;
export const voterLink = (code) => `${window.location.origin}/${code}`;
export const hostLink = (code, token) => `${window.location.origin}/${code}/host#key=${token}`;

// ---- Local storage: this browser's voter id and the rooms it hosts ----

const VOTER_KEY = 'voteroom:voter';
const HOSTED_KEY = 'voteroom:hosted';

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable (private mode); the app still works for this visit.
  }
}

export function getVoterId() {
  let id = read(VOTER_KEY, null);
  if (!id) {
    id = window.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    write(VOTER_KEY, id);
  }
  return id;
}

export const getHostedRooms = () => read(HOSTED_KEY, []);

export function saveHostedRoom(room) {
  const others = getHostedRooms().filter((r) => r.code !== room.code);
  write(HOSTED_KEY, [room, ...others]);
}

export function updateHostedRoom(code, patch) {
  const rooms = getHostedRooms();
  if (!rooms.some((r) => r.code === code)) return;
  write(HOSTED_KEY, rooms.map((r) => (r.code === code ? { ...r, ...patch } : r)));
}

export function forgetHostedRoom(code) {
  write(HOSTED_KEY, getHostedRooms().filter((r) => r.code !== code));
}

export const getHostToken = (code) => getHostedRooms().find((r) => r.code === code)?.token;

export function hostHeaders(code) {
  const token = getHostToken(code);
  return token ? { 'X-Host-Token': token } : {};
}
