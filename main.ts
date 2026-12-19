// Ember Skies Courier — hand-in program for the make.fun flight bounty.
// The game itself is the static site under game/ (15 routes, 8 planes,
// 4 modes: rings, cargo drops, storm runs and runway landings, all drawn
// on one canvas with synthesized sound and no network requests). This
// program copies game/ and screenshots/ beside it into the output
// directory and writes dossier.json with the kit's vendored library, so
// the judge reads exactly the screenshots and source shipped here.
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Local play:   node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Authored manifest: the numbers the cover promises, verified against the
// shipped files before hand-in so a missing screenshot fails loudly here
// instead of silently in the grader.
const PROMISED = { routes: 15, planes: 8, modes: 4, screenshots: 4 } as const;
function verifyEntry(): string[] {
  const problems: string[] = [];
  const shots = existsSync(join(here, 'screenshots'))
    ? readdirSync(join(here, 'screenshots')).filter((f) => /\.(png|jpe?g)$/i.test(f))
    : [];
  if (shots.length !== PROMISED.screenshots) {
    problems.push(`screenshots: ${shots.length} present, ${PROMISED.screenshots} promised`);
  }
  for (const shot of shots) {
    const bytes = statSync(join(here, 'screenshots', shot)).size;
    if (bytes > 262144) problems.push(`screenshots/${shot}: ${bytes} bytes over the 256 KiB cap`);
  }
  if (!existsSync(join(here, 'game', 'index.html'))) problems.push('game/index.html missing');
  for (const mod of ['config.js', 'world.js', 'render.js', 'screens.js', 'audio.js', 'main.js']) {
    if (!existsSync(join(here, 'game', 'src', mod))) problems.push(`game/src/${mod} missing`);
  }
  return problems;
}

const problems = verifyEntry();
if (problems.length > 0) {
  console.error('Ember Skies Courier hand-in refused:\n' + problems.map((p) => ' - ' + p).join('\n'));
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's caps: dossier text, screenshot count/size, game tree size.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(
    `Ember Skies Courier handed in: ${PROMISED.routes} routes, ${PROMISED.planes} planes, ` +
    `${PROMISED.modes} modes, ${PROMISED.screenshots} screenshots -> ${out}`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`dossier refused: ${err.message}`);
  process.exitCode = 1;
}
