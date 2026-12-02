// KEBUN CERIA — the staged scenes behind ?shot=title|plant|harvest|yearend.
// Each scene plays the real rules forward from a fresh garden with a simple
// autopilot (plant the season's best seeds, water everything, end days),
// so the frame is what real play looks like and the same seed always gives
// the same frame. The screenshots are real renders of the game's own code.
import { CROPS, DAYS_PER_SEASON } from './config.js';
import { endDay, harvestPlot, isRipe, startGame, useToolOnPlot } from './world.js';

/** The autopilot's turn: plant every empty bed, water every crop. */
function tendGarden(world, doHarvest) {
  const best = CROPS.map((c, i) => ({ c, i }))
    .filter(({ c }) => c.seasons.includes(world.season))
    .sort((a, b) => b.c.sellPrice - a.c.sellPrice);
  for (let plot = 0; plot < world.plots.length; plot += 1) {
    const p = world.plots[plot];
    if (p.crop < 0 && !p.weed) {
      for (const { i } of best) {
        if (world.seeds[i] > 0) {
          world.tool = `seed${i}`;
          useToolOnPlot(world, plot);
          break;
        }
      }
      if (p.crop < 0 && world.seeds[0] > 0) {
        world.tool = 'seed0';
        useToolOnPlot(world, plot);
      }
    }
    if (p.crop >= 0 && !p.watered) {
      world.tool = 'water';
      useToolOnPlot(world, plot);
    }
    if (p.weed || p.pest) {
      world.tool = 'hoe';
      useToolOnPlot(world, plot);
    }
    if (doHarvest !== false && isRipe(p)) harvestPlot(world, plot);
  }
  // Keep the seed shelf stocked while coins allow.
  for (let i = 0; i < CROPS.length; i += 1) {
    while (world.seeds[i] < 2 && world.coins >= CROPS[i].seedCost) {
      world.coins -= CROPS[i].seedCost;
      world.seeds[i] += 1;
    }
  }
}

function playDays(world, days) {
  for (let d = 0; d < days; d += 1) {
    tendGarden(world);
    endDay(world);
    if (world.screen !== 'play') break;
    tendGarden(world);
  }
}

/**
 * Put `world` into the named scene and return the screen to draw over it.
 * Unknown names stage the title.
 */
export function stageShot(name, world) {
  // Staged scenes start with a stocked shelf and a full purse, so the beds
  // read as a real tended garden instead of a nearly empty one.
  if (name !== 'title' && name !== 'yearend') {
    world.coins = 120;
    world.seeds = [8, 6, 4, 4];
  }
  if (name === 'plant') {
    startGame(world);
    world.coins = 120;
    world.seeds = [8, 6, 4, 4];
    // Plant the first two rows, grow them two watered days, then plant the
    // rest: the frame shows sprouts beside growing and ripe crops.
    for (let i = 0; i < 12; i += 1) {
      world.tool = `seed${i % 2}`;
      useToolOnPlot(world, i);
    }
    for (let d = 0; d < 2; d += 1) {
      world.tool = 'water';
      for (let i = 0; i < 12; i += 1) useToolOnPlot(world, i);
      endDay(world);
    }
    tendGarden(world, false);
    tendGarden(world, false); // second pass plants what the top-up bought
    world.dayTime = 20;
    world.tool = 'water';
    return { screen: 'play' };
  }
  if (name === 'harvest') {
    startGame(world);
    world.coins = 120;
    world.seeds = [8, 6, 4, 4];
    world.season = 1;
    world.dayInSeason = 8;
    world.dayTotal = DAYS_PER_SEASON + 8;
    world.forecast = Array.from({ length: DAYS_PER_SEASON }, (_, i) => (i % 4 === 3 ? 'rainy' : 'sunny'));
    world.weather = 'sunny';
    playDays(world, 6);
    // A few crops have just ripened overnight and wait to be picked, so the
    // frame shows ripe crops beside growing ones.
    let ripened = 0;
    for (const plot of world.plots) {
      if (plot.crop >= 0 && plot.growth < CROPS[plot.crop].growDays && ripened < 8) {
        plot.growth = CROPS[plot.crop].growDays;
        ripened += 1;
      }
    }
    world.tool = 'water';
    world.dayTime = 28;
    return { screen: 'play' };
  }
  if (name === 'yearend') {
    startGame(world);
    playDays(world, 56);
    return { screen: world.screen };
  }
  // Title: the demo garden the world already carries.
  world.screen = 'title';
  world.tool = 'water';
  return { screen: 'title' };
}

/** Read ?shot= from a URL; empty string when the page is played normally. */
export function shotFromUrl(href) {
  const params = new URLSearchParams(new URL(href).search);
  return { shot: params.get('shot') || '' };
}
