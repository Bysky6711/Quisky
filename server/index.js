import { createServer } from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import express from 'express';
import { Server } from 'socket.io';

const PORT = Number(process.env.PORT || 3001);
const app = express();
const httpServer = createServer(app);
const games = new Map();
const timers = new Map();
const SINGLE_GAME_ID = 'sylwester-quiz';
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable('x-powered-by');
app.get('/health', (_request, response) => response.json({ ok: true, service: 'sylwestrowy-quiz' }));
app.get('/', (_request, response) => response.json({ service: 'Sylwestrowy Quiz', socketIo: true }));

const io = new Server(httpServer, {
  cors: {
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('To źródło nie jest dozwolone.'));
    },
    methods: ['GET', 'POST'],
  },
  pingInterval: 25000,
  pingTimeout: 20000,
});

const ROOM_TTL = 6 * 60 * 60 * 1000;
const MAX_PLAYERS = 24;
const QUESTION_COUNT = 5;

function makeToken() {
  return randomBytes(32).toString('base64url');
}

function safeRoom(room, includeAnswer = false) {
  const activeQuestion = room.activeQuestion
    ? {
        ...room.activeQuestion,
        answer: room.activeQuestion.answerRevealed || includeAnswer ? room.activeQuestion.answer : undefined,
        credit: room.activeQuestion.answerRevealed || includeAnswer ? room.activeQuestion.credit : undefined,
      }
    : null;
  return {
    players: room.players,
    categories: room.categories.map((category) => ({
      id: category.id,
      name: category.name,
      icon: category.icon,
      color: category.color,
      tiles: category.tiles.map((tile) => ({ id: tile.id, order: tile.order, used: tile.used })),
    })),
    settings: room.settings,
    activeQuestion,
    timer: room.timer,
    lastResult: room.lastResult,
    canUndo: Boolean(room.undo),
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  };
}

function sendState(room) {
  room.updatedAt = Date.now();
  io.to(SINGLE_GAME_ID).emit('game:state', safeRoom(room));
  for (const socket of io.sockets.sockets.values()) {
    if (socket.data.gameId === SINGLE_GAME_ID && socket.data.role === 'host') {
      socket.emit('game:hostState', safeRoom(room, true));
    }
  }
}

function clearTimer(gameId) {
  const handle = timers.get(gameId);
  if (handle) clearTimeout(handle);
  timers.delete(gameId);
}

function scheduleTimer(room) {
  clearTimer(SINGLE_GAME_ID);
  if (room.timer.status !== 'running' || !room.timer.endsAt) return;
  const delay = Math.max(0, room.timer.endsAt - Date.now());
  const handle = setTimeout(() => {
    const current = games.get(SINGLE_GAME_ID);
    if (!current || current.timer.status !== 'running') return;
    current.timer.status = 'elapsed';
    current.timer.endsAt = null;
    current.timer.remainingMs = 0;
    current.timer.elapsedAt = Date.now();
    sendState(current);
  }, delay);
  timers.set(SINGLE_GAME_ID, handle);
}

function errorAck(ack, message) {
  if (typeof ack === 'function') ack({ ok: false, error: message });
}

function okAck(ack, value = {}) {
  if (typeof ack === 'function') ack({ ok: true, ...value });
}

function getRoomForHost(socket, ack) {
  const room = games.get(SINGLE_GAME_ID);
  if (!room || socket.data.role !== 'host' || !sameToken(socket.data.adminToken, room.adminToken)) {
    errorAck(ack, 'Brak uprawnień prowadzącego lub gra już nie istnieje.');
    return null;
  }
  return room;
}

function sameToken(candidate, actual) {
  if (typeof candidate !== 'string' || typeof actual !== 'string') return false;
  const left = Buffer.from(candidate);
  const right = Buffer.from(actual);
  return left.length === right.length && timingSafeEqual(left, right);
}

function safeHttpUrl(value) {
  const url = String(value || '').trim();
  return /^https?:\/\//i.test(url) ? url.slice(0, 500) : '';
}

function cleanName(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 32);
}

function normalizePlayers(input) {
  if (!Array.isArray(input) || input.length < 1 || input.length > MAX_PLAYERS) return null;
  const names = input.map(cleanName);
  const normalized = names.map((name) => name.toLocaleLowerCase('pl-PL'));
  if (names.some((name) => !name) || new Set(normalized).size !== normalized.length) return null;
  return names.map((name) => ({ id: randomBytes(7).toString('hex'), name, score: 0 }));
}

function normalizeCategories(input) {
  if (!Array.isArray(input) || input.length !== 1) return null;
  const ids = new Set();
  const result = [];
  for (const raw of input) {
    if (!raw || typeof raw.id !== 'string' || ids.has(raw.id)) return null;
    ids.add(raw.id);
    if (!Array.isArray(raw.tiles) || raw.tiles.length !== QUESTION_COUNT) return null;
    const tileIds = new Set();
    const tiles = [];
    for (let index = 0; index < QUESTION_COUNT; index += 1) {
      const tile = raw.tiles[index];
      if (!tile || typeof tile.id !== 'string' || tileIds.has(tile.id) || typeof tile.image !== 'string') return null;
      tileIds.add(tile.id);
      tiles.push({
        id: tile.id.slice(0, 120),
        order: index + 1,
        answer: String(tile.answer || 'Odpowiedź').slice(0, 120),
        image: tile.image.replace(/\\/g, '/').replace(/^\/+/, '').slice(0, 260),
        credit: {
          artist: String(tile.credit?.artist || '').slice(0, 180),
          license: String(tile.credit?.license || '').slice(0, 100),
          licenseUrl: safeHttpUrl(tile.credit?.licenseUrl),
          sourcePage: safeHttpUrl(tile.credit?.sourcePage),
          commonsFile: safeHttpUrl(tile.credit?.commonsFile),
        },
        used: false,
      });
    }
    result.push({
      id: raw.id.slice(0, 32),
      name: String(raw.name || 'Kategoria').slice(0, 40),
      icon: String(raw.icon || 'sparkles').slice(0, 32),
      color: /^#[0-9a-f]{6}$/i.test(raw.color) ? raw.color : '#e5b85c',
      tiles,
    });
  }
  return result;
}

function findTile(room, tileId) {
  for (const category of room.categories) {
    const tile = category.tiles.find((item) => item.id === tileId);
    if (tile) return { category, tile };
  }
  return null;
}

function requireActiveQuestion(room, ack) {
  if (!room.activeQuestion) {
    errorAck(ack, 'Najpierw wybierz kafelek z planszy.');
    return false;
  }
  return true;
}

function attachHost(socket, adminToken) {
  socket.data.gameId = SINGLE_GAME_ID;
  socket.data.role = 'host';
  socket.data.adminToken = adminToken;
  socket.join(SINGLE_GAME_ID);
}

function attachDisplay(socket) {
  socket.data.gameId = SINGLE_GAME_ID;
  socket.data.role = 'display';
  socket.join(SINGLE_GAME_ID);
}

io.on('connection', (socket) => {
  socket.on('game:status', (_payload, ack) => {
    const room = games.get(SINGLE_GAME_ID);
    if (room) attachDisplay(socket);
    okAck(ack, { active: Boolean(room), state: room ? safeRoom(room) : null });
  });

  socket.on('game:create', (payload, ack) => {
    if (games.has(SINGLE_GAME_ID)) return errorAck(ack, 'Rozgrywka już trwa. Zakończ ją przed uruchomieniem nowej.');
    const categories = normalizeCategories(payload?.categories);
    if (!categories) return errorAck(ack, 'Wybierz dokładnie jedną kategorię.');
    const players = normalizePlayers(payload?.players);
    if (!players) return errorAck(ack, 'Dodaj od jednego do 24 uczestników bez powtarzających się imion.');
    const durationSeconds = Number(payload?.durationSeconds);
    const initialDuration = Number.isFinite(durationSeconds) ? Math.min(120, Math.max(10, Math.round(durationSeconds))) : 30;
    const adminToken = makeToken();
    const now = Date.now();
    const room = {
      id: SINGLE_GAME_ID,
      adminToken,
      players,
      categories,
      settings: { durationSeconds: initialDuration },
      activeQuestion: null,
      timer: { status: 'idle', durationSeconds: initialDuration, remainingMs: initialDuration * 1000, endsAt: null },
      lastResult: null,
      undo: null,
      createdAt: now,
      updatedAt: now,
    };
    games.set(SINGLE_GAME_ID, room);
    setTimeout(() => {
      const current = games.get(SINGLE_GAME_ID);
      if (current && Date.now() - current.updatedAt >= ROOM_TTL) {
        clearTimer(SINGLE_GAME_ID);
        games.delete(SINGLE_GAME_ID);
        io.to(SINGLE_GAME_ID).emit('game:closed');
      }
    }, ROOM_TTL + 100);
    attachHost(socket, adminToken);
    socket.broadcast.emit('game:started', safeRoom(room));
    okAck(ack, { adminToken, state: safeRoom(room, true) });
  });

  socket.on('game:join', (payload, ack) => {
    const room = games.get(SINGLE_GAME_ID);
    if (!room) return errorAck(ack, 'Nie ma aktywnej rozgrywki. Wybierz kategorię i rozpocznij grę.');
    if (payload?.role === 'host') {
      if (!sameToken(payload?.adminToken, room.adminToken)) return errorAck(ack, 'Nie udało się odzyskać dostępu prowadzącego.');
      attachHost(socket, payload.adminToken);
    } else {
      attachDisplay(socket);
    }
    okAck(ack, { state: safeRoom(room, socket.data.role === 'host'), role: socket.data.role });
  });

  socket.on('game:close', (_payload, ack) => {
    const room = getRoomForHost(socket, ack);
    if (!room) return;
    clearTimer(SINGLE_GAME_ID);
    io.to(SINGLE_GAME_ID).emit('game:closed');
    games.delete(SINGLE_GAME_ID);
    socket.data.gameId = null;
    okAck(ack);
  });

  socket.on('player:add', (payload, ack) => {
    const room = getRoomForHost(socket, ack);
    if (!room) return;
    const name = cleanName(payload?.name);
    if (!name) return errorAck(ack, 'Wpisz imię uczestnika.');
    if (room.players.length >= MAX_PLAYERS) return errorAck(ack, 'Osiągnięto limit uczestników.');
    if (room.players.some((player) => player.name.toLocaleLowerCase('pl-PL') === name.toLocaleLowerCase('pl-PL'))) {
      return errorAck(ack, 'Taka nazwa już jest na liście.');
    }
    room.players.push({ id: randomBytes(7).toString('hex'), name, score: 0 });
    sendState(room);
    okAck(ack);
  });

  socket.on('player:remove', (payload, ack) => {
    const room = getRoomForHost(socket, ack);
    if (!room) return;
    const id = String(payload?.id || '');
    if (!room.players.some((player) => player.id === id)) return errorAck(ack, 'Nie znaleziono uczestnika.');
    room.players = room.players.filter((player) => player.id !== id);
    if (room.undo?.playerId === id) room.undo = null;
    sendState(room);
    okAck(ack);
  });

  socket.on('question:select', (payload, ack) => {
    const room = getRoomForHost(socket, ack);
    if (!room) return;
    if (room.activeQuestion) return errorAck(ack, 'Zakończ poprzednią rundę przed wyborem kolejnego kafelka.');
    const found = findTile(room, String(payload?.tileId || ''));
    if (!found || found.tile.used) return errorAck(ack, 'Ten kafelek jest niedostępny.');
    room.activeQuestion = {
      tileId: found.tile.id,
      categoryId: found.category.id,
      categoryName: found.category.name,
      answer: found.tile.answer,
      image: found.tile.image,
      credit: found.tile.credit,
      order: found.tile.order,
      answerRevealed: false,
    };
    room.lastResult = null;
    room.timer = {
      status: 'running',
      durationSeconds: room.settings.durationSeconds,
      remainingMs: room.settings.durationSeconds * 1000,
      endsAt: Date.now() + room.settings.durationSeconds * 1000,
    };
    scheduleTimer(room);
    sendState(room);
    okAck(ack);
  });

  socket.on('timer:set', (payload, ack) => {
    const room = getRoomForHost(socket, ack);
    if (!room) return;
    const seconds = Number(payload?.seconds);
    if (!Number.isFinite(seconds)) return errorAck(ack, 'Podaj poprawny czas.');
    const durationSeconds = Math.min(120, Math.max(10, Math.round(seconds)));
    room.settings.durationSeconds = durationSeconds;
    if (room.activeQuestion) {
      clearTimer(SINGLE_GAME_ID);
      room.timer = {
        status: 'running',
        durationSeconds,
        remainingMs: durationSeconds * 1000,
        endsAt: Date.now() + durationSeconds * 1000,
      };
      scheduleTimer(room);
    } else {
      room.timer = { status: 'idle', durationSeconds, remainingMs: durationSeconds * 1000, endsAt: null };
    }
    sendState(room);
    okAck(ack);
  });

  socket.on('timer:toggle', (_payload, ack) => {
    const room = getRoomForHost(socket, ack);
    if (!room) return;
    if (!requireActiveQuestion(room, ack)) return;
    if (room.timer.status === 'running') {
      clearTimer(SINGLE_GAME_ID);
      const remainingMs = Math.max(0, room.timer.endsAt - Date.now());
      room.timer.status = remainingMs > 0 ? 'paused' : 'elapsed';
      room.timer.remainingMs = remainingMs;
      room.timer.endsAt = null;
    } else {
      const remainingMs = room.timer.status === 'elapsed' ? room.timer.durationSeconds * 1000 : room.timer.remainingMs;
      room.timer.remainingMs = remainingMs;
      room.timer.status = 'running';
      room.timer.endsAt = Date.now() + remainingMs;
      scheduleTimer(room);
    }
    sendState(room);
    okAck(ack);
  });

  socket.on('timer:add', (payload, ack) => {
    const room = getRoomForHost(socket, ack);
    if (!room) return;
    if (!requireActiveQuestion(room, ack)) return;
    const delta = Math.max(-30, Math.min(30, Math.round(Number(payload?.seconds) || 0)));
    const current = room.timer.status === 'running'
      ? Math.max(0, room.timer.endsAt - Date.now())
      : room.timer.remainingMs;
    const next = Math.max(0, Math.min(120000, current + delta * 1000));
    room.timer.remainingMs = next;
    if (room.timer.status === 'running' && next > 0) {
      room.timer.endsAt = Date.now() + next;
      scheduleTimer(room);
    } else {
      clearTimer(SINGLE_GAME_ID);
      room.timer.status = next > 0 ? 'paused' : 'elapsed';
      room.timer.endsAt = null;
    }
    sendState(room);
    okAck(ack);
  });

  socket.on('answer:reveal', (_payload, ack) => {
    const room = getRoomForHost(socket, ack);
    if (!room) return;
    if (!requireActiveQuestion(room, ack)) return;
    room.activeQuestion.answerRevealed = true;
    sendState(room);
    okAck(ack);
  });

  socket.on('round:award', (payload, ack) => {
    const room = getRoomForHost(socket, ack);
    if (!room) return;
    if (!requireActiveQuestion(room, ack)) return;
    const player = room.players.find((item) => item.id === String(payload?.playerId || ''));
    if (!player) return errorAck(ack, 'Wybierz uczestnika z listy.');
    const question = room.activeQuestion;
    const found = findTile(room, question.tileId);
    if (!found || found.tile.used) return errorAck(ack, 'Ten kafelek nie jest już dostępny.');
    clearTimer(SINGLE_GAME_ID);
    const previousScore = player.score;
    player.score += 1;
    found.tile.used = true;
    room.lastResult = { playerId: player.id, playerName: player.name, answer: question.answer, credit: question.credit };
    room.undo = { playerId: player.id, previousScore, tileId: question.tileId, question };
    room.activeQuestion = null;
    room.timer = { status: 'idle', durationSeconds: room.settings.durationSeconds, remainingMs: room.settings.durationSeconds * 1000, endsAt: null };
    sendState(room);
    okAck(ack);
  });

  socket.on('round:skip', (_payload, ack) => {
    const room = getRoomForHost(socket, ack);
    if (!room) return;
    if (!requireActiveQuestion(room, ack)) return;
    const question = room.activeQuestion;
    const found = findTile(room, question.tileId);
    if (!found) return errorAck(ack, 'Nie znaleziono kafelka.');
    clearTimer(SINGLE_GAME_ID);
    found.tile.used = true;
    room.undo = null;
    room.lastResult = { playerId: null, playerName: 'Bez poprawnej odpowiedzi', answer: question.answer, credit: question.credit };
    room.activeQuestion = null;
    room.timer = { status: 'idle', durationSeconds: room.settings.durationSeconds, remainingMs: room.settings.durationSeconds * 1000, endsAt: null };
    sendState(room);
    okAck(ack);
  });

  socket.on('answer:undo', (_payload, ack) => {
    const room = getRoomForHost(socket, ack);
    if (!room) return;
    if (!room.undo) return errorAck(ack, 'Nie ma odpowiedzi do cofnięcia.');
    const change = room.undo;
    const player = room.players.find((item) => item.id === change.playerId);
    const found = findTile(room, change.tileId);
    if (!player || !found) return errorAck(ack, 'Nie można cofnąć tej odpowiedzi.');
    clearTimer(SINGLE_GAME_ID);
    player.score = change.previousScore;
    found.tile.used = false;
    room.activeQuestion = { ...change.question, answerRevealed: true };
    room.lastResult = null;
    room.undo = null;
    room.timer = { status: 'paused', durationSeconds: room.settings.durationSeconds, remainingMs: room.settings.durationSeconds * 1000, endsAt: null };
    sendState(room);
    okAck(ack);
  });

  socket.on('disconnect', () => {
    socket.data.gameId = null;
  });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log('Socket.IO server listening on port ' + PORT);
});
