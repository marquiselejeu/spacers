import puppeteer from 'puppeteer-core';
import fs from 'fs';
const three = fs.readFileSync('/home/user/spacers/node_modules/three/build/three.module.min.js');
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function open({ w = 1280, h = 720, touch = false } = {}) {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
  await page.setRequestInterception(true);
  page.on('request', r => r.url().includes('cdn.jsdelivr.net/npm/three') ? r.respond({ status: 200, contentType: 'application/javascript', body: three, headers: { 'Access-Control-Allow-Origin': '*' } }) : r.url().includes('fonts.g') ? r.abort() : r.continue());
  const errs = [];
  page.on('console', m => { const t = m.text(); if ((m.type() === 'error' || m.type() === 'warning') && !/404|Failed to load resource|fonts/.test(t)) errs.push(m.type() + ': ' + t); });
  page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message + '\n' + e.stack));
  await page.goto('http://localhost:8123/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.spacers, { timeout: 15000 });
  await sleep(500);
  return { browser, page, errs };
}
// immortalité via boucle dans la page
export const godMode = page => page.evaluate(() => { window.__god = setInterval(() => { const g = window.spacers.game; if (g.player) { g.player.inv = 1; g.player.shield = 100; } }, 50); });
