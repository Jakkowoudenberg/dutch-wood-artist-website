function htmlIncludesMobileBook(header) { return all(header, node => node.tagName === 'a' && (attr(node, 'class') || '').split(/\s+/).includes('mobile-book-link')).length > 0; }
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import { parse } from 'parse5';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'dist');
const origin = 'https://dutchwoodartist.com';
const read = path => readFile(path, 'utf8');
const attr = (node, name) => node.attrs?.find(item => item.name === name)?.value;
function all(node, predicate, includeTemplates = false) {
  return [ ...(predicate(node) ? [node] : []), ...(node.childNodes || []).flatMap(child => all(child, predicate, includeTemplates)), ...(includeTemplates && node.content ? all(node.content, predicate, true) : []) ];
}
const text = node => node.nodeName === '#text' ? node.value : (node.childNodes || []).map(text).join('');
const clean = value => value.replace(/\s+/g, ' ').trim();
const source = parse(await read(resolve(root, 'index.html')));
const sitemap = await read(resolve(out, 'sitemap.xml'));
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
assert.equal(urls.length, 24, 'The gallery, all ten stories and the book page must be in the sitemap, in English and Dutch.');
assert.equal(new Set(urls).size, urls.length, 'Duplicate sitemap URLs.');
const documents = new Map();
const titles = new Set(), descriptions = new Set();
for (const url of urls) {
  assert(url.startsWith(origin + '/') && !url.includes('#') && !url.includes('preview'));
  const path = new URL(url).pathname;
  const html = await read(resolve(out, '.' + path, 'index.html'));
  const doc = parse(html);
  documents.set(path, doc);
  const one = predicate => { const matches = all(doc, predicate); assert.equal(matches.length, 1, url); return matches[0]; };
  const title = text(one(node => node.tagName === 'title'));
  const description = attr(one(node => node.tagName === 'meta' && attr(node, 'name') === 'description'), 'content');
  assert(!titles.has(title) && !descriptions.has(description), 'Search metadata must be unique.');
  titles.add(title); descriptions.add(description);
  assert(title.length > 15 && description.length > 60);
  assert.equal(attr(one(node => node.tagName === 'link' && attr(node, 'rel') === 'canonical'), 'href'), url);
  assert.equal(attr(one(node => node.tagName === 'meta' && attr(node, 'name') === 'robots'), 'content'), 'index,follow,max-image-preview:large');
  one(node => node.tagName === 'h1');
  const ids = all(doc, node => attr(node, 'id')).map(node => attr(node, 'id'));
  assert.equal(new Set(ids).size, ids.length, 'Duplicate rendered IDs: ' + url);
  const schema = JSON.parse(text(one(node => node.tagName === 'script' && attr(node, 'type') === 'application/ld+json')));
  assert.equal(schema['@context'], 'https://schema.org');
  assert(schema['@graph'].some(node => node.url === url && /Page|WebSite/.test(node['@type'])));
  for (const script of all(doc, node => node.tagName === 'script', true)) {
    if (['application/ld+json', 'application/json'].includes(attr(script, 'type'))) continue;
    const src = attr(script, 'src');
    assert(src && (/^\/assets\/gallery\.[a-f0-9]{12}\.js$/.test(src) || src === '/lang.js'), 'Executable scripts must be local external files.');
    assert(!text(script).trim(), 'Inline JavaScript is blocked by the security policy.');
    new Script(await read(resolve(out, '.' + src)));
  }
  assert.equal(all(doc, node => node.attrs?.some(item => /^on/i.test(item.name) || /^javascript:/i.test(item.value)), true).length, 0, 'Inline event handlers and JavaScript URLs are not allowed.');
  if (path !== '/' && path !== '/nl/') {
    assert.equal(all(doc, node => node.tagName === 'template').length, 0, 'Story text must be in the initial HTML.');
    assert(clean(text(one(node => node.tagName === 'article'))).length > 100);
  }
  for (const image of all(doc, node => node.tagName === 'img', true)) {
    const src = attr(image, 'src');
    assert(src.startsWith('/images/'));
    await access(resolve(out, '.' + src));
    assert(attr(image, 'alt'));
    assert(Number(attr(image, 'width')) > 0 && Number(attr(image, 'height')) > 0);
  }
}
for (const [path, doc] of documents) {
  for (const link of all(doc, node => node.tagName === 'a' || (node.tagName === 'link' && attr(node, 'rel') === 'stylesheet'))) {
    const href = attr(link, 'href');
    assert(href, 'A link is missing its destination: ' + path);
    if (!href.startsWith('/') && !href.startsWith('#')) continue;
    const target = new URL(href, origin + path);
    if (target.pathname.startsWith('/assets/') || target.pathname === '/privacy.html' || ['/between-doors', '/between-doors/', '/nl/between-doors', '/nl/between-doors/', '/nl/privacy.html'].includes(target.pathname)) { await access(resolve(out, '.' + target.pathname)); continue; }
    const targetDoc = documents.get(target.pathname);
    assert(targetDoc, 'Unknown internal link: ' + href);
    if (target.hash) assert(all(targetDoc, node => attr(node, 'id') === decodeURIComponent(target.hash.slice(1))).length, 'Missing anchor: ' + href);
  }
}
const home = documents.get('/');
assert.equal(clean(text(all(source, node => node.tagName === 'main')[0])), clean(text(all(home, node => node.tagName === 'main')[0])), 'The gallery copy changed.');
const storyLinks = all(home, node => attr(node, 'data-story'));
assert(storyLinks.length >= 11);
assert(storyLinks.every(node => node.tagName === 'a' && attr(node, 'href').startsWith('/')));
const routeData = JSON.parse(text(all(home, node => attr(node, 'id') === 'story-paths')[0]));
assert.equal(routeData.why, '/art-floors/#why');
assert.equal(routeData['inssaei-photos'], '/work/inssaei/#photographs');
const publicStories = [...documents.entries()].filter(([path]) => path !== '/').map(([, doc]) => clean(text(all(doc, node => node.tagName === 'article')[0])));
const archiveText = all(source, node => node.tagName === 'template').flatMap(template => all(template.content, node => /^(p|h1|h2|h3|figcaption)$/.test(node.tagName || ''))).map(node => clean(text(node))).filter(Boolean);
for (const paragraph of archiveText) assert(publicStories.some(story => story.includes(paragraph)), 'Approved text missing from the public pages: ' + paragraph.slice(0, 90));
const contact = documents.get('/contact/');
assert.deepEqual(all(contact, node => (attr(node, 'class') || '').split(' ').includes('contact-method')).map(node => [clean(text(node)), attr(node, 'href')]), [['Call', 'tel:+31643060097'], ['WhatsApp', 'https://wa.me/31643060097'], ['Send email', 'mailto:info@dutchwoodartist.com']]);
assert(!text(all(contact, node => node.tagName === 'article')[0]).includes('info@'), 'The email address must not be visible.');
const headers = await read(resolve(out, '_headers'));
assert(headers.includes("script-src 'self';") && headers.includes("script-src-attr 'none';") && headers.includes("connect-src 'none';") && headers.includes("form-action 'self';"));
assert(!headers.includes('api.anthropic.com'));
assert(!(await read(resolve(root, 'package-lock.json'))).includes('@anthropic-ai/'));
const redirects = await read(resolve(out, '_redirects'));
for (const name of ['preview', 'preview-gallery', 'success']) {
  await assert.rejects(access(resolve(out, name + '.html')), { code: 'ENOENT' });
  for (const suffix of ['', '.html']) assert(redirects.split('\n').some(line => line.trim().split(/\s+/)[0] === '/' + name + suffix), 'Retired pages need redirects.');
}
await assert.rejects(access(resolve(root, 'netlify/functions/chat.js')), { code: 'ENOENT' });
assert.equal(await read(resolve(out, 'googlef0d31f940bfa34d2.html')), await read(resolve(root, 'googlef0d31f940bfa34d2.html')));
assert((await read(resolve(out, 'robots.txt'))).includes('Sitemap: ' + origin + '/sitemap.xml'));
console.log(`Checked ${urls.length} crawlable pages, ${archiveText.length} preserved text blocks, internal links, image dimensions, schema, security policy, retired features and contact actions.`);
// Between Doors book page: static pages copied by the build, with the approved pre-order form.
for (const path of ['/between-doors/index.html', '/between-doors/bedankt/index.html']) {
  const html = await read(resolve(out, '.' + path));
  const doc = parse(html);
  assert(all(doc, node => node.tagName === 'script', true).every(node => attr(node, 'src') === '/lang.js' || attr(node, 'type') === 'application/ld+json'), 'Only the first-party language script or JSON-LD is allowed on the Between Doors pages.');
  assert.equal(all(doc, node => node.attrs?.some(item => /^on/i.test(item.name) || /^javascript:/i.test(item.value)), true).length, 0, 'Inline event handlers are not allowed.');
  assert(!/preview-bar|preview-bedankt|preview-only|PREVIEW —|nog niet gepubliceerd/i.test(html), 'Preview remnants on ' + path);
  const header = all(doc, node => node.tagName === 'header')[0];
  assert(all(header, node => node.tagName === 'a' && (attr(node, 'href') === '/between-doors/' || attr(node, 'href') === '/between-doors')).length >= 1, 'Between Doors missing from header: ' + path);
  for (const image of all(doc, node => node.tagName === 'img')) await access(resolve(out, '.' + attr(image, 'src')));
}
{
  const doc = parse(await read(resolve(out, 'between-doors/index.html')));
  const forms = all(doc, node => node.tagName === 'form');
  assert.equal(forms.length, 1);
  const form = forms[0];
  assert.equal(attr(form, 'name'), 'between-doors-voorverkoop');
  assert(form.attrs.some(item => item.name === 'data-netlify'));
  assert.equal(attr(form, 'netlify-honeypot'), 'bot-field');
  assert.equal(attr(form, 'action'), '/between-doors/thank-you/');
  assert(all(doc, node => node.tagName === 'img' && /^\/images\/between-doors-cover-en\.(webp|jpg)$/.test(attr(node, 'src') || '')).length === 1);
}
for (const url of urls) {
  const doc = documents.get(new URL(url).pathname);
  const header = all(doc, node => node.tagName === 'header' && (attr(node, 'class') || '').includes('site-header'))[0];
  const path = new URL(url).pathname;
  const bookHref = path === '/' || path === '/nl/' ? '#book' : (path.startsWith('/nl/') ? '/nl/between-doors/' : '/between-doors/');
  assert(header && all(header, node => node.tagName === 'a' && attr(node, 'href') === bookHref).length >= 1, 'Book chapter missing from the main navigation: ' + url);
  assert(!htmlIncludesMobileBook(header), 'Mobile Book link should not sit next to Index: ' + url);
  if (!['/between-doors/', '/nl/between-doors/'].includes(path)) assert.equal(all(doc, node => node.tagName === 'form', true).length, 0, 'Only the Between Doors page accepts form submissions.');
}
console.log('Checked the Between Doors book page, thank-you page and main navigation.');

// Bilingual site: every page has the right language, hreflang alternates and an EN / NL switch to the matching page.
{
  const pairs = [
    ['/', '/nl/'], ['/art-floors/', '/nl/art-floors/'], ['/work/inssaei/', '/nl/work/inssaei/'],
    ['/work/the-night-watch-in-wood/', '/nl/work/the-night-watch-in-wood/'], ['/artist/', '/nl/artist/'], ['/manifesto/', '/nl/manifesto/'],
    ['/projects/united-wood-floor-layers/', '/nl/projects/united-wood-floor-layers/'], ['/projects/between-doors/', '/nl/projects/between-doors/'],
    ['/projects/gemikigai/', '/nl/projects/gemikigai/'], ['/projects/six-human-needs/', '/nl/projects/six-human-needs/'], ['/contact/', '/nl/contact/'], ['/between-doors/', '/nl/between-doors/'],
    ['/between-doors/thank-you/', '/nl/between-doors/bedankt/'], ['/privacy.html', '/nl/privacy.html'],
  ];
  const fileFor = path => path.endsWith('.html') ? resolve(out, '.' + path) : resolve(out, '.' + path, 'index.html');
  for (const [en, nl] of pairs) {
    for (const [path, lang] of [[en, 'en'], [nl, 'nl']]) {
      const html = await read(fileFor(path));
      const doc = parse(html);
      const htmlNode = all(doc, node => node.tagName === 'html')[0];
      assert.equal(attr(htmlNode, 'lang'), lang, 'Wrong html lang: ' + path);
      for (const [code, target] of [['en', en], ['nl', nl], ['x-default', en]]) {
        assert(all(doc, node => node.tagName === 'link' && attr(node, 'rel') === 'alternate' && attr(node, 'hreflang') === code && attr(node, 'href') === origin + target).length === 1, 'Missing hreflang ' + code + ' on ' + path);
      }
      const sw = all(doc, node => (attr(node, 'class') || '').split(' ').includes('lang-switch'));
      assert.equal(sw.length, 1, 'Language switch missing: ' + path);
      const links = all(sw[0], node => node.tagName === 'a').map(node => attr(node, 'href'));
      assert.deepEqual(links, [en + '?lang=en', nl + '?lang=nl'], 'Language switch points to the wrong page: ' + path);
    }
  }
  const fields = async path => {
    const doc = parse(await read(resolve(out, path)));
    const form = all(doc, node => node.tagName === 'form')[0];
    const names = all(form, node => ['input', 'textarea', 'select'].includes(node.tagName)).map(node => attr(node, 'name')).sort();
    return { form, names, doc };
  };
  const enForm = await fields('between-doors/index.html');
  const nlForm = await fields('nl/between-doors/index.html');
  assert.deepEqual(enForm.names, nlForm.names, 'EN and NL pre-order forms must have identical field names.');
  assert.equal(attr(nlForm.form, 'name'), 'between-doors-voorverkoop');
  assert(nlForm.form.attrs.some(item => item.name === 'data-netlify'));
  assert.equal(attr(nlForm.form, 'netlify-honeypot'), 'bot-field');
  assert.equal(attr(nlForm.form, 'action'), '/nl/between-doors/bedankt/');
  const marker = f => attr(all(f.form, node => node.tagName === 'input' && attr(node, 'name') === 'site_taal')[0], 'value');
  assert.equal(marker(enForm), 'EN'); assert.equal(marker(nlForm), 'NL');
  for (const path of ['between-doors/thank-you/index.html', 'between-doors/bedankt/index.html', 'nl/between-doors/index.html', 'nl/between-doors/bedankt/index.html']) {
    const html = await read(resolve(out, path));
    const doc = parse(html);
    assert(all(doc, node => node.tagName === 'script', true).every(node => attr(node, 'src') === '/lang.js' || attr(node, 'type') === 'application/ld+json'), 'Only the first-party language script or JSON-LD is allowed on the Between Doors pages: ' + path);
    for (const image of all(doc, node => node.tagName === 'img')) await access(resolve(out, '.' + attr(image, 'src')));
  }
  for (const [en, nl] of pairs) {
    const doc = parse(await read(fileFor(nl)));
    for (const link of all(doc, node => node.tagName === 'a' && !attr(node, 'hreflang'), true)) {
      const href = attr(link, 'href') || '';
      if (!href.startsWith('/') || href.startsWith('/nl/') || href === '/nl' || href.startsWith('/images/') || href.startsWith('/assets/')) continue;
      assert.fail('Dutch page ' + nl + ' links to an English page: ' + href);
    }
  }
  console.log('Checked the bilingual pages, hreflang alternates, EN / NL switches and matching pre-order forms.');
}
