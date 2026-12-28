const { spawn } = require('child_process');
const fs = require('fs');
const port = 9342;
const base = 'http://127.0.0.1:4187';
const chrome = spawn('google-chrome', ['--headless=new','--disable-gpu','--hide-scrollbars','--remote-debugging-port='+port,'--user-data-dir=/tmp/chrome-bilingual2','about:blank'], {stdio:'ignore'});
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getWs(){ for(let i=0;i<60;i++){ try{ const l = await (await fetch('http://127.0.0.1:'+port+'/json')).json(); const p = l.find(t=>t.type==='page'); if(p) return p.webSocketDebuggerUrl; }catch(e){} await sleep(250);} throw new Error('no chrome'); }
(async () => {
  const ws = new WebSocket(await getWs());
  await new Promise(r => ws.onopen = r);
  let id = 0; const pending = {}; const events = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; } else if (d.method) events.push(d); };
  const send = (method, params={}) => new Promise(r => { const i = ++id; pending[i] = r; ws.send(JSON.stringify({id:i, method, params})); });
  const ev = async expr => (await send('Runtime.evaluate', {returnByValue: true, expression: expr, awaitPromise: true})).result.result.value;
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  const out = [];
  async function shot(path, width, mobile, file, full=false) {
    await send('Emulation.setDeviceMetricsOverride', {width, height: mobile ? 844 : 900, deviceScaleFactor: 1, mobile});
    events.length = 0;
    await send('Page.navigate', {url: base + path});
    await sleep(2200);
    const params = {format: 'png'};
    if (full) { const m = await send('Page.getLayoutMetrics'); params.captureBeyondViewport = true; params.clip = {x: 0, y: 0, width, height: Math.min(m.result.cssContentSize.height, 6000), scale: 1}; }
    const s = await send('Page.captureScreenshot', params);
    fs.writeFileSync(file, Buffer.from(s.result.data, 'base64'));
  }
  await shot('/between-doors/', 1280, false, '/workspace/preview-bilingual-en-between-doors-desktop.png');
  await shot('/between-doors/', 390, true, '/workspace/preview-bilingual-en-between-doors-mobile.png');
  await shot('/nl/', 1280, false, '/workspace/preview-bilingual-nl-home-desktop.png');
  await shot('/nl/', 390, true, '/workspace/preview-bilingual-nl-home-mobile.png');
  await shot('/nl/between-doors/', 1280, false, '/workspace/preview-bilingual-nl-between-doors-desktop.png');
  await shot('/nl/between-doors/', 390, true, '/workspace/preview-bilingual-nl-between-doors-mobile.png');
  await shot('/', 390, true, '/workspace/preview-bilingual-en-home-mobile.png');
  await shot('/nl/between-doors/', 1280, false, '/workspace/preview-bilingual-nl-between-doors-full.png', true);
  await shot('/between-doors/', 1280, false, '/workspace/preview-bilingual-en-between-doors-full.png', true);

  // Interaction checks on NL homepage
  for (const [path, lang] of [['/nl/', 'nl'], ['/', 'en']]) {
    await send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 900, deviceScaleFactor: 1, mobile: false});
    events.length = 0;
    await send('Page.navigate', {url: base + path}); await sleep(2000);
    const r1 = await ev(`(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      document.getElementById('next').click(); await sleep(1200);
      const chapter = document.getElementById('chapter-name').textContent + ' | ' + location.hash + ' | ' + document.getElementById('chapter-status').textContent;
      document.getElementById('open-index').click(); await sleep(300);
      const index = [...document.querySelectorAll('#index-list button')].map(b => b.textContent).join(', ');
      document.getElementById('close-index').click(); await sleep(300);
      const story = document.querySelector('[data-story="manifesto"]'); story.click(); await sleep(600);
      const readerTitle = document.getElementById('reader-title').textContent;
      const related = [...document.querySelectorAll('#reader-content .reader-related a')].map(a => a.textContent + ' -> ' + a.getAttribute('href')).join('; ');
      document.getElementById('close-reader').click(); await sleep(500);
      location.hash = '#inssaei/read/inssaei-photos'; await sleep(1200);
      const photos = [...document.querySelectorAll('#reader-content img')].map(i => i.getAttribute('src') + ':' + i.naturalWidth + ':' + i.alt);
      const photoTitle = document.getElementById('reader-title').textContent;
      const dots = [...document.querySelectorAll('.chapter-dot')].map(d => d.getAttribute('aria-label')).join(', ');
      const sw = [...document.querySelectorAll('.lang-switch a')].map(a => a.getAttribute('href'));
      return {chapter, index, readerTitle, related, photoTitle, photos, dots, sw, hash: location.hash};
    })()`);
    const errors = events.filter(e => e.method === 'Runtime.exceptionThrown' || (e.method === 'Log.entryAdded' && e.params.entry.level === 'error')).map(e => JSON.stringify(e.params).slice(0, 250));
    out.push({path, ...r1, errors});
    // click language switch
    const target = lang === 'nl' ? '.lang-switch a[hreflang="en"]' : '.lang-switch a[hreflang="nl"]';
    await ev(`document.querySelector('` + target + `').click()`);
    await sleep(1800);
    out.push({afterSwitchFrom: path, url: await ev('location.pathname + location.hash'), lang: await ev('document.documentElement.lang'), chapter: await ev("document.getElementById('chapter-name').textContent")});
  }
  console.log(JSON.stringify(out, null, 1));
  ws.close(); chrome.kill();
})();
