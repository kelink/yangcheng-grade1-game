#!/usr/bin/env node
/**
 * Build a single self-contained offline HTML file into dist/index.html
 * (mirrors Game-Anything's `ga export` single-file teacher/mobile bundle).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const gameDir = path.join(root, 'game');
const distDir = path.join(root, 'dist');

fs.mkdirSync(distDir, { recursive: true });

let html = fs.readFileSync(path.join(gameDir, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(gameDir, 'style.css'), 'utf8');
const dataJs = fs.readFileSync(path.join(gameDir, 'data.js'), 'utf8');
const cardsJs = fs.readFileSync(path.join(gameDir, 'cards.js'), 'utf8');
const engineJs = fs.readFileSync(path.join(gameDir, 'engine.js'), 'utf8');
const practiceJs = fs.readFileSync(path.join(gameDir, 'practice.js'), 'utf8');
const battleFxJs = fs.readFileSync(path.join(gameDir, 'battle-fx.js'), 'utf8');
const npcJs = fs.readFileSync(path.join(gameDir, 'npc.js'), 'utf8');
const appJs = fs.readFileSync(path.join(gameDir, 'app.js'), 'utf8');

// Safely inline CSS and scripts (prevent accidental </script> termination)
const safeJs = (code) => code.replace(/<\/script>/gi, '<\\/script>');

html = html
  .replace(
    /<link\s+rel="stylesheet"\s+href="\.\/style\.css"\s*\/?>/i,
    () => `<style>\n${css}\n</style>`
  )
  .replace(
    /<script\s+src="\.\/data\.js"><\/script>/i,
    () => `<script>\n${safeJs(dataJs)}\n</script>`
  )
  .replace(
    /<script\s+src="\.\/cards\.js"><\/script>/i,
    () => `<script>\n${safeJs(cardsJs)}\n</script>`
  )
  .replace(
    /<script\s+src="\.\/engine\.js"><\/script>/i,
    () => `<script>\n${safeJs(engineJs)}\n</script>`
  )
  .replace(
    /<script\s+src="\.\/practice\.js"><\/script>/i,
    () => `<script>\n${safeJs(practiceJs)}\n</script>`
  )
  .replace(
    /<script\s+src="\.\/battle-fx\.js"><\/script>/i,
    () => `<script>\n${safeJs(battleFxJs)}\n</script>`
  )
  .replace(
    /<script\s+src="\.\/npc\.js"><\/script>/i,
    () => `<script>\n${safeJs(npcJs)}\n</script>`
  )
  .replace(
    /<script\s+src="\.\/app\.js"><\/script>/i,
    () => `<script>\n${safeJs(appJs)}\n</script>`
  );

const outFile = path.join(distDir, 'index.html');
fs.writeFileSync(outFile, html, 'utf8');

const bytes = Buffer.byteLength(html, 'utf8');
console.log(`Built ${path.relative(root, outFile)} (${(bytes / 1024).toFixed(1)} KB)`);
if (bytes > 750 * 1024) {
  console.warn('Warning: bundle exceeds 750 KB inline budget');
}
