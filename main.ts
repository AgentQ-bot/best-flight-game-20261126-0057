// Hand-in for Sky Courier: Ring Run.
// Copies the static game and its screenshots into the output folder, then
// writes the dossier the judges read, built by the kit library in vendor/.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = import.meta.dirname;
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The grader hands over a fresh output folder; outside it, the folder may
// not exist yet, so make sure of it before copying anything in.
mkdirSync(outDir, { recursive: true });

for (const part of ['game', 'screenshots']) {
  cpSync(join(repoRoot, part), join(outDir, part), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('Sky Courier handed in: game, screenshots and dossier are in ' + outDir);
