#!/usr/bin/env node
/**
 * Build statis untuk GitHub Pages.
 * Folder app/api disingkirkan sementara (Pages tidak punya server), lalu dikembalikan.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';

const api = 'app/api';
const parked = '.api-parked';
const moved = fs.existsSync(api);
if (moved) fs.renameSync(api, parked);
try {
  execSync('next build', { stdio: 'inherit', env: { ...process.env, GITHUB_PAGES: 'true' } });
} finally {
  if (moved) fs.renameSync(parked, api);
}
