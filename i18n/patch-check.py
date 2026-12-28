
p='scripts/check-site.mjs'
s=open(p,encoding='utf8').read()
old="""  assert(header && all(header, node => node.tagName === 'a' && attr(node, 'href') === '/between-doors').length >= 2, 'Between Doors missing from the main navigation: ' + url);"""
assert old in s
s=s.replace(old,"""  const bookHref = new URL(url).pathname.startsWith('/nl/') ? '/nl/between-doors/' : '/between-doors';
  assert(header && all(header, node => node.tagName === 'a' && attr(node, 'href') === bookHref).length >= 2, 'Between Doors missing from the main navigation: ' + url);""")
s += r"""
// Bilingual site: every page has the right language, hreflang alternates and an EN / NL switch to the matching page.
{
  const pairs = [
    ['/', '/nl/'], ['/art-floors/', '/nl/art-floors/'], ['/work/inssaei/', '/nl/work/inssaei/'],
    ['/work/the-night-watch-in-wood/', '/nl/work/the-night-watch-in-wood/'], ['/artist/', '/nl/artist/'], ['/manifesto/', '/nl/manifesto/'],
    ['/projects/united-wood-floor-layers/', '/nl/projects/united-wood-floor-layers/'], ['/projects/between-doors/', '/nl/projects/between-doors/'],
    ['/projects/gemikigai/', '/nl/projects/gemikigai/'], ['/contact/', '/nl/contact/'], ['/between-doors/', '/nl/between-doors/'],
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
      assert.deepEqual(links, [en, nl], 'Language switch points to the wrong page: ' + path);
    }
  }
  const fields = async path => {
    const doc = parse(await read(resolve(out, '.' + path)));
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
    assert.equal(all(doc, node => node.tagName === 'script', true).length, 0, 'No scripts on the Between Doors pages: ' + path);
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
"""
open(p,'w',encoding='utf8').write(s)
print('ok')
