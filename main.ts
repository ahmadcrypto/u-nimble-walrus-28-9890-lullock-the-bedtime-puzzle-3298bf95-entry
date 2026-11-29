// Lullock hand-in (Node 22, standard library only): the game is this directory's
// game/ folder, plain static files a desktop browser loads offline, and this
// program hands it in. It copies game/ and screenshots/ from beside this file
// to /output and writes /output/dossier.json with the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier.json written: ${dossier.length.toLocaleString('en-US')} bytes`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: what main.ts prints when buildDossier refuses ----

/** Every refusal buildDossier would make of `dir` under `caps`, one line each. */
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  const walk = (path: string, rel: string): { entries: number; bytes: number } => {
    let entries = 0;
    let bytes = 0;
    let items;
    try {
      items = readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${rel === '' ? 'game/' : `game/${rel}/`} cannot be read`);
      return { entries, bytes };
    }
    for (const e of items) {
      entries++;
      const child = join(path, e.name);
      const childRel = rel === '' ? e.name : `${rel}/${e.name}`;
      if (e.isDirectory()) {
        const sub = walk(child, childRel);
        entries += sub.entries;
        bytes += sub.bytes;
      } else if (e.isFile()) {
        bytes += lstatSync(child).size;
      } else {
        found.push(`dossier: game/${childRel} is a symbolic link or special file`);
      }
    }
    return { entries, bytes };
  };
  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing or not a directory');
  } else {
    const tree = walk(gameDir, '');
    if (tree.entries > (caps.game_max_files ?? Infinity)) {
      found.push(`dossier cap: game/ has ${tree.entries} files and directories (max ${caps.game_max_files})`);
    }
    if (tree.bytes > (caps.game_max_bytes ?? Infinity)) {
      found.push(`dossier cap: game/'s files come to ${tree.bytes} bytes (max ${caps.game_max_bytes})`);
    }
    if (!existsSync(join(gameDir, 'index.html'))) found.push('dossier: game/index.html is missing');
  }
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) found.push(`dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
    }
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
