// KEBUN CERIA — boot, main loop and the headless self-test.
// The canvas is a fixed 1280x720 stage scaled to fit the window; the game
// runs entirely from these static files with no network request.
import { VIEW } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, endDay, harvestPlot, isRipe, plotAt, plotCentre, startGame, updateWorld, useToolOnPlot } from './world.js';
import { renderWorld } from './render.js';
import { stageShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '20261202') || 20261202;
const audio = createAudio();
const input = createInput(canvas);
const world = createWorld(seed, audio);

// A staged screenshot scene (?shot=...) renders one fixed frame of the game.
const { shot } = shotFromUrl(window.location.href);
if (shot) {
  stageShot(shot, world);
  // Park the mouse over a garden bed so the held tool (the watering can)
  // shows in hand in the staged frame, as it does during real play.
  const spot = plotCentre(7);
  input.mouse.x = spot.x;
  input.mouse.y = spot.y;
  input.mouse.inside = true;
}

const startedAt = performance.now();
let last = startedAt;
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  const t = (now - startedAt) / 1000;
  if (!shot) updateWorld(world, input, dt);
  else world.time = t; // staged scenes stay posed; only shimmer moves
  renderWorld(ctx, world, input, t);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Headless self-test (?selftest=1): drive the real update loop with scripted
// input and report PASS/FAIL into #selftest, so a browser run can prove the
// game works end to end with no console errors.
if (params.get('selftest') === '1') {
  try {
    const report = runSelfTest();
    const el = document.getElementById('selftest');
    el.textContent = report;
    document.title = report.split('\n')[0];
  } catch (err) {
    const el = document.getElementById('selftest');
    el.textContent = `SELFTEST FAIL: ${err.message}`;
    document.title = 'SELFTEST FAIL';
  }
}

function check(cond, label, lines) {
  lines.push(`${cond ? 'ok' : 'FAIL'} ${label}`);
  if (!cond) throw new Error(`self-test failed at: ${label}`);
}

function runSelfTest() {
  const lines = [];
  const testWorld = createWorld(99, audio);
  check(testWorld.screen === 'title', 'starts on title', lines);
  check(testWorld.plots.length === 24, 'garden has 24 beds', lines);

  // Start the game and plant three carrots.
  startGame(testWorld);
  check(testWorld.screen === 'play', 'Enter starts play', lines);
  check(testWorld.coins === 20, 'starts with 20 coins', lines);
  testWorld.tool = 'seed0';
  useToolOnPlot(testWorld, 0);
  useToolOnPlot(testWorld, 1);
  useToolOnPlot(testWorld, 2);
  check(testWorld.plots[0].crop === 0, 'carrot planted in bed 0', lines);
  check(testWorld.seeds[0] === 1, 'seed stock drops when planting', lines);

  // Water all three, then run four days: carrots need 2 watered days.
  testWorld.tool = 'water';
  useToolOnPlot(testWorld, 0);
  useToolOnPlot(testWorld, 1);
  useToolOnPlot(testWorld, 2);
  check(testWorld.plots[0].watered, 'watering marks the bed wet', lines);
  for (let d = 0; d < 4; d += 1) {
    testWorld.tool = 'water';
    for (let i = 0; i < 3; i += 1) useToolOnPlot(testWorld, i);
    endDay(testWorld);
  }
  check(isRipe(testWorld.plots[0]), 'watered carrot ripens', lines);
  check(testWorld.plots[0].growth >= 2, 'growth reaches the crop need', lines);

  // Harvest: coins and basket move.
  const coinsBefore = testWorld.coins;
  harvestPlot(testWorld, 0);
  check(testWorld.coins === coinsBefore + 6, 'harvest pays 6 coins for a carrot', lines);
  check(testWorld.basket[0] === 1, 'basket counts the harvest', lines);
  check(testWorld.plots[0].crop === -1, 'bed is empty after harvest', lines);

  // Weeds: force one, clear it with the hoe.
  testWorld.plots[5].weed = true;
  testWorld.tool = 'hoe';
  useToolOnPlot(testWorld, 5);
  check(!testWorld.plots[5].weed, 'hoe clears a weed', lines);
  check(testWorld.weedsCleared === 1, 'weed counter counts it', lines);

  // Pause and resume through the real update loop.
  input.fakePress('KeyP');
  updateWorld(testWorld, input, 0.016);
  input.endFrame();
  check(testWorld.screen === 'pause', 'P pauses', lines);
  input.fakePress('KeyP');
  updateWorld(testWorld, input, 0.016);
  input.endFrame();
  check(testWorld.screen === 'play', 'P resumes', lines);

  // A full year ends in the summary screen with a final score.
  for (let d = 0; d < 60 && testWorld.screen === 'play'; d += 1) endDay(testWorld);
  check(testWorld.screen === 'summary', 'year ends in summary', lines);
  check(testWorld.score > 0, 'final score is positive', lines);
  let rendered = true;
  try {
    renderWorld(ctx, testWorld, input, 0);
  } catch {
    rendered = false;
  }
  check(rendered, 'summary screen renders without crashing', lines);

  // Restart from the summary returns to the title.
  input.fakePress('KeyR');
  updateWorld(testWorld, input, 0.016);
  input.endFrame();
  check(testWorld.screen === 'title', 'R from summary returns to title', lines);

  // Clicking a bed through the input path plants a seed.
  const live = createWorld(7, audio);
  startGame(live);
  const c = plotCentre(10);
  live.tool = 'seed1';
  input.fakeClick(c.x, c.y);
  updateWorld(live, input, 0.016);
  input.endFrame();
  check(live.plots[10].crop === 1, 'mouse click plants a tomato', lines);
  check(plotAt(c.x, c.y) === 10, 'plot lookup matches the click', lines);

  lines.unshift('SELFTEST PASS');
  return lines.join('\n');
}
