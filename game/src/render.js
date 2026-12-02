// KEBUN CERIA — everything the player sees, drawn on one canvas with plain
// vector shapes (no image files). The layout is fixed at 1280x720: a top bar,
// the garden beds on the left, and a sidebar on the right holding the season
// calendar, the tool in hand, the seed shop and the harvest basket.
import { CROPS, DAYS_PER_SEASON, DAY_SECONDS, GARDEN, SEASONS, STAGE_NAMES, TOOL_ORDER } from './config.js';
import { isRipe, plotAt, plotCentre, plotStage } from './world.js';

const SIDEBAR_X = 830;
const SIDEBAR_W = 422;
const TOOL_LABELS = { seed0: 'Wortel', seed1: 'Tomat', seed2: 'Stroberi', seed3: 'Labu', water: 'Siram', hoe: 'Cangkul' };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 700} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** A light pill behind a label line, sized to the text at its own font. */
function pill(ctx, str, x, y, size, weight) {
  ctx.font = `${weight || 700} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  const w = ctx.measureText(str).width + 18;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  roundRect(ctx, x - 4, y - 12, w, 20, 10);
  ctx.fill();
  text(ctx, str, x + 4, y - 2, size, '#2e4a22', 'left', weight);
}

/** A small leaf: an ellipse rotated around its base point. */
function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The plant of one crop at one growth stage, drawn centred at (x, y). */
export function drawCrop(ctx, cropIndex, stage, x, y, scale, glow) {
  const crop = CROPS[cropIndex];
  const s = scale || 1;
  if (glow) {
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.1 * Math.sin(Date.now() / 300);
    ctx.fillStyle = '#ffe082';
    ctx.beginPath();
    ctx.arc(x, y, 34 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (stage === 0) {
    // Just sown: a little soil mound with two first leaves.
    ctx.fillStyle = '#6d4c2f';
    ctx.beginPath();
    ctx.ellipse(x, y + 14 * s, 16 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, x - 2 * s, y + 8 * s, 12 * s, -0.5, crop.leaf);
    leaf(ctx, x + 2 * s, y + 8 * s, 12 * s, 0.5, crop.leaf);
    return;
  }
  if (stage === 1) {
    leaf(ctx, x, y + 6 * s, 20 * s, -0.6, crop.leaf);
    leaf(ctx, x, y + 6 * s, 20 * s, 0, crop.leaf);
    leaf(ctx, x, y + 6 * s, 20 * s, 0.6, crop.leaf);
    ctx.fillStyle = '#5d4037';
    ctx.beginPath();
    ctx.arc(x, y + 10 * s, 3 * s, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (cropIndex === 0) {
    // Carrot: feathery tops, orange shoulder poking out of the soil.
    for (let i = -2; i <= 2; i += 1) leaf(ctx, x, y + 4 * s, 26 * s, i * 0.35, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(x - 9 * s, y + 2 * s);
    ctx.lineTo(x + 9 * s, y + 2 * s);
    ctx.lineTo(x, y + 22 * s);
    ctx.closePath();
    ctx.fill();
    if (stage === 3) {
      ctx.fillStyle = crop.ripe;
      ctx.beginPath();
      ctx.arc(x - 12 * s, y - 6 * s, 4 * s, 0, Math.PI * 2);
      ctx.arc(x + 12 * s, y - 2 * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (cropIndex === 1) {
    // Tomato: bushy plant with round red fruit.
    leaf(ctx, x, y + 8 * s, 30 * s, -0.9, crop.leaf);
    leaf(ctx, x, y + 8 * s, 30 * s, -0.3, crop.leaf);
    leaf(ctx, x, y + 8 * s, 30 * s, 0.3, crop.leaf);
    leaf(ctx, x, y + 8 * s, 30 * s, 0.9, crop.leaf);
    const fruits = stage === 3 ? 4 : 2;
    for (let i = 0; i < fruits; i += 1) {
      const fx = x + (i % 2 === 0 ? -13 : 13) * s;
      const fy = y - 8 * s + Math.floor(i / 2) * 14 * s;
      ctx.fillStyle = stage === 3 ? crop.ripe : crop.fruit;
      ctx.beginPath();
      ctx.arc(fx, fy, (stage === 3 ? 10 : 7) * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(fx - 3 * s, fy - 3 * s, 2.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (cropIndex === 2) {
    // Strawberry: low leafy bush dotted with red berries.
    leaf(ctx, x, y + 6 * s, 24 * s, -0.8, crop.leaf);
    leaf(ctx, x, y + 6 * s, 24 * s, 0, crop.leaf);
    leaf(ctx, x, y + 6 * s, 24 * s, 0.8, crop.leaf);
    const berries = stage === 3 ? 5 : 3;
    for (let i = 0; i < berries; i += 1) {
      const fx = x + (i - 2) * 11 * s;
      const fy = y + 4 * s + (i % 2) * 8 * s;
      ctx.fillStyle = stage === 3 ? crop.ripe : crop.fruit;
      ctx.beginPath();
      ctx.moveTo(fx, fy + 7 * s);
      ctx.quadraticCurveTo(fx - 7 * s, fy - 2 * s, fx, fy - 5 * s);
      ctx.quadraticCurveTo(fx + 7 * s, fy - 2 * s, fx, fy + 7 * s);
      ctx.fill();
    }
    return;
  }
  // Pumpkin: sprawling vine with one big orange fruit.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(x - 26 * s, y + 8 * s);
  ctx.quadraticCurveTo(x, y - 14 * s, x + 26 * s, y + 8 * s);
  ctx.stroke();
  leaf(ctx, x - 16 * s, y - 2 * s, 18 * s, -0.7, crop.leaf);
  leaf(ctx, x + 16 * s, y - 2 * s, 18 * s, 0.7, crop.leaf);
  ctx.fillStyle = stage === 3 ? crop.ripe : crop.fruit;
  ctx.beginPath();
  ctx.ellipse(x, y + 10 * s, (stage === 3 ? 20 : 13) * s, (stage === 3 ? 15 : 10) * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,0,0.5)';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(x, y - 4 * s);
  ctx.lineTo(x, y + 24 * s);
  ctx.stroke();
}

/** A watering can, drawn at (x, y) pointing left, `size` wide. */
function drawWateringCan(ctx, x, y, size, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt || -0.15);
  ctx.fillStyle = '#3f8fbf';
  ctx.strokeStyle = '#2b6a8f';
  ctx.lineWidth = 2;
  roundRect(ctx, -size * 0.32, -size * 0.2, size * 0.64, size * 0.42, size * 0.08);
  ctx.fill();
  ctx.stroke();
  // Spout.
  ctx.beginPath();
  ctx.moveTo(-size * 0.3, -size * 0.05);
  ctx.lineTo(-size * 0.58, size * 0.08);
  ctx.lineTo(-size * 0.58, size * 0.18);
  ctx.lineTo(-size * 0.26, size * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Rose (sprinkler head).
  ctx.fillStyle = '#2b6a8f';
  ctx.beginPath();
  ctx.arc(-size * 0.58, size * 0.13, size * 0.07, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.beginPath();
  ctx.arc(size * 0.1, -size * 0.2, size * 0.22, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

/** A hoe: wooden handle with a steel blade. */
function drawHoe(ctx, x, y, size, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt || 0.5);
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = size * 0.09;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.4);
  ctx.lineTo(0, size * 0.3);
  ctx.stroke();
  ctx.fillStyle = '#9aa5ad';
  ctx.beginPath();
  ctx.moveTo(-size * 0.22, size * 0.3);
  ctx.lineTo(size * 0.22, size * 0.3);
  ctx.lineTo(size * 0.14, size * 0.48);
  ctx.lineTo(-size * 0.14, size * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPlot(ctx, world, index, t) {
  const plot = world.plots[index];
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  const x = GARDEN.x + col * (GARDEN.plot + GARDEN.gap);
  const y = GARDEN.y + row * (GARDEN.plot + GARDEN.gap);
  const cx = x + GARDEN.plot / 2;
  const cy = y + GARDEN.plot / 2;

  // Soil bed: dark and wet when watered, dry and light otherwise.
  ctx.fillStyle = plot.watered ? '#5d3d24' : '#8a613c';
  roundRect(ctx, x, y, GARDEN.plot, GARDEN.plot, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = plot.watered ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.14)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    const fy = y + (GARDEN.plot / 4) * i;
    ctx.beginPath();
    ctx.moveTo(x + 10, fy);
    ctx.lineTo(x + GARDEN.plot - 10, fy);
    ctx.stroke();
  }
  if (plot.watered) {
    ctx.fillStyle = 'rgba(90,160,220,0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 34, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (plot.crop >= 0) {
    const stage = plotStage(plot);
    drawCrop(ctx, plot.crop, stage, cx, cy + 6, 1.15, isRipe(plot));
    if (isRipe(plot)) {
      const pulse = 0.6 + 0.4 * Math.sin(t * 4 + index);
      ctx.fillStyle = `rgba(255,213,74,${0.5 * pulse})`;
      ctx.font = '700 13px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PANEN!', cx, y + 18);
    } else {
      text(ctx, STAGE_NAMES[stage], cx, y + 16, 11, 'rgba(255,255,255,0.75)', 'center', 600);
    }
  }

  if (plot.weed) {
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 22, cy + 30);
      ctx.quadraticCurveTo(cx + i * 26, cy, cx + i * 14, cy - 22 - Math.abs(i) * -6);
      ctx.stroke();
    }
    text(ctx, 'GULMA', cx, y + GARDEN.plot - 12, 11, '#c8e6c9', 'center', 700);
  }
  if (plot.pest) {
    // A caterpillar munching on the plant.
    ctx.fillStyle = '#7cb342';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(cx - 18 + i * 11, cy - 18 - Math.sin(i * 1.2) * 4, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#33691e';
    ctx.beginPath();
    ctx.arc(cx - 20, cy - 20, 2, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'HAMA!', cx, y + GARDEN.plot - 12, 11, '#ffcc80', 'center', 700);
  }
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(38,50,30,0.92)';
  roundRect(ctx, 12, 8, 1256, 56, 14);
  ctx.fill();
  text(ctx, 'KEBUN CERIA', 30, 37, 26, '#ffd54a', 'left', 800);
  text(ctx, 'koin', 300, 28, 12, '#b9f6ca', 'left', 600);
  text(ctx, `${world.coins}`, 300, 48, 22, '#ffffff', 'left', 800);
  text(ctx, 'skor', 400, 28, 12, '#b9f6ca', 'left', 600);
  text(ctx, `${world.score}`, 400, 48, 22, '#ffffff', 'left', 800);
  text(ctx, 'panen', 500, 28, 12, '#b9f6ca', 'left', 600);
  text(ctx, `${world.totalHarvests}`, 500, 48, 22, '#ffffff', 'left', 800);

  const season = SEASONS[world.season];
  text(ctx, `${season.full} — Hari ${world.dayInSeason}/${DAYS_PER_SEASON}`, 640, 28, 15, '#ffffff', 'left', 700);
  // Day progress bar.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 640, 44, 300, 10, 5);
  ctx.fill();
  ctx.fillStyle = world.weather === 'rainy' ? '#4aa3df' : '#ffd54a';
  roundRect(ctx, 640, 44, 300 * Math.min(1, world.dayTime / DAY_SECONDS), 10, 5);
  ctx.fill();
  text(ctx, world.weather === 'rainy' ? 'Hujan' : 'Cerah', 950, 49, 13, '#e3f2fd', 'left', 600);

  // Mute and pause buttons.
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, 1090, 12, 40, 40, 10);
  ctx.fill();
  text(ctx, world.muted ? 'X' : 'S', 1110, 33, 18, '#ffffff', 'center', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, 1140, 12, 112, 40, 10);
  ctx.fill();
  text(ctx, 'II  Jeda (P)', 1196, 33, 15, '#ffffff', 'center', 700);
}

function drawCalendar(ctx, world) {
  const x = SIDEBAR_X;
  const y = 76;
  const w = SIDEBAR_W;
  const h = 212;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const season = SEASONS[world.season];
  text(ctx, `Kalender ${season.full}`, x + 16, y + 22, 17, '#2e4a22', 'left', 800);
  text(ctx, `Tahun 1 — Hari ke-${world.dayTotal} dari ${DAYS_PER_SEASON * SEASONS.length}`, x + w - 16, y + 22, 12, '#7a8a6a', 'right', 600);

  // Season dots: four seasons, current one filled.
  for (let i = 0; i < SEASONS.length; i += 1) {
    ctx.fillStyle = i === world.season ? SEASONS[i].accent : 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.arc(x + 24 + i * 26, y + 48, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'Semi • Panas • Gugur • Dingin', x + 16, y + 68, 10, '#5a6a4a', 'left', 600);
  text(ctx, 'Prakiraan cuaca 14 hari:', x + 200, y + 50, 12, '#5a6a4a', 'left', 600);

  // 14 day cells, 7 per row.
  const cellW = 52;
  const cellH = 52;
  const startX = x + 16;
  const startY = y + 88;
  for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
    const cx = startX + (d % 7) * (cellW + 5);
    const cy = startY + Math.floor(d / 7) * (cellH + 8);
    const isToday = d + 1 === world.dayInSeason;
    const rainy = world.forecast[d] === 'rainy';
    ctx.fillStyle = isToday ? '#ffd54a' : rainy ? '#bbdefb' : '#f1f8e9';
    roundRect(ctx, cx, cy, cellW, cellH, 8);
    ctx.fill();
    ctx.strokeStyle = isToday ? '#f57f17' : 'rgba(0,0,0,0.1)';
    ctx.lineWidth = isToday ? 3 : 1;
    ctx.stroke();
    text(ctx, `${d + 1}`, cx + cellW / 2, cy + 14, 13, '#2e4a22', 'center', 800);
    // Weather glyph: sun or rain, drawn as shapes.
    if (rainy) {
      ctx.fillStyle = '#4aa3df';
      ctx.beginPath();
      ctx.arc(cx + cellW / 2, cy + 32, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4aa3df';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(cx + cellW / 2 + i * 6, cy + 40);
        ctx.lineTo(cx + cellW / 2 + i * 6 - 2, cy + 47);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#ffb300';
      ctx.beginPath();
      ctx.arc(cx + cellW / 2, cy + 34, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffb300';
      ctx.lineWidth = 2;
      for (let a = 0; a < 8; a += 1) {
        const ang = (a / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + cellW / 2 + Math.cos(ang) * 11, cy + 34 + Math.sin(ang) * 11);
        ctx.lineTo(cx + cellW / 2 + Math.cos(ang) * 14, cy + 34 + Math.sin(ang) * 14);
        ctx.stroke();
      }
    }
  }
}

function drawToolRow(ctx, world) {
  const x = SIDEBAR_X;
  const y = 300;
  const toolLabel = 'Alat di tangan — klik untuk memilih (1–6):';
  pill(ctx, toolLabel, x, y, 13, 700);
  const slotW = 64;
  const slotH = 52;
  TOOL_ORDER.forEach((toolId, i) => {
    const sx = x + i * (slotW + 5);
    const sy = y + 10;
    const selected = world.tool === toolId;
    ctx.fillStyle = selected ? '#ffd54a' : 'rgba(255,255,255,0.9)';
    roundRect(ctx, sx, sy, slotW, slotH, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#f57f17' : 'rgba(0,0,0,0.15)';
    ctx.lineWidth = selected ? 3 : 1;
    ctx.stroke();
    const cx = sx + slotW / 2;
    if (toolId.startsWith('seed')) {
      const crop = CROPS[Number(toolId.slice(4))];
      drawCrop(ctx, Number(toolId.slice(4)), 2, cx, sy + 22, 0.62, false);
      text(ctx, `${world.seeds[Number(toolId.slice(4))]}x`, cx, sy + 44, 11, '#2e4a22', 'center', 800);
    } else if (toolId === 'water') {
      drawWateringCan(ctx, cx + 6, sy + 24, 40, -0.15);
    } else {
      drawHoe(ctx, cx, sy + 24, 40, 0.5);
    }
    text(ctx, TOOL_LABELS[toolId], cx, sy + slotH + 8, 10, '#e8f5e9', 'center', 600);
  });
  // The held tool, named out loud under the row.
  const held = world.tool.startsWith('seed')
    ? `Benih ${CROPS[Number(world.tool.slice(4))].name} — klik bedengan kosong untuk menanam`
    : world.tool === 'water'
      ? 'Ember Siram — klik tanaman untuk menyiram'
      : 'Cangkul — klik gulma / hama untuk membersihkan';
  const heldText = `Di tangan: ${held}`;
  pill(ctx, heldText, x, y + 92, 12, 600);
}

function drawSeedShop(ctx, world) {
  const x = SIDEBAR_X;
  const y = 412;
  const shopLabel = 'Toko Benih — klik paket untuk membeli:';
  pill(ctx, shopLabel, x, y, 13, 700);
  CROPS.forEach((crop, i) => {
    const px = x + i * 108;
    const py = y + 10;
    const afford = world.coins >= crop.seedCost;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    roundRect(ctx, px, py, 100, 66, 10);
    ctx.fill();
    ctx.strokeStyle = afford ? 'rgba(0,0,0,0.12)' : 'rgba(200,0,0,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawCrop(ctx, i, 2, px + 24, py + 30, 0.6, false);
    text(ctx, crop.name, px + 48, py + 14, 12, '#2e4a22', 'left', 800);
    text(ctx, `Punya: ${world.seeds[i]}`, px + 48, py + 30, 11, '#5a6a4a', 'left', 600);
    text(ctx, `${crop.seedCost} koin`, px + 48, py + 48, 12, afford ? '#2e7d32' : '#c62828', 'left', 800);
    text(ctx, crop.seasonNames, px + 50, py + 60, 9, '#7a8a6a', 'center', 600);
  });
}

function drawBasket(ctx, world) {
  const x = SIDEBAR_X;
  const y = 492;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, x, y, SIDEBAR_W, 66, 12);
  ctx.fill();
  text(ctx, 'Keranjang Panen', x + 14, y + 18, 14, '#2e4a22', 'left', 800);
  CROPS.forEach((crop, i) => {
    const bx = x + 150 + i * 68;
    drawCrop(ctx, i, 3, bx, y + 32, 0.5, false);
    text(ctx, `${world.basket[i]}`, bx + 16, y + 34, 14, '#2e4a22', 'left', 800);
  });
  text(ctx, `Total hasil: ${world.totalEarned} koin`, x + 14, y + 48, 12, '#5a6a4a', 'left', 600);
}

function drawSeasonTips(ctx, world) {
  const x = SIDEBAR_X;
  const y = 568;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, x, y, SIDEBAR_W, 82, 12);
  ctx.fill();
  const season = SEASONS[world.season];
  const inSeason = CROPS.filter((c) => c.seasons.includes(world.season));
  const best = inSeason.map((c) => c.name).join(', ');
  text(ctx, `Tips ${season.full}:`, x + 14, y + 18, 13, '#ffd54a', 'left', 800);
  text(
    ctx,
    best ? `Tanaman terbaik musim ini: ${best}.` : 'Tidak ada tanaman khusus musim ini — jual simpanan panenmu.',
    x + 14, y + 40, 12, '#ffffff', 'left', 600,
  );
  text(ctx, 'Tanaman di luar musim tumbuh setengah cepat.', x + 14, y + 60, 12, '#e8f5e9', 'left', 600);
}

function drawNextDayButton(ctx, world) {
  const x = SIDEBAR_X;
  const y = 662;
  ctx.fillStyle = '#ff8f00';
  roundRect(ctx, x, y, SIDEBAR_W, 38, 10);
  ctx.fill();
  ctx.strokeStyle = '#e65100';
  ctx.lineWidth = 2;
  ctx.stroke();
  const left = Math.max(0, Math.ceil(DAY_SECONDS - world.dayTime));
  text(ctx, `Hari Berikutnya (N) — ganti hari dalam ${left} dtk`, x + SIDEBAR_W / 2, y + 20, 14, '#ffffff', 'center', 800);
}

function drawHints(ctx) {
  text(ctx, '1–4 benih  •  5/W siram  •  6/X cangkul  •  klik tanaman matang untuk panen  •  N hari berikut  •  P jeda  •  M suara  •  R ulang', 390, 700, 13, '#ffffff', 'center', 600);
}

function drawMessage(ctx, world) {
  if (!world.message || world.messageTime <= 0) return;
  const alpha = Math.min(1, world.messageTime);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(38,50,30,0.9)';
  const w = ctx.measureText(world.message).width + 40;
  roundRect(ctx, 640 - w / 2, 596, w, 34, 17);
  ctx.fill();
  text(ctx, world.message, 640, 614, 14, '#fffde7', 'center', 600);
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const alpha = 1 - p.age / p.life;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.kind === 'star') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x - p.size - 3, p.y);
      ctx.lineTo(p.x + p.size + 3, p.y);
      ctx.moveTo(p.x, p.y - p.size - 3);
      ctx.lineTo(p.x, p.y + p.size + 3);
      ctx.stroke();
    } else if (p.kind === 'drop') {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 0.6, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 0.55, p.vx * 0.01, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** The held tool follows the mouse over the garden (the can in hand). */
function drawCursorTool(ctx, world, input) {
  if (!input || !input.mouse.inside || world.screen !== 'play') return;
  const { x, y } = input.mouse;
  if (x < GARDEN.x - 20 || x > GARDEN.x + 6 * GARDEN.plot + 5 * GARDEN.gap + 20) return;
  if (y < GARDEN.y - 20 || y > GARDEN.y + 4 * GARDEN.plot + 3 * GARDEN.gap + 20) return;
  const index = plotAt(x, y);
  if (world.tool === 'water') {
    drawWateringCan(ctx, x + 14, y - 8, 52, -0.35);
    if (index >= 0 && world.plots[index].crop >= 0 && !world.plots[index].watered) {
      ctx.fillStyle = '#4aa3df';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.ellipse(x - 14 + i * 10, y + 18 + (i % 2) * 6, 3, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (world.tool === 'hoe') {
    drawHoe(ctx, x + 10, y - 6, 52, 0.5);
  } else {
    const crop = CROPS[Number(world.tool.slice(4))];
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    drawCrop(ctx, Number(world.tool.slice(4)), 1, x, y + 4, 0.55, false);
    if (index >= 0 && world.plots[index].crop < 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      const c = plotCentre(index);
      roundRect(ctx, GARDEN.x + (index % GARDEN.cols) * (GARDEN.plot + GARDEN.gap), GARDEN.y + Math.floor(index / GARDEN.cols) * (GARDEN.plot + GARDEN.gap), GARDEN.plot, GARDEN.plot, 12);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (index >= 0) {
    const plot = world.plots[index];
    if (plot.crop >= 0) {
      const crop = CROPS[plot.crop];
      const label = isRipe(plot)
        ? `${crop.name} — SIAP PANEN! Klik untuk panen (+${crop.sellPrice} koin)`
        : `${crop.name} — ${STAGE_NAMES[plotStage(plot)]}${plot.watered ? ' • sudah disiram' : ' • butuh air'}`;
      ctx.font = '700 13px "Trebuchet MS", "Segoe UI", sans-serif';
      const w = ctx.measureText(label).width + 24;
      ctx.fillStyle = 'rgba(38,50,30,0.9)';
      roundRect(ctx, x - w / 2, y - 48, w, 26, 13);
      ctx.fill();
      text(ctx, label, x, y - 34, 13, '#ffffff', 'center', 700);
    }
  }
}

function drawRain(ctx, t) {
  ctx.strokeStyle = 'rgba(174,214,241,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i += 1) {
    const rx = ((i * 97 + t * 220) % 1300) - 10;
    const ry = ((i * 53 + t * 520) % 760) - 20;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 6, ry + 16);
    ctx.stroke();
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20,35,15,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  roundRect(ctx, 340, 130, 600, 400, 20);
  ctx.fill();
  text(ctx, 'KEBUN CERIA', 640, 190, 56, '#2e7d32', 'center', 800);
  text(ctx, 'Tanam, siram, panen — satu tahun berkebun!', 640, 240, 19, '#5a6a4a', 'center', 600);
  drawCrop(ctx, 1, 3, 520, 300, 1.4, true);
  drawCrop(ctx, 3, 3, 640, 300, 1.4, true);
  drawCrop(ctx, 0, 3, 760, 300, 1.4, true);
  text(ctx, '56 hari • 4 musim • 4 tanaman • gulma & hama', 640, 350, 15, '#2e4a22', 'center', 700);
  text(ctx, 'Pilih benih (1–4), tanam di bedengan, siram (5/W),', 640, 388, 14, '#5a6a4a', 'center', 600);
  text(ctx, 'panen saat matang, beli benih baru dari hasil panen.', 640, 410, 14, '#5a6a4a', 'center', 600);
  ctx.fillStyle = '#ff8f00';
  roundRect(ctx, 490, 440, 300, 52, 12);
  ctx.fill();
  text(ctx, 'MULAI BERKEBUN  (Enter)', 640, 467, 18, '#ffffff', 'center', 800);
  if (world.best > 0) text(ctx, `Skor terbaik: ${world.best}`, 640, 508, 14, '#e65100', 'center', 700);
}

function drawPause(ctx, world) {
  ctx.fillStyle = 'rgba(20,35,15,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  roundRect(ctx, 440, 240, 400, 220, 18);
  ctx.fill();
  text(ctx, 'JEDA', 640, 290, 40, '#2e4a22', 'center', 800);
  text(ctx, 'P / Esc / Spasi — lanjutkan', 640, 340, 15, '#5a6a4a', 'center', 600);
  text(ctx, 'R — mulai dari awal', 640, 368, 15, '#5a6a4a', 'center', 600);
  text(ctx, 'M — suara hidup/mati', 640, 396, 15, '#5a6a4a', 'center', 600);
  text(ctx, `Skor saat ini: ${world.score}`, 640, 428, 15, '#e65100', 'center', 700);
}

function drawSummary(ctx, world) {
  ctx.fillStyle = 'rgba(20,35,15,0.65)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(255,255,255,0.97)';
  roundRect(ctx, 360, 110, 560, 500, 20);
  ctx.fill();
  text(ctx, 'SETAHUN BERKEBUN!', 640, 160, 38, '#2e7d32', 'center', 800);
  text(ctx, 'Empat musim sudah lewat. Ini hasil kebunmu:', 640, 196, 15, '#5a6a4a', 'center', 600);
  const rows = [
    ['Skor akhir', `${world.score}`],
    ['Total panen', `${world.totalHarvests} tanaman`],
    ['Koin dihasilkan', `${world.totalEarned} koin`],
    ['Gulma dicabut', `${world.weedsCleared}`],
    ['Hama diusir', `${world.pestsCleared}`],
    ['Skor terbaik', `${world.best}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 240 + i * 36;
    text(ctx, label, 420, y, 16, '#5a6a4a', 'left', 600);
    text(ctx, value, 920, y, 16, '#2e4a22', 'right', 800);
  });
  ctx.fillStyle = '#ff8f00';
  roundRect(ctx, 490, 500, 300, 52, 12);
  ctx.fill();
  text(ctx, 'MAIN LAGI  (R)', 640, 527, 18, '#ffffff', 'center', 800);
  text(ctx, 'Tekan Enter untuk kembali ke judul', 640, 580, 13, '#7a8a6a', 'center', 600);
}

/** Draw one whole frame. `t` is seconds of wall-clock animation time. */
export function renderWorld(ctx, world, input, t) {
  const season = SEASONS[Math.max(0, Math.min(world.season, SEASONS.length - 1))];
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, season.skyTop);
  sky.addColorStop(0.45, season.skyBot);
  sky.addColorStop(0.46, season.ground);
  sky.addColorStop(1, season.ground);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);

  // Drifting clouds in the sky band.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + t * 12) % 1500) - 110;
    const cy = 78 + (i % 2) * 8;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 26, cy + 4, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grass tufts and flowers around the beds.
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 40; i += 1) {
    const gx = 20 + ((i * 173) % 740);
    const gy = 600 + ((i * 47) % 100);
    ctx.beginPath();
    ctx.ellipse(gx, gy, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const flowerColors = ['#ff8fb3', '#ffd54a', '#ffffff', '#ce93d8'];
  for (let i = 0; i < 12; i += 1) {
    const fx = 770 + ((i * 53) % 40);
    const fy = 600 + ((i * 89) % 90);
    ctx.fillStyle = flowerColors[i % flowerColors.length];
    ctx.beginPath();
    ctx.arc(fx, fy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < world.plots.length; i += 1) drawPlot(ctx, world, i, t);
  drawParticles(ctx, world);
  drawTopBar(ctx, world);
  drawCalendar(ctx, world);
  drawToolRow(ctx, world);
  drawSeedShop(ctx, world);
  drawBasket(ctx, world);
  drawSeasonTips(ctx, world);
  drawNextDayButton(ctx, world);
  drawHints(ctx);
  drawMessage(ctx, world);
  if (world.weather === 'rainy' && world.screen === 'play') drawRain(ctx, t);
  drawCursorTool(ctx, world, input);

  if (world.screen === 'title') drawTitle(ctx, world);
  else if (world.screen === 'pause') drawPause(ctx, world);
  else if (world.screen === 'summary') drawSummary(ctx, world);
}
