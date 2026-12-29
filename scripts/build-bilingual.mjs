import { readFile, writeFile, mkdir, cp } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Adds the Dutch book pages, the Dutch privacy page, hreflang alternates and
// language-switch targets, and writes one sitemap with both languages.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'dist');
const origin = 'https://dutchwoodartist.com';

await cp(resolve(root, 'i18n/nl/between-doors'), resolve(out, 'nl/between-doors'), { recursive: true });
await mkdir(resolve(out, 'nl'), { recursive: true });
await cp(resolve(root, 'i18n/privacy.nl.html'), resolve(out, 'nl/privacy.html'));

// English path -> Dutch path
const pairs = [
  ['/', '/nl/'],
  ['/art-floors/', '/nl/art-floors/'],
  ['/work/inssaei/', '/nl/work/inssaei/'],
  ['/work/the-night-watch-in-wood/', '/nl/work/the-night-watch-in-wood/'],
  ['/artist/', '/nl/artist/'],
  ['/manifesto/', '/nl/manifesto/'],
  ['/projects/united-wood-floor-layers/', '/nl/projects/united-wood-floor-layers/'],
  ['/projects/between-doors/', '/nl/projects/between-doors/'],
  ['/projects/gemikigai/', '/nl/projects/gemikigai/'],
  ['/projects/six-human-needs/', '/nl/projects/six-human-needs/'],
  ['/contact/', '/nl/contact/'],
  ['/between-doors/', '/nl/between-doors/'],
  ['/between-doors/thank-you/', '/nl/between-doors/bedankt/'],
  ['/privacy.html', '/nl/privacy.html'],
];
const fileFor = path => path.endsWith('.html') ? resolve(out, '.' + path) : resolve(out, '.' + path, 'index.html');

function alternates(en, nl) {
  return `<link rel="alternate" hreflang="en" href="${origin + en}">\n  <link rel="alternate" hreflang="nl" href="${origin + nl}">\n  <link rel="alternate" hreflang="x-default" href="${origin + en}">`;
}
function setSwitch(html, en, nl, file) {
  const block = html.match(/<nav class="lang-switch"[\s\S]*?<\/nav>/);
  if (!block) throw new Error('Language switch missing: ' + file);
  let nav = block[0];
  nav = nav.replace(/(<a href=")[^"]*("[^>]*hreflang="en")/, `$1${en}?lang=en$2`);
  nav = nav.replace(/(<a href=")[^"]*("[^>]*hreflang="nl")/, `$1${nl}?lang=nl$2`);
  return html.replace(block[0], nav);
}
for (const [en, nl] of pairs) {
  for (const [path, lang] of [[en, 'en'], [nl, 'nl']]) {
    const file = fileFor(path);
    let html = await readFile(file, 'utf8');
    if (!html.includes('hreflang="en" href="' + origin)) {
      if (!html.includes('</head>')) throw new Error('No head: ' + path);
      html = html.replace('</head>', '  ' + alternates(en, nl) + '\n</head>');
    }
    html = setSwitch(html, en, nl, path);
    if (lang === 'nl' && !/<html lang="nl"/.test(html)) throw new Error('Wrong lang on ' + path);
    if (lang === 'en' && !/<html lang="en"/.test(html)) throw new Error('Wrong lang on ' + path);
    await writeFile(file, html);
  }
}
// The former Dutch confirmation URL on the English site serves the English thank-you page.
{
  const file = resolve(out, 'between-doors/bedankt/index.html');
  let html = await readFile(file, 'utf8');
  if (!html.includes('hreflang="en" href="' + origin)) html = html.replace('</head>', '  ' + alternates('/between-doors/thank-you/', '/nl/between-doors/bedankt/') + '\n</head>');
  html = setSwitch(html, '/between-doors/thank-you/', '/nl/between-doors/bedankt/', 'bedankt');
  await writeFile(file, html);
}

const sitemapPairs = pairs.filter(([en]) => !['/privacy.html', '/between-doors/thank-you/'].includes(en));
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${sitemapPairs.flatMap(([en, nl]) => [en, nl].map(path => `  <url><loc>${origin + path}</loc><xhtml:link rel="alternate" hreflang="en" href="${origin + en}"/><xhtml:link rel="alternate" hreflang="nl" href="${origin + nl}"/></url>`)).join('\n')}\n</urlset>\n`;
await writeFile(resolve(out, 'sitemap.xml'), sitemap);

let llms = await readFile(resolve(out, 'llms.txt'), 'utf8');
if (!llms.includes('/nl/')) {
  llms += `\n## Nederlands\n\n- [Nederlandse versie](${origin}/nl/): De volledige website in het Nederlands, met dezelfde pagina's als de Engelse versie.\n- [Between Doors — het boek](${origin}/nl/between-doors/): Het boek van Jakko Woudenberg, van meesterparketteur naar kunstenaar.\n\n## English\n\n- [Between Doors — the book](${origin}/between-doors/): The book by Jakko Woudenberg, from master parquet layer to artist.\n`;
  await writeFile(resolve(out, 'llms.txt'), llms);
}
console.log('Added the Dutch book and privacy pages, hreflang alternates and language switch targets.');

// First-party language memory (cookie + localStorage) for the EN / NL switch.
await cp(resolve(root, 'lang.js'), resolve(out, 'lang.js'));
{
  const { readdir } = await import('node:fs/promises');
  async function* htmlFiles(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = resolve(dir, entry.name);
      if (entry.isDirectory()) yield* htmlFiles(full);
      else if (entry.name.endsWith('.html')) yield full;
    }
  }
  const assetFiles = await readdir(resolve(out, 'assets'));
  const hashedSiteCss = '/assets/' + assetFiles.find(f => /^site\.[a-f0-9]+\.css$/.test(f));
  const hashedStoryCss = '/assets/' + assetFiles.find(f => /^story\.[a-f0-9]+\.css$/.test(f));
  for await (const file of htmlFiles(out)) {
    let html = await readFile(file, 'utf8');
    let changed = false;
    if (html.includes('href="/assets/site.css"')) { html = html.replaceAll('href="/assets/site.css"', 'href="' + hashedSiteCss + '"'); changed = true; }
    if (html.includes('href="/assets/story.css"')) { html = html.replaceAll('href="/assets/story.css"', 'href="' + hashedStoryCss + '"'); changed = true; }
    if (!html.includes('src="/lang.js"') && html.includes('</body>')) { html = html.replace('</body>', '<script src="/lang.js" defer></script></body>'); changed = true; }
    if (changed) await writeFile(file, html);
  }
}
