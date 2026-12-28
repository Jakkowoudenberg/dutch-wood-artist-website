const { spawn } = require('child_process');
const fs = require('fs');
const port = 9341;
const base = 'http://127.0.0.1:4187';
const chrome = spawn('google-chrome', ['--headless=new','--disable-gpu','--hide-scrollbars','--remote-debugging-port='+port,'--user-data-dir=/tmp/chrome-bilingual','about:blank'], {stdio:'ignore'});
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getWs(){ for(let i=0;i<60;i++){ try{ const l = await (await fetch('http://127.0.0.1:'+port+'/json')).json(); const p = l.find(t=>t.type==='page'); if(p) return p.webSocketDebuggerUrl; }catch(e){} await sleep(250);} throw new Error('no chrome'); }
(async () => {
  const ws = new WebSocket(await getWs());
  await new Promise(r => ws.onopen = r);
  let id = 0; const pending = {}; const events = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; } else if (d.method) events.push(d); };
  const send = (method, params={}) => new Promise(r => { const i = ++id; pending[i] = r; ws.send(JSON.stringify({id:i, method, params})); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  const pages = ['/', '/between-doors/', '/between-doors/thank-you/', '/between-doors/bedankt/', '/nl/', '/nl/between-doors/', '/nl/between-doors/bedankt/', '/nl/artist/', '/nl/manifesto/', '/nl/art-floors/', '/nl/work/inssaei/', '/nl/work/the-night-watch-in-wood/', '/nl/projects/between-doors/', '/nl/projects/gemikigai/', '/nl/projects/united-wood-floor-layers/', '/nl/contact/', '/artist/', '/contact/', '/privacy.html', '/nl/privacy.html'];
  const report = [];
  const allLinks = new Set();
  for (const [width, mobile] of [[1280, false], [390, true]]) {
    await send('Emulation.setDeviceMetricsOverride', {width, height: mobile ? 844 : 900, deviceScaleFactor: 1, mobile});
    for (const p of pages) {
      events.length = 0;
      await send('Page.navigate', {url: base + p});
      await sleep(1800);
      const res = await send('Runtime.evaluate', {returnByValue: true, expression: `(() => {
        const sw = document.querySelector('.lang-switch');
        const links = [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href'));
        const imgs = [...document.images].map(i => ({src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0, loading: i.loading}));
        const arrows = [...document.querySelectorAll('.page-nav .arrow, .footer-controls .arrow')].map(a => ({tag: a.tagName, href: a.getAttribute('href'), label: a.getAttribute('aria-label'), disabled: a.disabled || false}));
        const header = document.querySelector('.site-header');
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
        const swRect = sw ? sw.getBoundingClientRect() : null;
        const headerOverflow = header ? header.scrollWidth > header.clientWidth + 1 : null;
        const form = document.querySelector('form');
        return {lang: document.documentElement.lang, title: document.title, sw: sw ? [...sw.querySelectorAll('a')].map(a => a.getAttribute('href') + (a.hasAttribute('aria-current') ? '*' : '')) : null, swVisible: swRect ? swRect.width > 0 && swRect.right <= window.innerWidth : false, links, imgs, arrows, overflow, headerOverflow, form: form ? {action: form.getAttribute('action'), name: form.getAttribute('name')} : null};
      })()`});
      const v = res.result.result.value;
      const errors = events.filter(e => e.method === 'Runtime.exceptionThrown' || (e.method === 'Log.entryAdded' && ['error'].includes(e.params.entry.level)) || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error')).map(e => JSON.stringify(e.params).slice(0, 200));
      v.links.forEach(h => { if (h.startsWith('/')) allLinks.add(h.split('#')[0] || '/'); });
      const brokenImgs = v.imgs.filter(i => !i.ok && i.loading !== 'lazy').map(i => i.src);
      report.push({width, page: p, lang: v.lang, sw: v.sw, swVisible: v.swVisible, overflow: v.overflow, headerOverflow: v.headerOverflow, arrows: v.arrows, form: v.form, errors, brokenImgs});
    }
  }
  const bad = [];
  for (const h of allLinks) {
    const r = await fetch(base + h, {redirect: 'manual'});
    if (r.status !== 200) bad.push(h + ' ' + r.status);
  }
  console.log(JSON.stringify({report, linksChecked: allLinks.size, badLinks: bad}, null, 1));
  ws.close(); chrome.kill();
})();
