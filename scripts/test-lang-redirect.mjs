import assert from 'node:assert/strict';
import handler from '../netlify/edge-functions/lang-redirect.ts';

const origin = 'https://dutchwoodartist.com';
function ctx({ country, cookie } = {}) {
  return { geo: country ? { country: { code: country } } : undefined, cookies: { get: name => (name === 'dwa_lang' ? cookie : undefined) } };
}
async function run(path, { method = 'GET', headers = {}, ...c } = {}) {
  const res = await handler(new Request(origin + path, { method, headers }), ctx(c));
  if (!res) return { status: 'pass' };
  return { status: res.status, location: res.headers.get('location'), cookie: res.headers.get('set-cookie') };
}
const results = [];
async function check(name, path, opts, expect) {
  const got = await run(path, opts);
  try { assert.deepEqual(got, expect); results.push('ok   ' + name); }
  catch { results.push('FAIL ' + name + ' got ' + JSON.stringify(got) + ' expected ' + JSON.stringify(expect)); }
}
const to = (location, cookie) => ({ status: 302, location, cookie: cookie ?? null });

await check('NL geo on / -> /nl/', '/', { country: 'NL' }, to('/nl/'));
await check('NL geo on /between-doors/ -> /nl/between-doors/', '/between-doors/', { country: 'NL' }, to('/nl/between-doors/'));
await check('NL geo on /between-doors (no slash)', '/between-doors', { country: 'NL' }, to('/nl/between-doors/'));
await check('NL geo on /artist/ -> /nl/artist/', '/artist/', { country: 'NL' }, to('/nl/artist/'));
await check('NL geo on /privacy.html -> /nl/privacy.html', '/privacy.html', { country: 'NL' }, to('/nl/privacy.html'));
await check('NL geo on EN thank-you -> NL bedankt', '/between-doors/thank-you/', { country: 'NL' }, to('/nl/between-doors/bedankt/'));
await check('NL geo keeps other query', '/work/inssaei/?utm_source=x', { country: 'NL' }, to('/nl/work/inssaei/?utm_source=x'));
await check('US geo on / stays EN', '/', { country: 'US' }, { status: 'pass' });
await check('DE geo on /between-doors/ stays EN', '/between-doors/', { country: 'DE' }, { status: 'pass' });
await check('NL geo on /nl/ stays NL', '/nl/', { country: 'NL' }, { status: 'pass' });
await check('US geo on /nl/ stays NL (shared Dutch link)', '/nl/artist/', { country: 'US' }, { status: 'pass' });
await check('NL visitor chose EN: cookie en on / stays EN', '/', { country: 'NL', cookie: 'en' }, { status: 'pass' });
await check('NL visitor chose EN: cookie en on /between-doors/', '/between-doors/', { country: 'NL', cookie: 'en' }, { status: 'pass' });
await check('US visitor chose NL: cookie nl on / -> /nl/', '/', { country: 'US', cookie: 'nl' }, to('/nl/'));
await check('US visitor chose NL: cookie nl on /artist/', '/artist/', { country: 'US', cookie: 'nl' }, to('/nl/artist/'));
await check('switch EN: ?lang=en on / sets cookie, clean URL', '/?lang=en', { country: 'NL' }, to('/', 'dwa_lang=en; Path=/; Max-Age=31536000; SameSite=Lax; Secure'));
await check('switch NL: ?lang=nl on /nl/between-doors/ sets cookie', '/nl/between-doors/?lang=nl', { country: 'US' }, to('/nl/between-doors/', 'dwa_lang=nl; Path=/; Max-Age=31536000; SameSite=Lax; Secure'));
await check('switch EN keeps hash-less query others', '/artist/?utm=1&lang=en', { country: 'NL' }, to('/artist/?utm=1', 'dwa_lang=en; Path=/; Max-Age=31536000; SameSite=Lax; Secure'));
await check('POST form to /between-doors/ untouched', '/between-doors/', { method: 'POST', country: 'NL' }, { status: 'pass' });
await check('POST form to /nl/between-doors/ untouched', '/nl/between-doors/', { method: 'POST', country: 'NL' }, { status: 'pass' });
await check('POST with ?lang untouched', '/between-doors/?lang=en', { method: 'POST', country: 'NL' }, { status: 'pass' });
await check('Googlebot NL stays on EN', '/', { country: 'NL', headers: { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' } }, { status: 'pass' });
await check('Bingbot NL stays on EN', '/artist/', { country: 'NL', headers: { 'user-agent': 'Mozilla/5.0 (compatible; bingbot/2.0)' } }, { status: 'pass' });
await check('Googlebot with cookie nl not redirected', '/', { country: 'US', cookie: 'nl', headers: { 'user-agent': 'Googlebot/2.1' } }, { status: 'pass' });
await check('assets untouched', '/assets/gallery.b0caeedc6dde.js', { country: 'NL' }, { status: 'pass' });
await check('images untouched', '/images/og-image.jpg', { country: 'NL' }, { status: 'pass' });
await check('sitemap untouched', '/sitemap.xml', { country: 'NL' }, { status: 'pass' });
await check('unknown path untouched', '/does-not-exist/', { country: 'NL' }, { status: 'pass' });
await check('no geo, Accept-Language nl -> NL', '/', { headers: { 'accept-language': 'nl-NL,nl;q=0.9,en;q=0.8' } }, to('/nl/'));
await check('no geo, Accept-Language en -> EN', '/', { headers: { 'accept-language': 'en-US,en;q=0.9' } }, { status: 'pass' });
await check('US geo ignores Accept-Language nl', '/', { country: 'US', headers: { 'accept-language': 'nl-NL' } }, { status: 'pass' });
await check('HEAD NL geo redirects', '/', { method: 'HEAD', country: 'NL' }, to('/nl/'));

console.log(results.join('\n'));
if (results.some(r => r.startsWith('FAIL'))) process.exit(1);
console.log('All ' + results.length + ' edge function checks passed.');
