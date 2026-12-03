#!/usr/bin/env node
/** Copy the static build (out/) to docs/ so GitHub Pages can serve it from the main branch. */
import fs from 'node:fs';
fs.rmSync('docs', { recursive: true, force: true });
fs.cpSync('out', 'docs', { recursive: true });
fs.writeFileSync('docs/.nojekyll', '');
// Fallback in case .nojekyll is lost during upload: tell Jekyll to keep the _next folder.
fs.writeFileSync('docs/_config.yml', 'include: ["_next"]\n');
console.log('docs/ ready');
