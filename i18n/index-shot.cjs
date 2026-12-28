const { spawn } = require('child_process');
const fs = require('fs');
const port = 9352;
const base = 'http://127.0.0.1:4187';
const chrome = spawn('google-chrome', ['--headless=new','--disable-gpu','--hide-scrollbars','--remote-debugging-port='+port,'--user-data-dir=/tmp/chrome-book2','about:blank'], {stdio:'ignore'});
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getWs(){ for(let i=0;i<60;i++){ try{ const l = await (await fetch('http://127.0.0.1:'+port+'/json')).json(); const p = l.find(t=>t.type==='page'); if(p) return p.webSocketDebuggerUrl; }catch(e){} await sleep(250);} throw new Error('no chrome'); }
(async () => {
  const ws = new WebSocket(await getWs());
  await new Promise(r => ws.onopen = r);
  let id = 0; const pending = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; } };
  const send = (method, params={}) => new Promise(r => { const i = ++id; pending[i] = r; ws.send(JSON.stringify({id:i, method, params})); });
  const ev = async expr => { const r = await send('Runtime.evaluate', {returnByValue: true, expression: expr, awaitPromise: true}); return r.result && r.result.result ? r.result.result.value : JSON.stringify(r); };
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 2, mobile: true});
  await send('Page.navigate', {url: base + '/nl/#news'}); await sleep(1800);
  await ev(`document.getElementById('open-index').click()`); await sleep(600);
  let s = await send('Page.captureScreenshot', {format:'png'});
  fs.writeFileSync('/workspace/preview-bilingual-nl-index-mobile-book.png', Buffer.from(s.result.data, 'base64'));
  // book page bottom arrows
  await send('Page.navigate', {url: base + '/nl/between-doors/'}); await sleep(1800);
  const arrows = await ev(`JSON.stringify([...document.querySelectorAll('.page-nav a')].map(a => [a.getAttribute('href'), a.getAttribute('aria-label')]))`);
  await ev(`document.querySelector('.page-nav a[rel=prev]').scrollIntoView()`); await sleep(400);
  s = await send('Page.captureScreenshot', {format:'png'});
  fs.writeFileSync('/workspace/preview-bilingual-nl-book-bottom-mobile.png', Buffer.from(s.result.data, 'base64'));
  console.log(arrows);
  ws.close(); chrome.kill();
})();
