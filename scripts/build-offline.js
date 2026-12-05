/**
 * Bundles index.html, assets/css/styles.css, and assets/js/*.js into a single
 * self-contained offline HTML file: Unity-Cluster-Offline.html
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const htmlPath = path.join(ROOT, 'index.html');
const cssPath = path.join(ROOT, 'assets', 'css', 'styles.css');
const jsOrder = ['countries.js', 'audio.js', 'storage.js', 'app.js'];
const outPath = path.join(ROOT, 'Unity-Cluster-Offline.html');

let html = fs.readFileSync(htmlPath, 'utf8');
const css = fs.readFileSync(cssPath, 'utf8');
const jsBundle = jsOrder
  .map((name) => {
    const content = fs.readFileSync(path.join(ROOT, 'assets', 'js', name), 'utf8');
    return `/* --- ${name} --- */\n${content.replace(/<\/script>/gi, '<\\/script>')}`;
  })
  .join('\n\n');

// Remove manifest & external icon links in the standalone offline copy
html = html.replace(/\s*<link[^>]*rel=["']manifest["'][^>]*>\s*/gi, '\n');
html = html.replace(/\s*<link[^>]*rel=["']icon["'][^>]*>\s*/gi, '\n');
html = html.replace(/\s*<link[^>]*rel=["']apple-touch-icon["'][^>]*>\s*/gi, '\n');

// Inline CSS
html = html.replace(
  /<link[^>]*href=["']assets\/css\/styles\.css["'][^>]*>/i,
  `<style>\n${css}\n  </style>`
);

// Replace the 4 script tags with one inline bundle
html = html.replace(
  /\s*<script[^>]*src=["']assets\/js\/countries\.js["'][^>]*><\/script>\s*<script[^>]*src=["']assets\/js\/audio\.js["'][^>]*><\/script>\s*<script[^>]*src=["']assets\/js\/storage\.js["'][^>]*><\/script>\s*<script[^>]*src=["']assets\/js\/app\.js["'][^>]*><\/script>/i,
  `\n  <script>\n${jsBundle}\n  </script>`
);

// Replace offline download & install controls inside the already-offline copy with a clean badge
html = html.replace(
  /<a[^>]*id=["']downloadWebsiteLink["'][^>]*>.*?<\/a>/is,
  '<span class="footer-offline-badge">Offline Edition</span>'
);
html = html.replace(/\s*<button[^>]*id=["']installPwaBtn["'][^>]*>.*?<\/button>/is, '');

fs.writeFileSync(outPath, html, 'utf8');
console.log(`Built standalone file: ${path.basename(outPath)} (${Buffer.byteLength(html, 'utf8')} bytes)`);
