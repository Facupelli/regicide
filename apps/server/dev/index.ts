import { randomUUID } from 'node:crypto';
import { getConnInfo } from '@hono/node-server/conninfo';
import { dealPosition, scenarios } from '../../../tools/game-cli/src/scenarios.ts';
import { app } from '../src/app.ts';
import { gameStore } from '../src/games/game-store.ts';
import { createSessionPlayer } from '../src/games/player-auth.ts';

// Only loaded by pnpm dev. The production build starts at src/index.ts.
const seats = new Map<string, { gameId: string; playerToken: string }>();
const names = ['Alba', 'Bruno', 'Clara', 'Dante'];

function openScenario(name: string) {
  const position = scenarios.get(name);
  if (!position) {
    return null;
  }
  const gameId = randomUUID();
  const credentials = position.hands.map((_, i) => createSessionPlayer(names[i]!));
  const players = credentials.map(({ player }) => player);
  const state = dealPosition(
    position,
    players.map((player) => player.id),
  );
  gameStore.set(gameId, {
    phase: 'playing',
    hostPlayerId: players[0]!.id,
    players,
    state,
    revision: 0,
    nextEventId: 1,
  });
  // A second client for the same seat can advance a decision while its prompt is open.
  if (name === 'stale-decision') {
    credentials.push(credentials[0]!);
  }
  return credentials.map(({ player, playerToken }) => {
    const ticket = randomUUID();
    seats.set(ticket, { gameId, playerToken });
    setTimeout(() => seats.delete(ticket), 10 * 60_000).unref();
    return { name: player.name, url: `http://localhost:3001/games/dev/seat#${ticket}` };
  });
}

app.use('/games/dev/*', async (c, next) => {
  const address = getConnInfo(c).remote.address;
  if (
    !address ||
    !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address) ||
    !['localhost:3000', 'localhost:3001'].includes(c.req.header('host') ?? '')
  ) {
    return c.notFound();
  }
  c.header('Cache-Control', 'no-store');
  return next();
});

app.post('/games/dev/scenarios/:name', (c) => {
  if (c.req.header('origin') || c.req.header('x-regicide-cli') !== 'scenario') {
    return c.notFound();
  }
  const links = openScenario(c.req.param('name'));
  return links ? c.json(links) : c.notFound();
});

app.post('/games/dev/seat', async (c) => {
  if (c.req.header('origin') !== 'http://localhost:3001') {
    return c.notFound();
  }
  const ticket = await c.req.text();
  const identity = seats.get(ticket);
  if (!identity) {
    return c.notFound();
  }
  seats.delete(ticket);
  return c.json(identity);
});

// Vite serves the existing session helper. Only a short-lived, single-use ticket
// travels in the fragment; the actual credential never appears in a URL.
app.get('/games/dev/seat', (c) =>
  c.html(`<!doctype html>
<title>Open Zonda scenario</title>
<body>Opening scenario...
<script type="module">
  import { readSavedSession, saveSession } from '/src/game-session/saved-session.ts';
  const ticket = location.hash.slice(1);
  history.replaceState(null, '', location.pathname);
  async function enter() {
    const response = await fetch(location.pathname, { method: 'POST', body: ticket });
    if (!response.ok) throw Error('Link expired or used. Run pnpm game scenario again.');
    const identity = await response.json();
    saveSession(identity);
    if (readSavedSession()?.playerToken !== identity.playerToken) throw Error('Enable session storage.');
    location.replace('/');
  }
  if (readSavedSession() && !confirm('Replace the saved game in this tab with the scenario?')) {
    location.replace('/');
  } else {
    enter().catch(error => { document.body.textContent = error.message; });
  }
</script>`),
);

await import('../src/index.ts');
