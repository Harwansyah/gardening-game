// KEBUN CERIA — the garden itself: plots, crops, water, weeds, pests, the
// season calendar and the day clock. Everything the player does goes through
// here; rendering only reads this state, it never changes it.
import { CROPS, DAYS_PER_SEASON, DAY_SECONDS, GARDEN, SEASONS } from './config.js';
import { makeRandom, randomPick } from './random.js';

const PLOT_COUNT = GARDEN.cols * GARDEN.rows;
const YEAR_DAYS = DAYS_PER_SEASON * SEASONS.length;

function emptyPlot() {
  return { crop: -1, growth: 0, watered: false, weed: false, pest: false };
}

/** Which of the four growth stages a plot shows (0 sown … 3 ripe). */
export function plotStage(plot) {
  if (plot.crop < 0) return -1;
  const crop = CROPS[plot.crop];
  const stage = Math.floor((plot.growth / crop.growDays) * 4);
  return Math.min(3, Math.max(0, stage));
}

export function isRipe(plot) {
  return plot.crop >= 0 && plot.growth >= CROPS[plot.crop].growDays;
}

/** The plot under a canvas point, or null when the point is not on a bed. */
export function plotAt(x, y) {
  const col = Math.floor((x - GARDEN.x) / (GARDEN.plot + GARDEN.gap));
  const row = Math.floor((y - GARDEN.y) / (GARDEN.plot + GARDEN.gap));
  if (col < 0 || col >= GARDEN.cols || row < 0 || row >= GARDEN.rows) return -1;
  const px = GARDEN.x + col * (GARDEN.plot + GARDEN.gap);
  const py = GARDEN.y + row * (GARDEN.plot + GARDEN.gap);
  if (x < px || x > px + GARDEN.plot || y < py || y > py + GARDEN.plot) return -1;
  return row * GARDEN.cols + col;
}

/** Centre of a plot in canvas pixels (for particles and tooltips). */
export function plotCentre(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.plot + GARDEN.gap) + GARDEN.plot / 2,
    y: GARDEN.y + row * (GARDEN.plot + GARDEN.gap) + GARDEN.plot / 2,
  };
}

export function createWorld(seed, audio) {
  const world = {
    seed,
    rng: makeRandom(seed),
    audio,
    screen: 'title',
    season: 0,
    dayInSeason: 1,
    dayTotal: 1,
    dayTime: 0,
    weather: 'sunny',
    forecast: [],
    coins: 20,
    score: 0,
    totalEarned: 0,
    totalHarvests: 0,
    weedsCleared: 0,
    pestsCleared: 0,
    seeds: [4, 2, 0, 0],
    basket: [0, 0, 0, 0],
    plots: [],
    tool: 'seed0',
    message: '',
    messageTime: 0,
    particles: [],
    best: 0,
    muted: false,
  };
  try {
    world.best = Number(window.localStorage.getItem('kebun-ceria-best') || 0) || 0;
  } catch {
    world.best = 0;
  }
  resetGarden(world, true);
  return world;
}

/** Fill the garden: a lived-in demo garden behind the title, or empty beds. */
function resetGarden(world, demo) {
  world.plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) world.plots.push(emptyPlot());
  if (!demo) return;
  // A demo garden at mixed stages, so the title already shows the game.
  const demoPlan = [
    [0, 2.0], [0, 1.0], [1, 3.0], [1, 2.0], [2, 3.0], [3, 1.5],
    [0, 3.0], [1, 0.5], [2, 1.5], [3, 4.0], [0, 0.5], [1, 1.5],
  ];
  demoPlan.forEach(([crop, growth], i) => {
    const plot = world.plots[i];
    plot.crop = crop;
    plot.growth = growth;
    plot.watered = i % 3 === 0;
  });
  world.plots[7].weed = true;
  world.plots[13].pest = true;
}

/** Start a fresh year from the title screen. */
export function startGame(world) {
  world.rng = makeRandom(world.seed + world.dayTotal);
  world.screen = 'play';
  world.season = 0;
  world.dayInSeason = 1;
  world.dayTotal = 1;
  world.dayTime = 0;
  world.coins = 20;
  world.score = 0;
  world.totalEarned = 0;
  world.totalHarvests = 0;
  world.weedsCleared = 0;
  world.pestsCleared = 0;
  world.seeds = [4, 2, 0, 0];
  world.basket = [0, 0, 0, 0];
  world.tool = 'seed0';
  world.particles = [];
  world.forecast = rollForecast(world);
  world.weather = world.forecast[0];
  resetGarden(world, false);
  if (world.weather === 'rainy') waterAll(world);
  say(world, 'Selamat berkebun! Tanam benih, siram, lalu panen.');
}

function rollForecast(world) {
  const days = [];
  for (let i = 0; i < DAYS_PER_SEASON; i += 1) {
    days.push(world.rng() < 0.25 ? 'rainy' : 'sunny');
  }
  return days;
}

function waterAll(world) {
  for (const plot of world.plots) plot.watered = true;
}

export function say(world, text) {
  world.message = text;
  world.messageTime = 4;
}

function burst(world, x, y, color, count, kind) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x,
      y,
      vx: (world.rng() - 0.5) * 120,
      vy: -40 - world.rng() * 90,
      life: 0.7 + world.rng() * 0.4,
      age: 0,
      color,
      size: 3 + world.rng() * 4,
      kind: kind || 'dot',
    });
  }
}

/** Buy one seed packet of a crop with coins. */
export function buySeed(world, cropIndex) {
  const crop = CROPS[cropIndex];
  if (world.coins < crop.seedCost) {
    world.audio.error();
    say(world, `Koin kurang! Benih ${crop.name} butuh ${crop.seedCost} koin.`);
    return false;
  }
  world.coins -= crop.seedCost;
  world.seeds[cropIndex] += 1;
  world.audio.coin();
  say(world, `Beli 1 benih ${crop.name} (${crop.seedCost} koin).`);
  return true;
}

/** Use the held tool on a plot. Returns true when something happened. */
export function useToolOnPlot(world, index) {
  const plot = world.plots[index];
  const centre = plotCentre(index);
  if (world.tool === 'hoe') {
    if (plot.weed) {
      plot.weed = false;
      world.weedsCleared += 1;
      world.audio.weed();
      burst(world, centre.x, centre.y, '#5da244', 10, 'leaf');
      say(world, 'Gulma dicabut. Bedengan bersih lagi!');
      return true;
    }
    if (plot.pest) {
      plot.pest = false;
      world.pestsCleared += 1;
      world.audio.weed();
      burst(world, centre.x, centre.y, '#8a5a2b', 10, 'leaf');
      say(world, 'Hama diusir! Tanaman aman.');
      return true;
    }
    if (plot.crop >= 0) {
      // Hoeing a planted bed clears it.
      plot.crop = -1;
      plot.growth = 0;
      plot.watered = false;
      world.audio.weed();
      say(world, 'Bedengan dikosongkan.');
      return true;
    }
    world.audio.error();
    say(world, 'Tidak ada yang perlu dicangkul di sini.');
    return false;
  }
  if (world.tool === 'water') {
    if (plot.crop < 0) {
      world.audio.error();
      say(world, 'Tidak ada tanaman untuk disiram. Tanam benih dulu!');
      return false;
    }
    if (plot.watered) {
      world.audio.error();
      say(world, 'Bedengan ini sudah disiram hari ini.');
      return false;
    }
    plot.watered = true;
    world.audio.water();
    burst(world, centre.x, centre.y - 10, '#4aa3df', 14, 'drop');
    return true;
  }
  // Seed tools.
  const cropIndex = Number(world.tool.slice(4));
  const crop = CROPS[cropIndex];
  if (plot.crop >= 0) {
    world.audio.error();
    say(world, 'Bedengan ini sudah ditanami. Panen dulu bila sudah siap.');
    return false;
  }
  if (plot.weed) {
    world.audio.error();
    say(world, 'Ada gulma! Bersihkan dulu dengan cangkul (6).');
    return false;
  }
  if (world.seeds[cropIndex] <= 0) {
    world.audio.error();
    say(world, `Benih ${crop.name} habis — klik paket benih di kanan untuk membeli.`);
    return false;
  }
  world.seeds[cropIndex] -= 1;
  plot.crop = cropIndex;
  plot.growth = 0;
  plot.watered = false;
  world.audio.plant();
  burst(world, centre.x, centre.y, '#7ec850', 8, 'leaf');
  say(world, `${crop.name} ditanam. Siram agar cepat tumbuh!`);
  return true;
}

/** Harvest a ripe plot (any tool harvests: ripe crops come first). */
export function harvestPlot(world, index) {
  const plot = world.plots[index];
  if (!isRipe(plot)) return false;
  const crop = CROPS[plot.crop];
  const centre = plotCentre(index);
  world.basket[plot.crop] += 1;
  world.totalHarvests += 1;
  world.coins += crop.sellPrice;
  world.totalEarned += crop.sellPrice;
  world.score = world.totalEarned * 10 + world.totalHarvests * 25;
  world.audio.harvest();
  setTimeout(() => world.audio.coin(), 150);
  burst(world, centre.x, centre.y, '#ffd54a', 16, 'star');
  burst(world, centre.x, centre.y, crop.ripe, 8, 'dot');
  plot.crop = -1;
  plot.growth = 0;
  plot.watered = false;
  say(world, `Panen ${crop.name}! +${crop.sellPrice} koin.`);
  return true;
}

/** One full day passes: crops grow, weeds and pests appear, calendar moves. */
export function endDay(world) {
  let grown = 0;
  let ripened = 0;
  for (const plot of world.plots) {
    if (plot.crop < 0) continue;
    const crop = CROPS[plot.crop];
    const inSeason = crop.seasons.includes(world.season);
    let gain = plot.watered ? 1 : 0.35;
    if (!inSeason) gain *= 0.5;
    if (plot.weed) gain *= 0.5;
    if (plot.pest) gain -= 0.5;
    const before = plot.growth;
    plot.growth = Math.max(0, Math.min(crop.growDays, plot.growth + gain));
    if (plot.growth > before) grown += 1;
    if (before < crop.growDays && plot.growth >= crop.growDays) ripened += 1;
    plot.watered = false;
  }
  // New weeds and pests overnight.
  for (const plot of world.plots) {
    if (!plot.weed && world.rng() < 0.12) plot.weed = true;
    if (plot.crop >= 0 && !plot.pest && world.rng() < 0.08) plot.pest = true;
  }
  world.dayTotal += 1;
  world.dayInSeason += 1;
  if (world.dayInSeason > DAYS_PER_SEASON) {
    world.dayInSeason = 1;
    world.season += 1;
    if (world.season >= SEASONS.length) {
      // The year is over: stay on the last season for the backdrop and show
      // the summary, instead of pointing past the season list.
      world.season = SEASONS.length - 1;
      world.dayInSeason = DAYS_PER_SEASON;
      world.dayTotal = DAYS_PER_SEASON * SEASONS.length;
      finishYear(world);
      return;
    }
    world.forecast = rollForecast(world);
    world.audio.season();
    say(world, `${SEASONS[world.season].full} tiba! Tanaman baru cocok ditanam.`);
  } else {
    world.audio.dayEnd();
    const bits = [];
    if (grown > 0) bits.push(`${grown} tanaman tumbuh`);
    if (ripened > 0) bits.push(`${ripened} siap panen`);
    say(world, bits.length > 0 ? `Hari baru. ${bits.join(', ')}.` : 'Hari baru. Siram tanamanmu!');
  }
  world.weather = world.forecast[world.dayInSeason - 1];
  if (world.weather === 'rainy') {
    waterAll(world);
    say(world, 'Hujan turun! Semua bedengan tersiram gratis.');
  }
  world.dayTime = 0;
}

function finishYear(world) {
  world.screen = 'summary';
  const finalScore = world.score + world.dayTotal * 2;
  world.score = finalScore;
  if (finalScore > world.best) {
    world.best = finalScore;
    try {
      window.localStorage.setItem('kebun-ceria-best', String(finalScore));
    } catch {
      // Storage unavailable: the best score just is not kept.
    }
  }
  world.audio.season();
}

/** Advance the world one frame from player input. */
export function updateWorld(world, input, dt) {
  if (world.messageTime > 0) world.messageTime -= dt;
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    if (p.age >= p.life) world.particles.splice(i, 1);
  }

  if (world.screen === 'title') {
    if (input.wasPressed('Enter') || input.wasPressed('Space')) startGame(world);
    const click = input.takeClick();
    if (click && click.y > 440 && click.y < 492 && click.x > 490 && click.x < 790) startGame(world);
    return;
  }
  if (world.screen === 'summary') {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasPressed('Space')) {
      world.screen = 'title';
      resetGarden(world, true);
    }
    return;
  }
  if (world.screen === 'pause') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape') || input.wasPressed('Space')) {
      world.screen = 'play';
    }
    if (input.wasPressed('KeyR')) startGame(world);
    return;
  }

  // Play screen.
  if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
    world.screen = 'pause';
    return;
  }
  if (input.wasPressed('KeyM')) {
    world.muted = world.audio.toggleMute();
    say(world, world.muted ? 'Suara dimatikan (M untuk menyalakan).' : 'Suara dinyalakan.');
  }
  if (input.wasPressed('KeyR')) {
    startGame(world);
    return;
  }
  if (input.wasPressed('KeyN')) {
    endDay(world);
    return;
  }
  const toolKeys = { Digit1: 'seed0', Digit2: 'seed1', Digit3: 'seed2', Digit4: 'seed3', Digit5: 'water', Digit6: 'hoe' };
  for (const [code, tool] of Object.entries(toolKeys)) {
    if (input.wasPressed(code)) {
      world.tool = tool;
      world.audio.click();
    }
  }
  if (input.wasPressed('KeyW')) {
    world.tool = 'water';
    world.audio.click();
  }
  if (input.wasPressed('KeyX')) {
    world.tool = 'hoe';
    world.audio.click();
  }

  // The day clock runs; at its end the day turns over by itself.
  world.dayTime += dt;
  if (world.dayTime >= DAY_SECONDS) endDay(world);

  const click = input.takeClick();
  if (!click) return;
  world.audio.unlock();
  const handled = handleClick(world, click.x, click.y);
  if (!handled) {
    // Clicking a plot with the current tool.
    const index = plotAt(click.x, click.y);
    if (index >= 0) {
      const plot = world.plots[index];
      if (isRipe(plot)) harvestPlot(world, index);
      else useToolOnPlot(world, index);
    }
  }
}

/**
 * Clicks on the sidebar and top bar. Returns true when the click landed on a
 * control (tool buttons, seed shop, next-day button), false when it missed
 * and should fall through to the garden beds.
 */
function handleClick(world, x, y) {
  // Top bar: pause button.
  if (x > 1140 && x < 1252 && y > 12 && y < 52) {
    world.screen = 'pause';
    return true;
  }
  // Top bar: mute button.
  if (x > 1090 && x < 1130 && y > 12 && y < 52) {
    world.muted = world.audio.toggleMute();
    return true;
  }
  // "Hari Berikutnya" button under the calendar.
  if (x > 830 && x < 1252 && y > 658 && y < 704) {
    endDay(world);
    return true;
  }
  // Tool buttons: the row of six tools in the right sidebar.
  if (x > 830 && x < 1252 && y > 305 && y < 365) {
    const slot = Math.floor((x - 830) / 69);
    const within = (x - 830) % 69;
    const tools = ['seed0', 'seed1', 'seed2', 'seed3', 'water', 'hoe'];
    if (slot >= 0 && slot < tools.length && within < 64) {
      world.tool = tools[slot];
      world.audio.click();
      return true;
    }
  }
  // Seed shop: clicking a seed packet buys one more of that seed.
  if (x > 830 && x < 1252 && y > 418 && y < 492) {
    const slot = Math.floor((x - 830) / 108);
    const within = (x - 830) % 108;
    if (slot >= 0 && slot < 4 && within < 100) {
      buySeed(world, slot);
      return true;
    }
  }
  return false;
}
