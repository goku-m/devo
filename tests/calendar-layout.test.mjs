// Regression coverage for footer overlap, wrapped titles, and enlarged mobile text.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const directory = mkdtempSync(path.resolve('.astro/calendar-layout-'));
let html = readFileSync('dist/index.html', 'utf8');
html = html.replace(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g, (_, href) => '<style>' + readFileSync(path.join('dist', href), 'utf8') + '</style>');
html = html.replace(/const devotionData = (\[[^\n]*\]);/, (match) => match + '\ndevotionData.push({date: "2027-05-01", title: "Walking closely with the Holy Spirit through every uncertain moment of the day", description: "A moment of reflection with the Holy Spirit for today and the days ahead.", thumbnail: "/images/devotions/tb5.jpg", alt: "Sunrise", id: "test"});');
html = html.replace('<head>', '<head><script>document.documentElement.style.fontSize = (new URL(location.href).searchParams.get("font") || "16") + "px";const OriginalDate = Date; window.Date = class extends OriginalDate { constructor(...args) { super(...(args.length ? args : ["2027-05-01T12:00:00Z"])); } static now() { return OriginalDate.parse("2027-05-01T12:00:00Z"); } };</script>');
html = html.replaceAll('/images/', pathToFileURL(path.resolve('dist/images')).href + '/');
writeFileSync(path.join(directory, 'mobile-home.html'), html);

const profile = mkdtempSync(path.join(directory, 'cdp-profile-'));
const chrome = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let socket;
try {
 const portFile = path.join(profile, 'DevToolsActivePort');
 for (let i = 0; i < 100 && !existsSync(portFile); i++) await pause(100);
 const port = readFileSync(portFile, 'utf8').split('\n')[0];
 const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
 socket = new WebSocket(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
 await new Promise((resolve, reject) => { socket.addEventListener('open', resolve); socket.addEventListener('error', reject); });
 let id = 0;
 const pending = new Map();
 socket.addEventListener('message', ({ data }) => { const message = JSON.parse(data); if (pending.has(message.id)) { const { resolve, reject } = pending.get(message.id); pending.delete(message.id); message.error ? reject(message.error) : resolve(message.result); } });
 const send = (method, params = {}) => new Promise((resolve, reject) => { pending.set(++id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
 await send('Page.enable');
 for (const [width, height, font] of [[320,568,16], [320,568,24], [360,640,20], [390,844,16], [390,844,24], [600,600,16]]) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  await send('Page.navigate', { url: pathToFileURL(path.join(directory, 'mobile-home.html')).href + `?width=${width}&font=${font}` });
  let layout;
  for (let i = 0; i < 50; i++) {
   const result = await send('Runtime.evaluate', {expression: `document.querySelector('.calendar')?.style.getPropertyValue('--calendar-day-height') && document.querySelectorAll('.week').length === 6 ? JSON.stringify({viewport:innerWidth, height:innerHeight, rootFont:parseFloat(getComputedStyle(document.documentElement).fontSize), rootHeight:document.documentElement.scrollHeight, scrollWidth:document.documentElement.scrollWidth, mainTop:document.querySelector('main').getBoundingClientRect().top, mainBottom:document.querySelector('main').getBoundingClientRect().bottom, footerTop:document.querySelector('footer').getBoundingClientRect().top, footerBottom:document.querySelector('footer').getBoundingClientRect().bottom, mainScrollHeight:document.querySelector('main').scrollHeight, mainClientHeight:document.querySelector('main').clientHeight, dayHeight:document.querySelector('.day').getBoundingClientRect().height, titleHeight:document.querySelector('[data-week-detail]:not([hidden]) strong').getBoundingClientRect().height, titleLineHeight:parseFloat(getComputedStyle(document.querySelector('[data-week-detail]:not([hidden]) strong')).lineHeight)}) : null`, returnByValue:true});
   if (result.result.value) { layout = JSON.parse(result.result.value); if (layout.viewport === width) break; }
   await pause(100);
  }
  assert.equal(layout?.viewport, width);
  assert.equal(layout.rootFont, font, 'Font scaling fixture failed');
  assert.ok(layout.scrollWidth <= width, 'Horizontal overflow');
  assert.ok(layout.rootHeight <= height, 'Outer page scrolls');
  assert.ok(layout.mainBottom <= layout.footerTop + 1, 'Main overlaps footer');
  assert.ok(layout.footerBottom <= height + 1, 'Footer outside viewport');
  assert.ok(layout.dayHeight >= 32 && layout.dayHeight <= 80, 'Date cell size out of range');
  assert.ok(layout.titleHeight <= 2 * layout.titleLineHeight + 1, 'Title exceeds two lines');
  await send('Runtime.evaluate', {expression:`document.querySelector('main').scrollTop = document.querySelector('main').scrollHeight`});
  let result = await send('Runtime.evaluate', {expression:`[...document.querySelectorAll('.day')].at(-1).getBoundingClientRect().bottom <= document.querySelector('footer').getBoundingClientRect().top`, returnByValue:true});
  assert.ok(result.result.value, 'Final dates cannot be reached above footer');
  await send('Runtime.evaluate', {expression:`document.querySelector('[data-week-detail]:not([hidden]) a').scrollIntoView({block:'center'})`});
  result = await send('Runtime.evaluate', {expression:`(() => { const r=document.querySelector('[data-week-detail]:not([hidden]) a').getBoundingClientRect(); const m=document.querySelector('main').getBoundingClientRect(); return r.top >= m.top - 1 && r.bottom <= m.bottom + 1; })()`, returnByValue:true});
  assert.ok(result.result.value, 'Read more link cannot be reached');
  console.log(`Calendar fits ${width}x${height} with ${font}px base text; all dates and Read more remain reachable.`);
 }
} finally { socket?.close(); browser.kill(); }
