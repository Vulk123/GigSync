#!/usr/bin/env node
/**
 * Cross-platform helper for the AI service's Python virtualenv.
 *
 *   node scripts/venv.mjs create            -> create ai-service/.venv
 *   node scripts/venv.mjs <exe> [args...]   -> run ai-service/.venv/<bin>/<exe>
 *
 * Windows venvs put executables in .venv\Scripts (with .exe), POSIX ones in
 * .venv/bin, so the npm scripts call this instead of hardcoding a path.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const isWin = process.platform === 'win32';
const aiDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'ai-service');
const binDir = path.join(aiDir, '.venv', isWin ? 'Scripts' : 'bin');

const [cmd, ...args] = process.argv.slice(2);
if (!cmd) {
  console.error('Usage: node scripts/venv.mjs create | <exe> [args...]');
  process.exit(1);
}

function run(exe, argv) {
  const res = spawnSync(exe, argv, { cwd: aiDir, stdio: 'inherit' });
  if (res.error) {
    console.error(`[venv] Failed to run ${exe}: ${res.error.message}`);
    return 1;
  }
  return res.status ?? 1;
}

if (cmd === 'create') {
  // Try the usual interpreter names for this platform.
  const candidates = isWin ? [['py', ['-3']], ['python', []], ['python3', []]] : [['python3', []], ['python', []]];
  for (const [exe, pre] of candidates) {
    const probe = spawnSync(exe, [...pre, '--version'], { stdio: 'ignore' });
    if (probe.status === 0) process.exit(run(exe, [...pre, '-m', 'venv', '.venv']));
  }
  console.error('[venv] No Python 3 interpreter found on PATH.');
  process.exit(1);
}

const exePath = path.join(binDir, isWin ? `${cmd}.exe` : cmd);
if (!existsSync(exePath)) {
  console.error(`[venv] ${exePath} not found. Run "npm run setup:ai" first.`);
  process.exit(1);
}
process.exit(run(exePath, args));
