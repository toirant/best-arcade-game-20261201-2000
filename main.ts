// Lumen Drift — the hand-in program (Node 22, standard library only).
// It mirrors this repository's game/ and screenshots/ into the grader's
// output directory and writes dossier.json there with the vendored make.fun
// library, exactly as the bounty requires.
//
// The output directory is mounted by the grader, so this program creates
// the folders it needs inside it and never removes the directory itself.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { existsSync, mkdirSync, readdirSync, statSync, copyFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Mirror one directory tree into another, file by file, so the copy is
// deterministic: entries land in sorted order and nothing extra is carried.
function mirrorTree(sourceDir, targetDir) {
  mkdirSync(targetDir, { recursive: true });
  const entries = readdirSync(sourceDir).sort();
  for (const entry of entries) {
    // Dotfiles are editor state, never part of the entry.
    if (entry.startsWith('.')) continue;
    const sourcePath = join(sourceDir, entry);
    const targetPath = join(targetDir, entry);
    if (statSync(sourcePath).isDirectory()) {
      mirrorTree(sourcePath, targetPath);
    } else {
      mkdirSync(dirname(targetPath), { recursive: true });
      copyFileSync(sourcePath, targetPath);
    }
  }
}

const gameSource = join(repoRoot, 'game');
const shotsSource = join(repoRoot, 'screenshots');

// Fail fast with a plain message if the game entrypoint is missing, rather
// than writing a dossier for an empty game/ and failing the gate later.
if (!existsSync(join(gameSource, 'index.html'))) {
  throw new Error('game/index.html is missing — nothing to hand in');
}

mirrorTree(gameSource, join(outputDir, 'game'));
if (existsSync(shotsSource)) {
  mirrorTree(shotsSource, join(outputDir, 'screenshots'));
}

// The dossier must be byte for byte what the vendored library writes from
// game/ and screenshots/, under the scorer's caps: at most 4 screenshots of
// 256 KiB, at most 993 game files totalling 48 MiB, paths under 1000 bytes.
writeFileSync(
  join(outputDir, 'dossier.json'),
  buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
