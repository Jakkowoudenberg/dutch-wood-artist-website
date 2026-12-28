
p = 'scripts/build-seo.mjs'
s = open(p, encoding='utf8').read()
def rep(a, b, count=1):
    global s
    n = s.count(a)
    assert n == count, (a, n)
    s = s.replace(a, b)

rep("const pages = JSON.parse(await readFile(resolve(root, 'seo/pages.json'), 'utf8'));",
"""// SITE_LANG=nl builds the Dutch version from i18n/index.nl.html into dist/nl/.
const lang = process.env.SITE_LANG === 'nl' ? 'nl' : 'en';
const nl = lang === 'nl';
const prefix = nl ? '/nl' : '';
const t = (en, dutch) => nl ? dutch : en;
const local = path => path.startsWith('/') && !path.startsWith('//') ? (path === '/' ? prefix + '/' : prefix + path) : path;
const pages = JSON.parse(await readFile(resolve(root, nl ? 'seo/pages.nl.json' : 'seo/pages.json'), 'utf8'));""")
rep("const source = await readFile(resolve(root, 'index.html'), 'utf8');",
    "const source = await readFile(resolve(root, nl ? 'i18n/index.nl.html' : 'index.html'), 'utf8');")
rep("jobTitle: 'Master parquet craftsman and monumental artist',", "jobTitle: t('Master parquet craftsman and monumental artist', 'Meesterparketteur en monumentaal kunstenaar'),")
rep("description: 'Dutch master parquet craftsman and monumental artist, based in Schagen, the Netherlands.',", "description: t('Dutch master parquet craftsman and monumental artist, based in Schagen, the Netherlands.', 'Nederlandse meesterparketteur en monumentaal kunstenaar, gevestigd in Schagen.'),")
rep("inLanguage: 'en', publisher", "inLanguage: lang, publisher")
rep("inLanguage: 'en',\n    isPartOf", "inLanguage: lang,\n    isPartOf")
rep("inLanguage: 'en', author", "inLanguage: lang, author")
rep("name: 'Bespoke art floor commissions', serviceType: 'Commissioned wooden art floors'", "name: t('Bespoke art floor commissions', 'Kunstvloeren op maat'), serviceType: t('Commissioned wooden art floors', 'Houten kunstvloeren in opdracht')")
rep('<meta property="og:locale" content="en_US">', '<meta property="og:locale" content="${nl ? \'nl_NL\' : \'en_US\'}">\n  <meta property="og:locale:alternate" content="${nl ? \'en_US\' : \'nl_NL\'}">')
rep("await rm(out, { recursive: true, force: true });", "if (!nl) await rm(out, { recursive: true, force: true });")
rep("""  title: 'Art Floors & Wood Art | Jakko Woudenberg — Dutch Wood Artist',
  description: 'One-of-a-kind art floors and monumental wood art by Jakko Woudenberg. Bespoke commissions for architects, interior designers and distinctive spaces.',
  image: '/images/og-image.jpg', imageAlt: 'Dutch Wood Artist — monumental artworks in wood'""",
"""  title: t('Art Floors & Wood Art | Jakko Woudenberg — Dutch Wood Artist', 'Kunstvloeren & houtkunst | Jakko Woudenberg — Dutch Wood Artist'),
  description: t('One-of-a-kind art floors and monumental wood art by Jakko Woudenberg. Bespoke commissions for architects, interior designers and distinctive spaces.', 'Unieke kunstvloeren en monumentale houtkunst van Jakko Woudenberg. Opdrachten op maat voor architecten, interieurontwerpers en bijzondere ruimtes.'),
  image: '/images/og-image.jpg', imageAlt: t('Dutch Wood Artist — monumental artworks in wood', 'Dutch Wood Artist — monumentale kunstwerken in hout')""")
rep("const home = {\n  path: '/',", "const home = {\n  path: prefix + '/',")
rep("await writeFile(resolve(out, 'index.html'), serialize(doc));", "await mkdir(resolve(out, '.' + prefix), { recursive: true });\n  await writeFile(resolve(out, '.' + prefix, 'index.html'), serialize(doc));")
rep("""    const path = { artist: '/artist/', commissions: '/art-floors/', news: '/#news', contact: '/contact/' }[chapter] || '/#' + chapter;""",
"""    const path = prefix + ({ artist: '/artist/', commissions: '/art-floors/', news: '/#news', contact: '/contact/' }[chapter] || '/#' + chapter);""")
rep("""<a href="/">Explore the gallery</a><a href="/privacy.html">Privacy</a></nav><p>Jakko Woudenberg · Dutch Wood Artist® · Schagen, The Netherlands</p>""",
"""<a href="${prefix}/">${t('Explore the gallery', 'Ontdek de galerij')}</a><a href="${nl ? '/nl/privacy.html' : '/privacy.html'}">${t('Privacy', 'Privacyverklaring')}</a></nav><p>Jakko Woudenberg · Dutch Wood Artist® · ${t('Schagen, The Netherlands', 'Schagen, Nederland')}</p>""")
rep('aria-label="Explore Dutch Wood Artist"', 'aria-label="${t(\'Explore Dutch Wood Artist\', \'Ontdek Dutch Wood Artist\')}"')
rep('<h2>Photographs</h2><p class="eyebrow">INSSAEI · Krinkels HQ, Breda</p>', '<h2>${t(\'Photographs\', \'Foto’s\')}</h2><p class="eyebrow">${t(\'INSSAEI · Krinkels HQ, Breda\', \'INSSAEI · Hoofdkantoor Krinkels, Breda\')}</p>')
rep("alt=\"INSSAEI at Krinkels, photograph ${n}\"", "alt=\"${t('INSSAEI at Krinkels, photograph ', 'INSSAEI bij Krinkels, foto ')}${n}\"")
rep("""  const related = {
    manifesto: [['/art-floors/#why', 'Why the work exists']],
    artist: [['/manifesto/', 'Read the manifesto']],
    inssaei: [['/art-floors/', 'Explore commissions'], ['/contact/', 'Begin a conversation']],
    nightwatch: [['https://www.thenightwatchinwood.com/', 'Visit the artwork website ↗']],
    commissions: [['/work/inssaei/', 'Explore INSSAEI'], ['/contact/', 'Begin a conversation']],
    uwfl: [['https://app.unitedwoodfloorlayers.com/', 'Explore United Wood Floor Layers ↗']],
  }[page.key] || [];""",
"""  const related = ({
    manifesto: [['/art-floors/#why', t('Why the work exists', 'Waarom het werk bestaat')]],
    artist: [['/manifesto/', t('Read the manifesto', 'Lees het manifest')]],
    inssaei: [['/art-floors/', t('Explore commissions', 'Ontdek de opdrachten')], ['/contact/', t('Begin a conversation', 'Begin een gesprek')]],
    nightwatch: [['https://www.thenightwatchinwood.com/', t('Visit the artwork website ↗', 'Bezoek de website van het kunstwerk ↗')]],
    commissions: [['/work/inssaei/', t('Explore INSSAEI', 'Ontdek INSSAEI')], ['/contact/', t('Begin a conversation', 'Begin een gesprek')]],
    uwfl: [['https://app.unitedwoodfloorlayers.com/', t('Explore United Wood Floor Layers ↗', 'Ontdek United Wood Floor Layers ↗')]],
  }[page.key] || []).map(([href, label]) => [local(href), label]);""")
rep('<html lang="en" class="story-page">', '<html lang="${lang}" class="story-page">')
rep('Skip to the story</a>', "${t('Skip to the story', 'Ga direct naar het verhaal')}</a>")
rep('aria-label="Breadcrumb"><a href="/">Dutch Wood Artist</a>', 'aria-label="${t(\'Breadcrumb\', \'Kruimelpad\')}"><a href="${prefix}/">Dutch Wood Artist</a>')
rep('← Back to the work</a>', "← ${t('Back to the work', 'Terug naar het werk')}</a>")
rep("const css = serialize(find(sourceDoc, node => node.tagName === 'style'));",
    "const css = serialize(find(parse(await readFile(resolve(root, 'index.html'), 'utf8')), node => node.tagName === 'style'));")
open(p, 'w', encoding='utf8').write(s)
print('patched')
