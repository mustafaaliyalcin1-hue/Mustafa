// node tools/build.mjs → dist/index.html (single file, offline) + dist/nova-lejyon.zip
import { build } from 'esbuild';
import fs from 'fs';
import { execSync } from 'child_process';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, write: false, format: 'iife', minify: true, target: ['es2020'], legalComments: 'none', loader: { '.css': 'text' } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = `<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#05070f"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">
<title>NOVA LEJYON: Çoklu Evren</title>
<style>html,body{margin:0;height:100%;background:#05070f;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}#gl{position:fixed;inset:0;display:block}#ui{position:fixed;inset:0;z-index:2}</style>
</head><body><canvas id="gl"></canvas><div id="ui"></div>
<script>${js}</script></body></html>`;
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', html);
fs.writeFileSync('dist/OKUBENI.txt', 'NOVA LEJYON: Çoklu Evren\n\nindex.html dosyasını tarayıcıda açın (internet gerekmez). Kayıt tarayıcıda saklanır.\nKaynak kod: src/ klasörü, derleme: node tools/build.mjs\n');
try { fs.rmSync('dist/nova-lejyon.zip', { force: true }); execSync('cd dist && zip -q -9 nova-lejyon.zip index.html OKUBENI.txt && cd .. && zip -q -r -9 dist/nova-lejyon.zip src tools package.json'); } catch (e) { console.warn('zip failed', e.message); }
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
