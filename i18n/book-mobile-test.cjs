const { spawn } = require('child_process');
const port = 9351 + Math.floor(Math.random()*200);
const base = process.argv[2] || 'http://127.0.0.1:4187';
const chrome = spawn('google-chrome', ['--headless=new','--disable-gpu','--hide-scrollbars','--remote-debugging-port='+port,'--user-data-dir=/tmp/chrome-book-' + port + '-' + Date.now(),'about:blank'], {stdio:'ignore'});
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getWs(){ for(let i=0;i<60;i++){ try{ const l = await (await fetch('http://127.0.0.1:'+port+'/json')).json(); const p = l.find(t=>t.type==='page'); if(p) return p.webSocketDebuggerUrl; }catch(e){} await sleep(250);} throw new Error('no chrome'); }
(async () => {
  const ws = new WebSocket(await getWs());
  await new Promise(r => ws.onopen = r);
  let id = 0; const pending = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; } };
  const send = (method, params={}) => new Promise(r => { const i = ++id; pending[i] = r; ws.send(JSON.stringify({id:i, method, params})); });
  const ev = async expr => { const r = await send('Runtime.evaluate', {returnByValue: true, expression: expr, awaitPromise: true}); return r.result && r.result.result ? r.result.result.value : JSON.stringify(r); };
  await send('Page.enable'); await send('Runtime.enable');
  const out = [];
  async function tap(x, y) {
    await send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y}]});
    await send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  }
  for (const width of (process.argv[3] ? process.argv[3].split(',').map(Number) : [390, 360])) {
    for (const home of ['/', '/nl/']) {
      for (const mode of ['header', 'index']) {
        await send('Emulation.setDeviceMetricsOverride', {width, height: 844, deviceScaleFactor: 2, mobile: width < 900});
        await send('Emulation.setTouchEmulationEnabled', {enabled: true});
        await send('Page.navigate', {url: base + home + '#news'});
        await sleep(1800);
        const before = await ev(`location.pathname + location.hash + ' | ' + document.getElementById('chapter-name').textContent`);
        let info;
        if (mode === 'header') {
          info = await ev(`(() => { const a = [...document.querySelectorAll('.mobile-book-link, .nav-book')].find(x => x.getBoundingClientRect().width > 0); const r = a.getBoundingClientRect(); const cx = r.left + r.width/2, cy = r.top + r.height/2; const el = document.elementFromPoint(cx, cy); return {x: cx, y: cy, href: a.getAttribute('href'), display: getComputedStyle(a).display, hit: el ? (el.tagName + '.' + el.className + ' ' + (el.textContent||'').trim().slice(0,20)) : null, rect: [r.left, r.top, r.width, r.height]}; })()`);
          if (info && info.x !== undefined) await tap(info.x, info.y);
        } else {
          await ev(`document.getElementById('open-index').click()`);
          await sleep(500);
          info = await ev(`(() => { const items = [...document.querySelectorAll('#index-list > *')].map(b => b.tagName + ':' + b.textContent.trim() + ':' + (b.getAttribute('href')||'')); const book = [...document.querySelectorAll('#index-dialog a, #index-dialog button')].find(b => /^(book|boek)$/i.test(b.textContent.trim()) || /between-doors/.test(b.getAttribute('href')||'')); if (!book) return {items, book: null}; const r = book.getBoundingClientRect(); const cx = r.left + r.width/2, cy = r.top + r.height/2; const el = document.elementFromPoint(cx, cy); return {items, book: book.outerHTML.slice(0,200), x: cx, y: cy, hit: el ? el.tagName + '.' + el.className : null}; })()`);
          if (info.book) if (info && info.x !== undefined) await tap(info.x, info.y);
        }
        await sleep(1800);
        const after = await ev(`location.pathname + location.hash + ' | ' + (document.getElementById('chapter-name')||{}).textContent + ' | ' + document.title`);
        out.push({width, home, mode, before, info, after});
      }
    }
  }
  console.log(JSON.stringify(out, null, 1));
  ws.close(); chrome.kill();
})();
