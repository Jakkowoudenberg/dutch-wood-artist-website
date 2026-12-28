// Language entry for dutchwoodartist.com (Netlify Edge Function).
// - Visitors from the Netherlands get the Dutch version (/nl/...), everyone else English.
// - A manual choice via the EN / NL switch (?lang=en|nl) is stored in the cookie "dwa_lang"
//   and always wins over geo detection.
// - Never touches POST (Netlify Forms), static assets, or search engine bots.

type GeoContext = {
  geo?: { country?: { code?: string } };
  cookies?: { get(name: string): string | undefined };
};

const COOKIE = 'dwa_lang';
const BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|quora link preview|pinterest|vkshare|whatsapp|telegrambot|preview|lighthouse|chrome-lighthouse|headlesschrome|inspectiontool|google-inspectiontool|apis-google|mediapartners|feedfetcher|validator/i;

// English path -> Dutch path
const PAIRS: [string, string][] = [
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
  ['/between-doors/bedankt/', '/nl/between-doors/bedankt/'],
  ['/privacy.html', '/nl/privacy.html'],
  ['/privacy', '/nl/privacy.html'],
  ['/privacy/', '/nl/privacy.html'],
];

function normalise(pathname: string): string {
  if (pathname === '/nl') return '/nl/';
  if (/\.[a-z0-9]+$/i.test(pathname)) return pathname;
  return pathname.endsWith('/') ? pathname : pathname + '/';
}

function dutchFor(pathname: string): string | null {
  const p = normalise(pathname);
  const hit = PAIRS.find(([en]) => en === p);
  return hit ? hit[1] : null;
}

function isDutchPath(pathname: string): boolean {
  return pathname === '/nl' || pathname.startsWith('/nl/');
}

function cookieHeader(lang: string): string {
  return COOKIE + '=' + lang + '; Path=/; Max-Age=31536000; SameSite=Lax; Secure';
}

function redirect(location: string, cookie?: string): Response {
  const headers = new Headers({ Location: location, 'Cache-Control': 'private, no-store', Vary: 'Cookie' });
  if (cookie) headers.append('Set-Cookie', cookie);
  return new Response(null, { status: 302, headers });
}

export default async function handler(request: Request, context: GeoContext): Promise<Response | void> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return;

  const url = new URL(request.url);
  const path = url.pathname;
  const dutch = dutchFor(path);
  // Only HTML pages of the English site take part (plus ?lang switches on Dutch pages).
  const langParam = url.searchParams.get('lang');
  const wantsSwitch = langParam === 'en' || langParam === 'nl';
  if (!dutch && !(wantsSwitch && isDutchPath(path))) return;

  // Manual choice: store it and continue to the clean URL.
  if (wantsSwitch) {
    url.searchParams.delete('lang');
    return redirect(url.pathname + (url.search || ''), cookieHeader(langParam as string));
  }

  if (!dutch || isDutchPath(path)) return;

  const ua = request.headers.get('user-agent') || '';
  if (BOT.test(ua)) return;

  const choice = context.cookies?.get(COOKIE);
  if (choice === 'en') return;
  let toDutch = choice === 'nl';
  if (choice !== 'nl') {
    const country = context.geo?.country?.code;
    if (country) toDutch = country.toUpperCase() === 'NL';
    else {
      const accept = (request.headers.get('accept-language') || '').trim().toLowerCase();
      toDutch = accept.startsWith('nl');
    }
  }
  if (!toDutch) return;
  return redirect(dutch + (url.search || ''));
}
