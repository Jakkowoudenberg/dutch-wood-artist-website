const { spawn } = require('child_process');
const port = 9470 + Math.floor(Math.random() * 100);
const chrome = spawn('google-chrome', ['--headless=new','--disable-gpu','--hide-scrollbars','--remote-debugging-port='+port,'--user-data-dir=/tmp/chrome-lang-' + port,'about:blank'], {stdio:'ignore'});
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getWs(){ for(let i=0;i<60;i++){ try{ const l = await (await fetch('http://127.0.0.1:'+port+'/json')).json(); const p = l.find(t=>t.type==='page'); if(p) return p.webSocketDebuggerUrl; }catch(e){} await sleep(250);} throw new Error('no chrome'); }
(async () => {
  const ws = new WebSocket(await getWs());
  await new Promise(r => ws.onopen = r);
  let id = 0; const pending = {}; const events = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; } else if (d.method) events.push(d); };
  const send = (method, params={}) => new Promise(r => { const i = ++id; pending[i] = r; ws.send(JSON.stringify({id:i, method, params})); });
  const ev = async expr => { const r = await send('Runtime.evaluate', {returnByValue: true, expression: expr, awaitPromise: true}); return r.result && r.result.result ? r.result.result.value : JSON.stringify(r); };
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Network.enable');
  await send('Emulation.setUserAgentOverride', {userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'});
  await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true});
  const NL = 'http://127.0.0.1:4188', US = 'http://127.0.0.1:4189';
  const state = async () => ev(`location.pathname + location.search + location.hash + ' [' + document.documentElement.lang + '] cookie=' + document.cookie + ' ls=' + (function(){try{return localStorage.getItem('dwa_lang')}catch(e){return '?'}})()`);
  const go = async url => { await send('Page.navigate', {url}); await sleep(1800); };
  const out = [];
  const log = async label => out.push(label + ': ' + await state());
  const click = async sel => {
    const pt = await ev(`(() => { const a = document.querySelector(SEL); const r = a.getBoundingClientRect(); const e = document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return {x:r.left+r.width/2, y:r.top+r.height/2, href:a.getAttribute('href'), hit: e && (e.tagName + '.' + e.className)}; })()`.replace('SEL', JSON.stringify(sel)));
    out.push('  click ' + sel + ' ' + JSON.stringify(pt));
    await send('Input.dispatchMouseEvent', {type:'mousePressed', x: pt.x, y: pt.y, button:'left', clickCount:1});
    await send('Input.dispatchMouseEvent', {type:'mouseReleased', x: pt.x, y: pt.y, button:'left', clickCount:1});
    await sleep(2000);
  };
  const errs = () => events.filter(e => e.method === 'Runtime.exceptionThrown' || (e.method === 'Log.entryAdded' && e.params.entry.level === 'error')).map(e => (e.params.entry ? e.params.entry.text + ' ' + (e.params.entry.url||'') : e.params.exceptionDetails.text).slice(0, 160));

  await send('Network.clearBrowserCookies');
  await go(NL + '/'); await ev(`localStorage.clear()`);
  await go(NL + '/'); await log('NL visitor opens /');
  await go(NL + '/between-doors/'); await log('NL visitor opens /between-doors/');
  await click('.lang-switch a[hreflang="en"]'); await log('NL visitor clicks EN on book page');
  await go(NL + '/'); await log('then opens /');
  await go(NL + '/artist/'); await log('then opens /artist/');
  await click('.lang-switch a[hreflang="nl"]'); await log('clicks NL again');
  await go(NL + '/contact/'); await log('then opens /contact/');

  await send('Network.clearBrowserCookies');
  await go(US + '/'); await ev(`localStorage.clear()`);
  await go(US + '/'); await log('US visitor opens /');
  await go(US + '/between-doors/'); await log('US visitor opens /between-doors/');
  await click('.lang-switch a[hreflang="nl"]'); await log('US visitor clicks NL');
  await go(US + '/'); await log('then opens /');
  await go(US + '/work/inssaei/'); await log('then opens /work/inssaei/');
  await click('.lang-switch a[hreflang="en"]'); await log('clicks EN');
  await go(US + '/'); await log('then opens /');

  await send('Network.clearBrowserCookies');
  await ev(`localStorage.setItem('dwa_lang','nl')`);
  await go(US + '/manifesto/'); await log('cookie cleared, localStorage nl, US opens /manifesto/');
  out.push('console/CSP errors: ' + JSON.stringify(errs()));
  console.log(out.join('\n'));
  ws.close(); chrome.kill();
})();
