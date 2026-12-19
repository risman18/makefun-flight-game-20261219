// Aurora Vale — Ring Runner, handed in for make.fun's best-flight-game bounty.
//
// The game itself is the static site under game/ (index.html plus ES modules,
// no libraries, no network requests). This program is the hand-in: it copies
// game/ and screenshots/ beside this file into /output and writes
// /output/dossier.json with buildDossier from the kit's vendored library, so
// the judge reads exactly the screenshots and source outline of this repo.
//
// Play it locally:  node serve.ts        then open the printed address.
// Test the hand-in: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: dossier text budget, at most 4 screenshots of 256 KiB,
// and the game tree limits. Anything over a cap is refused here, locally,
// with the reason printed, instead of failing silently in the grader.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Aurora Vale handed in: game/, screenshots/ and dossier.json written to', out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written —', err.message);
  console.error('Fix the named file (screenshot count/size, game tree caps) and run again.');
  process.exitCode = 1;
}
