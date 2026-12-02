// Verdant Hollow — the entrypoint the grader runs. It gathers the game and
// its screenshots from beside this file into the output directory, then
// writes the dossier the judge reads with the vendored make.fun library.
//
// To play it first: run `node serve.ts` and open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output,
// so `MAKEFUN_OUTPUT_DIR=out node main.ts` writes the same output locally.

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath as urlToPath } from 'node:url';
import * as dossierLib from './vendor/makefun-game.ts';

const repoRoot = urlToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function mirror(sourceDir, targetDir) {
  fs.mkdirSync(targetDir, { recursive: true });
  fs.cpSync(sourceDir, targetDir, { recursive: true });
}

mirror(path.join(repoRoot, 'game'), path.join(outputDir, 'game'));
if (fs.existsSync(path.join(repoRoot, 'screenshots'))) {
  mirror(path.join(repoRoot, 'screenshots'), path.join(outputDir, 'screenshots'));
}

// Caps the scorer itself enforces: the text cap shapes the dossier's bytes,
// and the rest refuse an entry the scorer would refuse — more than four
// screenshots, one over 256 KiB, more than 993 files in game/, 48 MiB of
// game files in all, or a path under game/ over a thousand bytes long.
const caps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

try {
  const dossier = dossierLib.buildDossier(outputDir, caps);
  fs.writeFileSync(path.join(outputDir, 'dossier.json'), dossier);
} catch (error) {
  if (error instanceof dossierLib.DossierError) {
    console.error('dossier build failed: ' + error.message);
    process.exitCode = 1; // no dossier without a passing build
  } else {
    throw error;
  }
}
