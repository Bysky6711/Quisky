import { useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import {
  Apple, ArrowUpRight, BookOpen, BriefcaseBusiness, Bug, Calculator,
  Carrot, Check, ChevronDown, CircleHelp, Clock3, Crown, ExternalLink, Flag,
  Fullscreen, Gamepad2, Globe2, Hourglass, Landmark, Minus, Orbit, Pause,
  Play, Plus, Radio, RotateCcw, Shapes, Sparkles, Trophy, UtensilsCrossed,
  Users, X, Youtube,
} from 'lucide-react';
import catalog from './data/catalog.json';

const BASE = import.meta.env.BASE_URL || '/';
const DEFAULT_CATEGORY = 'owoce';
const DURATIONS = [15, 20, 30, 45, 60, 90];
const QUESTION_COUNT = 5;
const CATEGORY_ICONS = {
  bajki: BookOpen,
  flagi: Flag,
  gry: Gamepad2,
  historia: Landmark,
  internet: Globe2,
  kosmos: Orbit,
  logo: Shapes,
  matma: Calculator,
  owady: Bug,
  owoce: Apple,
  potrawy: UtensilsCrossed,
  sport: Trophy,
  warzywa: Carrot,
  youtube: Youtube,
  zawody: BriefcaseBusiness,
};

function choose(items, amount) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
  }
  return shuffled.slice(0, amount);
}

function makeBoard(categoryIds) {
  return catalog
    .filter((category) => categoryIds.includes(category.id))
    .map((category) => ({
      id: category.id,
      name: category.name,
      icon: category.icon,
      color: category.color,
      tiles: choose(category.items, QUESTION_COUNT).map((item, index) => ({
        id: item.id,
        image: item.image,
        answer: item.answer,
        credit: item.credit,
        order: index + 1,
      })),
    }));
}

function makeSocket() {
  const url = import.meta.env.VITE_SOCKET_URL?.trim() || undefined;
  return io(url, { autoConnect: true, reconnection: true, reconnectionAttempts: Infinity, timeout: 8000 });
}

function getRoomToken() {
  try {
    return window.localStorage.getItem('sylwestrowy-quiz-host') || '';
  } catch {
    return '';
  }
}

function setRoomToken(token) {
  try {
    window.localStorage.setItem('sylwestrowy-quiz-host', token);
  } catch {
    // The host can still control the current tab if local storage is unavailable.
  }
}

function removeRoomToken() {
  try {
    window.localStorage.removeItem('sylwestrowy-quiz-host');
  } catch {
    // Nothing to clean up in private browsing contexts.
  }
}

function App() {
  const socket = useMemo(makeSocket, []);
  const connectionRef = useRef(null);
  const [connected, setConnected] = useState(socket.connected);
  const [room, setRoom] = useState(null);
  const [role, setRole] = useState('home');
  const [roomError, setRoomError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState(DEFAULT_CATEGORY);
  const [setupPlayers, setSetupPlayers] = useState([]);
  const [setupName, setSetupName] = useState('');
  const [duration, setDuration] = useState(30);
  const [busy, setBusy] = useState(false);

  const params = new URLSearchParams(window.location.search);
  const routeRole = params.get('view') === 'screen' ? 'display' : '';

  useEffect(() => {
    function joinGame(target) {
      connectionRef.current = target;
      socket.emit('game:join', target, (result) => {
        if (!result?.ok) {
          connectionRef.current = null;
          setRoom(null);
          setRole('home');
          if (target.role === 'host') {
            removeRoomToken();
            socket.emit('game:status', {}, (status) => {
              if (status?.ok && status.active) {
                setRoom(status.state);
                setRole('display');
                setRoomError('');
              }
            });
          }
          setRoomError(result?.error || 'Nie udało się połączyć z grą.');
          return;
        }
        setRoom(result.state);
        setRole(target.role);
        setRoomError('');
      });
    }

    const handleConnect = () => {
      setConnected(true);
      setRoomError('');
      const savedTarget = connectionRef.current;
      const hostToken = getRoomToken();
      const target = savedTarget || (routeRole === 'display'
        ? { role: 'display', adminToken: '' }
        : hostToken ? { role: 'host', adminToken: hostToken } : null);
      if (target) {
        joinGame(target);
      } else {
        socket.emit('game:status', {}, (result) => {
          if (!result?.ok || !result.active) return;
          setRoom(result.state);
          setRole('display');
        });
      }
    };
    const handleDisconnect = () => setConnected(false);
    const handleConnectError = () => setConnected(false);
    const handleState = (next) => setRoom(next);
    const handleStarted = () => {
      if (connectionRef.current?.role !== 'host') joinGame({ role: 'display', adminToken: '' });
    };
    const handleClosed = () => {
      removeRoomToken();
      setRoom(null);
      setRole('home');
      setRoomError('Rozgrywka została zakończona. Możesz wybrać nową kategorię.');
      connectionRef.current = null;
      if (routeRole !== 'display') setSearch('');
    };
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('game:state', handleState);
    socket.on('game:hostState', handleState);
    socket.on('game:started', handleStarted);
    socket.on('game:closed', handleClosed);
    if (socket.connected) handleConnect();
    else socket.connect();
    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('game:state', handleState);
      socket.off('game:hostState', handleState);
      socket.off('game:started', handleStarted);
      socket.off('game:closed', handleClosed);
      socket.disconnect();
    };
  }, [routeRole, socket]);

  useEffect(() => {
    if (!notice) return undefined;
    const handle = window.setTimeout(() => setNotice(''), 2800);
    return () => window.clearTimeout(handle);
  }, [notice]);

  function setSearch(value) {
    const url = value ? window.location.pathname + value : window.location.pathname;
    window.history.replaceState({}, '', url);
  }

  function report(error) {
    setNotice('');
    setRoomError(typeof error === 'string' ? error : 'Nie udało się zapisać zmiany.');
    window.setTimeout(() => setRoomError(''), 3500);
  }

  function emitHost(event, payload = {}, onSuccess) {
    if (!socket.connected) {
      report('Brak połączenia z serwerem. Poczekaj na ponowne połączenie.');
      return;
    }
    socket.emit(event, payload, (result) => {
      if (!result?.ok) return report(result?.error || 'Nie udało się zapisać zmiany.');
      if (onSuccess) onSuccess(result);
    });
  }

  function createGame() {
    if (!connected) return report('Serwer jeszcze się uruchamia. Spróbuj za chwilę.');
    if (setupPlayers.length === 0) return report('Dodaj przynajmniej jednego uczestnika przed startem.');
    setBusy(true);
    socket.emit('game:create', { categories: makeBoard([selectedCategoryId]), players: setupPlayers, durationSeconds: duration }, (result) => {
      setBusy(false);
      if (!result?.ok) return report(result?.error || 'Nie udało się rozpocząć gry.');
      setRoomToken(result.adminToken);
      connectionRef.current = { role: 'host', adminToken: result.adminToken };
      setRoom(result.state);
      setRole('host');
      setRoomError('');
      setSearch('');
    });
  }

  function addSetupPlayer(event) {
    event.preventDefault();
    const name = setupName.replace(/\s+/g, ' ').trim().slice(0, 32);
    if (!name) return;
    if (setupPlayers.length >= 24) return report('Możesz dodać maksymalnie 24 uczestników.');
    if (setupPlayers.some((player) => player.toLocaleLowerCase('pl-PL') === name.toLocaleLowerCase('pl-PL'))) {
      return report('Taka osoba jest już na liście.');
    }
    setSetupPlayers((current) => [...current, name]);
    setSetupName('');
  }

  function openScreen() {
    window.open(window.location.origin + BASE + '?view=screen', '_blank', 'noopener,noreferrer');
  }

  function leaveRoom(close = false) {
    if (close && role === 'host' && room) {
      emitHost('game:close', {}, () => {
        removeRoomToken();
        connectionRef.current = null;
        setRoom(null);
        setRole('home');
        setSearch('');
      });
      return;
    }
    if (role === 'host') removeRoomToken();
    connectionRef.current = null;
    setRoom(null);
    setRole('home');
    setRoomError('');
    setSearch('');
  }

  if (room && role === 'display') {
    return (
      <ScreenView
        room={room}
        roomError={roomError}
      />
    );
  }

  if (room && role === 'host') {
    return (
      <HostView
        room={room}
        connected={connected}
        roomError={roomError}
        notice={notice}
        onEmit={emitHost}
        onLeave={leaveRoom}
        onClearError={() => setRoomError('')}
      />
    );
  }

  if (routeRole === 'display') return <WaitingScreen />;

  return (
    <HomeView
      connected={connected}
      roomError={roomError}
      selectedCategoryId={selectedCategoryId}
      onSelectCategory={setSelectedCategoryId}
      players={setupPlayers}
      playerName={setupName}
      onPlayerNameChange={setSetupName}
      onAddPlayer={addSetupPlayer}
      onRemovePlayer={(name) => setSetupPlayers((current) => current.filter((player) => player !== name))}
      duration={duration}
      onDurationChange={setDuration}
      onCreate={createGame}
      onOpenScreen={openScreen}
      onDismissError={() => setRoomError('')}
      busy={busy}
    />
  );
}

function HomeView({
  connected, roomError, selectedCategoryId, onSelectCategory, players, playerName,
  onPlayerNameChange, onAddPlayer, onRemovePlayer, duration, onDurationChange,
  onCreate, onOpenScreen, onDismissError, busy,
}) {
  const selectedCategory = catalog.find((category) => category.id === selectedCategoryId);

  return (
    <div className="app-backdrop home-backdrop">
      <div className="glow glow-one" />
      <div className="glow glow-two" />
      <div className="controller-shell">
        {roomError && <Toast message={roomError} onClose={onDismissError} />}
        <main className="controller-main">
          <div className="controller-heading">
            <div>
              <span className="section-kicker">PANEL PROWADZĄCEGO</span>
              <h1>Wybierz kategorię</h1>
              <p>Pięć pytań. Każda poprawna odpowiedź liczy się do wyniku.</p>
            </div>
            <span className="controller-connection"><ConnectionPill connected={connected} /></span>
          </div>

          <section className="category-board-panel">
            <div className="category-board-heading">
              <div><span className="setting-label">Kategorie gry</span><small>Wybierz jedną kategorię na tę rozgrywkę.</small></div>
              <span className="selected-category-label" style={{ '--category-color': selectedCategory?.color || '#e5b85c' }}>
                <CategoryIcon categoryId={selectedCategoryId} size={17} /> {selectedCategory?.name}
              </span>
            </div>
            <div className="category-picker">
              {catalog.map((category) => {
                const active = selectedCategoryId === category.id;
                return (
                  <button
                    className={'category-pick' + (active ? ' is-selected' : '')}
                    style={{ '--category-color': category.color }}
                    key={category.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectCategory(category.id)}
                  >
                    <span className="pick-icon"><CategoryIcon categoryId={category.id} size={26} strokeWidth={1.7} /></span>
                    <span className="pick-copy"><strong>{category.name}</strong><small>5 pytań losowych</small></span>
                    {active && <span className="pick-check"><Check size={17} /></span>}
                  </button>
                );
              })}
            </div>
          </section>

          <div className="controller-setup-grid">
            <section className="setup-players glass-panel">
              <div className="panel-title-row">
                <div className="panel-title-icon"><Users size={18} /></div>
                <div><span className="section-kicker">UCZESTNICY</span><h2>Lista graczy <small>{players.length}</small></h2></div>
              </div>
              <form className="add-player-form" onSubmit={onAddPlayer}>
                <label className="sr-only" htmlFor="setup-player-name">Imię uczestnika</label>
                <input id="setup-player-name" value={playerName} onChange={(event) => onPlayerNameChange(event.target.value.slice(0, 32))} placeholder="Dodaj imię gracza…" maxLength={32} />
                <button className="add-button" type="submit" disabled={!playerName.trim()} aria-label="Dodaj uczestnika"><Plus size={18} /></button>
              </form>
              {players.length ? (
                <div className="setup-player-list">
                  {players.map((name, index) => (
                    <div className="setup-player-row" key={name}>
                      <span className={'player-avatar avatar-' + (index % 5)}>{name.slice(0, 1).toLocaleUpperCase('pl-PL')}</span>
                      <strong>{name}</strong>
                      <button className="remove-player" type="button" aria-label={'Usuń ' + name} onClick={() => onRemovePlayer(name)}><X size={14} /></button>
                    </div>
                  ))}
                </div>
              ) : <div className="setup-player-empty"><Users size={18} /><span>Dodaj osoby, które będą grać.</span></div>}
            </section>

            <section className="setup-launch glass-panel">
              <div className="panel-title-row">
                <div className="panel-title-icon timer-icon"><Hourglass size={18} /></div>
                <div><span className="section-kicker">USTAWIENIA</span><h2>Czas na odpowiedź</h2></div>
              </div>
              <label className="setup-duration-select">
                <Clock3 size={17} />
                <select value={duration} onChange={(event) => onDurationChange(Number(event.target.value))} aria-label="Czas na odpowiedź">
                  {DURATIONS.map((seconds) => <option value={seconds} key={seconds}>{seconds} sekund</option>)}
                </select>
                <ChevronDown size={15} />
              </label>
              <div className="setup-selected-summary" style={{ '--category-color': selectedCategory?.color || '#e5b85c' }}>
                <CategoryIcon categoryId={selectedCategoryId} size={19} />
                <span><small>KATEGORIA</small><strong>{selectedCategory?.name}</strong></span>
                <span className="setup-question-total">5 pytań</span>
              </div>
              <button type="button" className="primary-button create-button" onClick={onCreate} disabled={!connected || busy || players.length === 0}>
                {busy ? <span className="spinner" /> : <Play size={17} />}
                {busy ? 'Przygotowuję grę…' : 'Rozpocznij grę'}
                {!busy && <ArrowUpRight size={17} className="button-arrow" />}
              </button>
              <button type="button" className="secondary-button setup-screen-button" onClick={onOpenScreen}><Fullscreen size={15} /> Otwórz ekran TV</button>
            </section>
          </div>

          <footer className="controller-footer">
            <span><Radio size={13} /> Jedna wspólna gra · synchronizacja na żywo</span>
            <a href={BASE + 'attribution.csv'} target="_blank" rel="noreferrer">Autorzy i licencje zdjęć <ExternalLink size={12} /></a>
          </footer>
        </main>
      </div>
    </div>
  );
}

function HostView({ room, connected, roomError, notice, onEmit, onLeave, onClearError }) {
  const [name, setName] = useState('');
  const [showEnd, setShowEnd] = useState(false);
  const active = room.activeQuestion;
  const allQuestionsUsed = room.categories[0]?.tiles.every((tile) => tile.used);

  function addPlayer(event) {
    event.preventDefault();
    if (!name.trim()) return;
    onEmit('player:add', { name }, () => setName(''));
  }

  function openBoard() {
    const url = window.location.origin + BASE + '?view=screen';
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  return (
    <div className="app-backdrop game-backdrop">
      <div className="glow glow-one" />
      <div className="page-wrap game-wrap">
        <main className="game-main">
          <div className="game-intro">
            <div>
              <div className="section-kicker"><span className="live-dot" /> JEDNA WSPÓLNA ROZGRYWKA</div>
              <h1>Wybierz <em>kafelek.</em></h1>
              <p>{room.categories[0]?.name} · każdy obraz to nowe pytanie.</p>
            </div>
            <div className="round-hint"><span className="hint-icon"><Clock3 size={17} /></span><span>{active ? 'TRWA RUNDA' : room.players.length ? 'PLANSZA GOTOWA' : 'DODAJ GRACZY'}</span><b>{active ? String(active.order).padStart(2, '0') : '—'}</b></div>
          </div>

          {roomError && <InlineAlert message={roomError} onClose={onClearError} />}
          {notice && <InlineAlert message={notice} onClose={onClearError} />}

          {active && <QuestionStage room={room} role="host" onEmit={onEmit} />}
          {room.lastResult && !active && !allQuestionsUsed && <ResultBanner result={room.lastResult} showCredit />}
          {!active && allQuestionsUsed && <WinnerBanner players={room.players} />}

          <div className="host-layout">
            <section className="board-panel">
              <div className="board-panel-heading">
                <div><span className="section-kicker">JEDNA KATEGORIA</span><h2>Wybierz pytanie</h2></div>
                <div className="board-meta"><span className="board-live"><span className="live-dot" /> NA ŻYWO</span><span>{room.categories[0]?.name}</span></div>
              </div>
              <Board room={room} interactive={room.players.length > 0 && !active && connected} onSelect={(tileId) => onEmit('question:select', { tileId })} />
              {room.players.length === 0 && <div className="board-empty-note"><Users size={15} /> Dodaj uczestników, aby odblokować kafelki.</div>}
            </section>

            <aside className="control-column">
              <section className="players-panel glass-panel">
                <div className="panel-title-row">
                  <div className="panel-title-icon"><Users size={17} /></div>
                  <div><span className="section-kicker">W DRUŻYNIE</span><h2>Uczestnicy <small>{room.players.length}</small></h2></div>
                </div>
                <form className="add-player-form" onSubmit={addPlayer}>
                  <label className="sr-only" htmlFor="player-name">Imię uczestnika</label>
                  <input id="player-name" value={name} onChange={(event) => setName(event.target.value.slice(0, 32))} placeholder="Wpisz imię…" maxLength={32} />
                  <button className="add-button" type="submit" disabled={!name.trim() || !connected} aria-label="Dodaj uczestnika"><Plus size={18} /></button>
                </form>
                {room.players.length ? (
                  <div className="players-list">
                    {[...room.players].sort((a, b) => b.score - a.score).map((player, index) => (
                      <div className="player-row" key={player.id}>
                        <div className={'player-avatar avatar-' + (index % 5)}>{player.name.slice(0, 1).toLocaleUpperCase('pl-PL')}</div>
                        <div className="player-info"><strong>{player.name}</strong><small>{index === 0 && player.score > 0 ? 'Lider wieczoru' : 'Uczestnik'}</small></div>
                        <div className="player-score">{player.score}<small>/5</small></div>
                        <button className="remove-player" type="button" aria-label={'Usuń ' + player.name} onClick={() => onEmit('player:remove', { id: player.id })}><X size={14} /></button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-players"><span className="empty-players-icon">✧</span><strong>Jeszcze bez ekipy</strong><small>Dodaj pierwszą osobę, żeby ruszyć z grą.</small></div>
                )}
              </section>

              {room.canUndo && !active && <button className="undo-button undo-button-card" type="button" onClick={() => onEmit('answer:undo')}><RotateCcw size={16} /> Cofnij ostatnią odpowiedź</button>}

              <div className="host-tip"><CircleHelp size={15} /><span>Po odsłonięciu odpowiedzi zalicz ją graczowi, który odpowiedział poprawnie.</span></div>
            </aside>
          </div>

          <footer className="game-footer">
            <span><Sparkles size={13} /> NIECH WYGRA NAJLEPSZY</span>
            <div className="game-footer-actions">
              <ConnectionPill connected={connected} compact />
              <button className="secondary-button open-screen" type="button" onClick={openBoard}>Otwórz ekran <ExternalLink size={14} /></button>
              <button className="end-game-link" type="button" onClick={() => setShowEnd(true)}><X size={14} /> Zakończ grę</button>
              <a href={BASE + 'attribution.csv'} target="_blank" rel="noreferrer">Autorzy i licencje <ExternalLink size={11} /></a>
            </div>
          </footer>
        </main>
      </div>
      {showEnd && <ConfirmDialog title="Zakończyć tę grę?" description="Plansza i wyniki zostaną wyzerowane dla wszystkich ekranów." confirmLabel="Zakończ grę" onCancel={() => setShowEnd(false)} onConfirm={() => onLeave(true)} />}
    </div>
  );
}

function ScreenView({ room, roomError }) {
  const allQuestionsUsed = room.categories[0]?.tiles.every((tile) => tile.used);
  return (
    <div className="app-backdrop display-backdrop">
      <div className="glow glow-one" /><div className="glow glow-two" />
      <div className="display-wrap">
        {roomError && <div className="display-alert"><Radio size={17} /> {roomError}</div>}
        <main className={'display-main' + (room.activeQuestion ? ' is-question-active' : '')}>
          <div className="display-title-row">
            <div className="display-category-title">
              <div className="section-kicker">KATEGORIA GRY <span className="live-dot" /></div>
              <h1 style={{ '--category-color': room.categories[0]?.color || '#e5b85c' }}><CategoryIcon categoryId={room.categories[0]?.id} size={36} /> {room.categories[0]?.name}</h1>
            </div>
            <div className="display-question-total"><span>PYTANIA ROZWIĄZANE</span><strong>{room.categories[0]?.tiles.filter((tile) => tile.used).length || 0}<small> / 5</small></strong></div>
          </div>
          {room.activeQuestion && <QuestionStage room={room} role="display" />}
          {room.lastResult && !room.activeQuestion && !allQuestionsUsed && <ResultBanner result={room.lastResult} />}
          {!room.activeQuestion && allQuestionsUsed && <WinnerBanner players={room.players} />}
          <section className="display-scoreboard">
            <div className="display-scoreboard-heading"><span className="section-kicker">POPRAWNE ODPOWIEDZI</span><small>Kto zdobędzie ich najwięcej?</small></div>
            <Leaderboard players={room.players} compact={false} />
          </section>
          {!room.activeQuestion && !allQuestionsUsed && (
            <section className="display-board-section">
              <div className="display-board-caption"><span>PIĘĆ PYTAŃ Z KATEGORII</span><span className="score-hint">WYBIERZ PYTANIE Z PROWADZĄCYM <Sparkles size={13} /></span></div>
              <Board room={room} interactive={false} />
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

function WaitingScreen() {
  return (
    <div className="app-backdrop display-backdrop category-lobby-backdrop">
      <main className="category-lobby-grid" aria-label="Kategorie quizu — powiedz prowadzącemu, którą wybierasz">
        {catalog.map((category) => (
          <div className="category-lobby-tile" key={category.id} style={{ '--category-color': category.color }}>
            <CategoryIcon categoryId={category.id} className="category-lobby-icon" strokeWidth={1.7} />
            <span>{category.name}</span>
          </div>
        ))}
      </main>
    </div>
  );
}

function WinnerBanner({ players }) {
  if (!players.length) return null;
  const topScore = Math.max(...players.map((player) => player.score));
  const winners = players.filter((player) => player.score === topScore);
  const message = topScore === 0
    ? 'Tym razem bez poprawnych odpowiedzi.'
    : winners.length === 1
      ? `${winners[0].name} wygrywa z wynikiem ${topScore}/5!`
      : `Remis: ${winners.map((player) => player.name).join(' i ')} (${topScore}/5).`;
  return (
    <div className="winner-banner">
      <span className="winner-banner-icon"><Trophy size={22} /></span>
      <div><span className="section-kicker">KONIEC PIĘCIU PYTAŃ</span><strong>{message}</strong></div>
    </div>
  );
}

function Board({ room, interactive, onSelect }) {
  return (
    <div className="board-grid" style={{ '--category-count': room.categories.length }}>
      {room.categories.map((category) => (
        <article className="category-column" key={category.id} style={{ '--category-color': category.color }}>
          <div className="category-column-head">
            <span className="category-column-icon"><CategoryIcon categoryId={category.id} size={22} strokeWidth={1.7} /></span>
            <span className="category-column-name">{category.name}</span>
            <span className="category-column-count">{category.tiles.filter((tile) => tile.used).length}/5</span>
          </div>
          <div className="tile-stack">
            {category.tiles.map((tile) => {
              const active = room.activeQuestion?.tileId === tile.id;
              return (
                <button
                  type="button"
                  className={'question-tile' + (tile.used ? ' is-used' : '') + (active ? ' is-active' : '')}
                  key={tile.id}
                  disabled={!interactive || tile.used}
                  onClick={() => onSelect?.(tile.id)}
                  aria-label={category.name + ', pytanie ' + tile.order + ' z 5' + (tile.used ? ', użyte' : '')}
                >
                  {tile.used ? <span className="tile-used-check"><Check size={15} /></span> : <><span className="tile-number">{String(tile.order).padStart(2, '0')}</span><span className="tile-caption">PYTANIE</span></>}
                </button>
              );
            })}
          </div>
        </article>
      ))}
    </div>
  );
}

function CategoryIcon({ categoryId, ...props }) {
  const Icon = CATEGORY_ICONS[categoryId] || Sparkles;
  return <Icon aria-hidden="true" {...props} />;
}

function QuestionStage({ room, role, onEmit }) {
  const question = room.activeQuestion;
  const timer = room.timer;
  const players = room.players;
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const handle = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(handle);
  }, []);

  const remaining = timer.status === 'running'
    ? Math.max(0, (timer.endsAt || now) - now)
    : Math.max(0, timer.remainingMs || 0);
  const total = Math.max(1, (timer.durationSeconds || 30) * 1000);
  const progress = Math.max(0, Math.min(1, remaining / total));
  const seconds = Math.ceil(remaining / 1000);
  const urgent = seconds <= 10 && timer.status === 'running';
  const imagePath = BASE + question.image.split('/').map(encodeURIComponent).join('/');

  return (
    <section className={'question-stage question-stage-' + role + (urgent ? ' is-urgent' : '')}>
      <div className="question-stage-head">
        <div className="question-category-chip" style={{ '--category-color': room.categories.find((category) => category.id === question.categoryId)?.color || '#e5b85c' }}>
          <CategoryIcon categoryId={question.categoryId} size={15} strokeWidth={1.8} />{question.categoryName}
        </div>
        <div className="question-stage-meta"><span>PYTANIE {String(question.order).padStart(2, '0')} / 05</span><span className="meta-divider">·</span><span>{question.answerRevealed ? 'ODPOWIEDŹ ODSŁONIĘTA' : 'CO TO ZA OBRAZ?'}</span></div>
      </div>
      <div className="question-stage-content">
        <div className="question-image-wrap">
          <img src={imagePath} alt={question.answerRevealed ? question.answer : 'Obraz do odgadnięcia'} />
          <div className="image-corner image-corner-a" /><div className="image-corner image-corner-b" />
          <div className="image-count-badge"><Sparkles size={12} /> PYTANIE {String(question.order).padStart(2, '0')} Z 05</div>
        </div>
        <div className="question-side">
          {role === 'display' && <>
            <div className={'timer-ring' + (urgent ? ' ring-urgent' : '')} style={{ '--timer-progress': progress }}>
              <div className="timer-ring-inner"><span className="timer-number">{String(seconds).padStart(2, '0')}</span><span className="timer-unit">SEKUND</span></div>
            </div>
            <div className="timer-state">{timer.status === 'paused' ? <><Pause size={13} /> WSTRZYMANO</> : timer.status === 'elapsed' ? <><Hourglass size={13} /> CZAS MINĄŁ</> : timer.status === 'running' ? <><span className="timer-pulse" /> CZAS PŁYNIE</> : <><Clock3 size={13} /> GOTOWY</>}</div>
          </>}
          {question.answerRevealed ? (
            <div className="answer-reveal"><span>ODPOWIEDŹ</span><strong>{question.answer}</strong></div>
          ) : (
            <div className="question-prompt"><span>PYTANIE</span><strong>Co przedstawia ten obraz?</strong></div>
          )}
          {question.answerRevealed && role === 'host' && <AttributionLine credit={question.credit} />}
          {role === 'host' && (
            <div className="host-question-actions">
              {!question.answerRevealed ? (
                <button className="reveal-button" type="button" onClick={() => onEmit('answer:reveal')}><CircleHelp size={15} /> Pokaż odpowiedź</button>
              ) : (
                <div className="winner-picker">
                  <div className="winner-picker-title"><Crown size={15} /> KTO ODPOWIEDZIAŁ?</div>
                  {players.length ? players.map((player) => <button className="winner-button" type="button" key={player.id} onClick={() => onEmit('round:award', { playerId: player.id })}><span>{player.name}</span><span><Check size={14} /> Zaliczyć</span></button>) : <div className="winner-empty">Dodaj uczestnika, aby zaliczyć odpowiedź.</div>}
                  <button className="skip-button no-answer-button" type="button" onClick={() => onEmit('round:skip')}><Minus size={17} /> Nikt nie odpowiedział poprawnie</button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="question-stage-foot"><span><span className="live-dot" /> RUNDA W TOKU</span><span>Pytanie <strong>{question.order} z 5</strong></span></div>
    </section>
  );
}

function ResultBanner({ result, showCredit = false }) {
  return (
    <div className={'result-banner' + (!result.playerId ? ' result-no-winner' : '')}>
      <span className="result-cup">{result.playerId ? <Trophy size={20} /> : <Sparkles size={19} />}</span>
      <div><span className="section-kicker">{result.playerId ? 'POPRAWNA ODPOWIEDŹ' : 'NASTĘPNE PYTANIE CZEKA'}</span><strong>{result.playerId ? result.playerName + ' zdobywa poprawną odpowiedź!' : 'Nikt nie odpowiedział poprawnie.'}</strong></div>
      <div className="result-answer"><span>ODPOWIEDŹ</span><strong>{result.answer}</strong>{showCredit && <AttributionLine credit={result.credit} />}</div>
    </div>
  );
}

function AttributionLine({ credit }) {
  if (!credit || (!credit.artist && !credit.license)) return null;
  const source = credit.commonsFile || credit.sourcePage;
  const line = <><span>Autor: {credit.artist || 'niepodany'}</span><span className="credit-separator">·</span><span>{credit.license || 'licencja w źródle'}</span><ExternalLink size={10} /></>;
  return source
    ? <a className="question-credit" href={source} target="_blank" rel="noreferrer" aria-label={'Autor: ' + (credit.artist || 'niepodany') + ', licencja: ' + (credit.license || 'sprawdź źródło')}>{line}</a>
    : <span className="question-credit">{line}</span>;
}

function Leaderboard({ players, compact }) {
  if (!players.length) {
    return <div className={'leaderboard empty-leaderboard' + (compact ? ' leaderboard-compact' : '')}><Users size={16} /><span>Czekamy na uczestników</span></div>;
  }
  return (
    <div className={'leaderboard' + (compact ? ' leaderboard-compact' : '')}>
      {[...players].sort((a, b) => b.score - a.score).slice(0, compact ? 3 : players.length).map((player, index) => (
        <div className="leader-item" key={player.id}>
          <span className={'leader-rank rank-' + index}>{index === 0 ? <Crown size={14} /> : String(index + 1).padStart(2, '0')}</span>
          <span className="leader-name">{player.name}</span>
          <strong>{player.score}<small>/5</small></strong>
        </div>
      ))}
      {compact && players.length > 3 && <span className="more-players">+{players.length - 3} graczy</span>}
    </div>
  );
}

function ConnectionPill({ connected, compact = false }) {
  return <span className={'connection-pill' + (connected ? ' is-connected' : ' is-disconnected') + (compact ? ' is-compact' : '')}><span className="connection-dot" />{compact ? (connected ? 'LIVE' : 'OFF') : (connected ? 'POŁĄCZONO' : 'ŁĄCZENIE…')}</span>;
}

function InlineAlert({ message, onClose }) {
  return <div className="inline-alert"><CircleHelp size={15} /><span>{message}</span><button type="button" onClick={onClose} aria-label="Zamknij komunikat"><X size={14} /></button></div>;
}

function Toast({ message, onClose }) {
  return <div className="toast"><CircleHelp size={16} /><span>{message}</span><button type="button" onClick={onClose} aria-label="Zamknij komunikat"><X size={14} /></button></div>;
}

function ConfirmDialog({ title, description, confirmLabel, onCancel, onConfirm }) {
  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}>
      <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <div className="dialog-icon"><X size={20} /></div>
        <h2 id="dialog-title">{title}</h2><p>{description}</p>
        <div className="dialog-actions"><button className="secondary-button" type="button" onClick={onCancel}>Zostań w grze</button><button className="danger-button" type="button" onClick={onConfirm}>{confirmLabel}</button></div>
      </section>
    </div>
  );
}

export default App;
