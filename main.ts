// KEBUN CERIA — the hand-in program for the make.fun "best gardening game"
// bounty (Node 22, standard library only).
//
// What lives beside this file:
//   game/         the playable garden, plain static files (index.html plus
//                 its ES modules under src/), no build step, no network.
//   screenshots/  four real renders of the game running in a browser.
//   vendor/       the make.fun dossier library, copied from the kit as-is.
//
// What this program does: it copies game/ and screenshots/ into the output
// directory the grader reads (/output, or MAKEFUN_OUTPUT_DIR when run by
// hand) and writes output/dossier.json there with the vendored library —
// the summary the judge reads. Before writing it runs a quick local
// pre-flight over the same limits the gate enforces, so a bad entry is
// caught here instead of at submission time.
//
// Run it locally like this:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play the game locally like this:
//   node serve.ts        (then open http://localhost:8080)

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own caps, mirrored here so the pre-flight and the dossier agree.
const LIMITS = {
  textMaxBytes: 163840,
  maxShots: 4,
  maxShotBytes: 262144,
  maxGameFiles: 993,
  maxGameBytes: 50331648,
  maxPathBytes: 1000,
};

function listEntries(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}

/** Walk a tree counting plain files and summing bytes (links are refused). */
function walkTree(dir, rel) {
  let files = 0;
  let bytes = 0;
  const problems = [];
  for (const entry of listEntries(dir)) {
    const childRel = rel === '' ? entry.name : `${rel}/${entry.name}`;
    const child = join(dir, entry.name);
    if (Buffer.byteLength(childRel) > LIMITS.maxPathBytes) {
      problems.push(`game/${childRel}: path is over ${LIMITS.maxPathBytes} bytes`);
    }
    if (entry.isDirectory()) {
      const sub = walkTree(child, childRel);
      files += sub.files;
      bytes += sub.bytes;
      problems.push(...sub.problems);
    } else if (entry.isFile()) {
      files += 1;
      bytes += statSync(child).size;
    } else {
      problems.push(`game/${childRel}: not a plain file or directory`);
    }
  }
  return { files, bytes, problems };
}

/** Every problem the gate would refuse on, as plain lines. */
function preflight() {
  const problems = [];
  const gameDir = join(repoRoot, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing');
  } else if (statSync(join(gameDir, 'index.html')).size > 1048576) {
    problems.push('game/index.html is over 1 MiB');
  }
  const tree = walkTree(gameDir, '');
  problems.push(...tree.problems);
  if (tree.files > LIMITS.maxGameFiles) {
    problems.push(`game/ holds ${tree.files} files (max ${LIMITS.maxGameFiles})`);
  }
  if (tree.bytes > LIMITS.maxGameBytes) {
    problems.push(`game/ is ${tree.bytes} bytes (max ${LIMITS.maxGameBytes})`);
  }

  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = listEntries(shotsDir)
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length < 3 || shots.length > LIMITS.maxShots) {
      problems.push(`screenshots/ holds ${shots.length} images (needs 3 or 4)`);
    }
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > LIMITS.maxShotBytes) problems.push(`screenshots/${name} is ${size} bytes (max ${LIMITS.maxShotBytes})`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name} has a name the gate rejects`);
      }
    }
  }
  return problems;
}

const problems = preflight();
if (problems.length > 0) {
  console.error('main.ts: entry fails its own pre-flight:');
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(
    join(outputDir, 'dossier.json'),
    buildDossier(outputDir, {
      text_max_bytes: LIMITS.textMaxBytes,
      screenshots: { max: LIMITS.maxShots, max_bytes: LIMITS.maxShotBytes },
      game_max_files: LIMITS.maxGameFiles,
      game_max_bytes: LIMITS.maxGameBytes,
      game_path_max_bytes: LIMITS.maxPathBytes,
    }),
  );
  console.log(`main.ts: dossier written to ${join(outputDir, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
