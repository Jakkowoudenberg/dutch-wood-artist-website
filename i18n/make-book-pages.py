
import re, os, shutil
os.chdir('/workspace/dwa-site-bilingual')

SWITCH_CSS = """
    /* Taalwissel EN / NL */
    .lang-switch{display:inline-flex;align-items:center;gap:5px;font-size:11px;letter-spacing:.08em;color:var(--muted);white-space:nowrap;flex:none}
    .lang-switch a{display:inline-flex;align-items:center;justify-content:center;min-height:40px;min-width:22px;padding:4px 1px}
    .lang-switch a[aria-current]{color:var(--ink);text-decoration:underline;text-decoration-color:var(--gold);text-underline-offset:5px}
    .lang-switch a:hover{color:var(--ink)}
    .lang-switch span{color:var(--line)}
    @media(max-width:760px){.lang-switch{font-size:10px;gap:4px}}
"""

def switcher(lang, en_href, nl_href):
    label = 'Language' if lang == 'en' else 'Taal'
    en_cur = ' aria-current="true"' if lang == 'en' else ''
    nl_cur = ' aria-current="true"' if lang == 'nl' else ''
    return (f'<nav class="lang-switch" aria-label="{label}"><a href="{en_href}" hreflang="en" lang="en"{en_cur}>EN</a>'
            f'<span aria-hidden="true">/</span><a href="{nl_href}" hreflang="nl" lang="nl"{nl_cur}>NL</a></nav>')

def add_switcher(s, lang, en_href, nl_href):
    assert 'lang-switch' not in s
    i = s.rindex('</style>')
    s = s[:i] + SWITCH_CSS + '  ' + s[i:]
    anchor = '<a class="contact-button"'
    assert s.count(anchor) == 1, s.count(anchor)
    return s.replace(anchor, switcher(lang, en_href, nl_href) + anchor)

def apply(s, pairs, name):
    for a, b in pairs:
        n = s.count(a)
        if n == 0:
            if name in ('nl thanks',):
                print('skip', name, a); continue
            raise SystemExit(f'{name}: missing {a!r}')
        s = s.replace(a, b)
    return s

# ---------- English book page (from the approved Dutch page) ----------
src = open('i18n/between-doors/index.html', encoding='utf8').read()
en = [
 ('<html lang="nl" class="story-page">', '<html lang="en" class="story-page">'),
 ('<title>Between Doors — het boek van Jakko Woudenberg | Dutch Wood Artist</title>', '<title>Between Doors — The Book by Jakko Woudenberg | Dutch Wood Artist</title>'),
 ('content="Between Doors, het boek van Jakko Woudenberg: van meesterparketteur naar kunstenaar. Reserveer vrijblijvend een gesigneerd exemplaar voor € 29,95 (excl. verzendkosten)."',
  'content="Between Doors, the book by Jakko Woudenberg: from master parquet layer to artist. Reserve a signed copy without obligation for € 29.95 (excl. shipping)."'),
 ('alt="Omslag van het boek Between Doors van Jakko Woudenberg"', 'alt="Cover of the book Between Doors by Jakko Woudenberg"'),
 ('<p class="eyebrow">Het boek · Voorverkoop</p>', '<p class="eyebrow">The book · Pre-order</p>'),
 ('<p class="subtitle">Van meesterparketteur naar kunstenaar</p>', '<p class="subtitle">From master parquet layer to artist</p>'),
 ('Het persoonlijke verhaal van Jakko Woudenberg: hoe het ambacht van hout, kleur, patroon en legrichting een taal werd om verhalen te vertellen. Met het vijf jaar durende avontuur rond <em>De Nachtwacht in Hout</em>, en alles wat zich onderweg afspeelde.',
  'The personal story of Jakko Woudenberg: how the craft of wood, colour, pattern and laying direction became a language for telling stories. With the five-year adventure of <em>The Night Watch in Wood</em>, and everything that happened along the way.'),
 ('<p class="price">€ 29,95 <small>(excl. verzendkosten)</small></p>', '<p class="price">€ 29.95 <small>(excl. shipping)</small></p>'),
 ('<p class="editions"><strong>Nederlandse</strong> en <strong>Engelse</strong> editie in voorbereiding<br>als gesigneerd exemplaar</p>',
  '<p class="editions"><strong>Dutch</strong> and <strong>English</strong> editions in preparation<br>as signed copies</p>'),
 ('<a class="primary-button" href="#reserveren">Reserveer vrijblijvend</a>', '<a class="primary-button" href="#reserveren">Reserve without obligation</a>'),
 ('<span class="cta-note">Vrijblijvend · geen betaling vooraf</span>', '<span class="cta-note">No obligation · no payment in advance</span>'),
 ('<p class="eyebrow">Over het boek</p>', '<p class="eyebrow">About the book</p>'),
 ('<h2 id="verhaal-titel">Wat er tussen de deuren gebeurt</h2>', '<h2 id="verhaal-titel">What happens between the doors</h2>'),
 ('Jakko Woudenberg is meesterparketteur. De stap naar monumentaal houtkunstenaar kwam niet in één keer, maar geleidelijk. Hetzelfde ambacht — hout, kleur, patroon en legrichting — werd een taal om verhalen te vertellen, om gedachten en vragen zichtbaar te maken en om zichzelf beter te begrijpen. Naast de vraag <em>hoe maak ik dit?</em> kwam de vraag <em>waarom maak ik dit?</em>',
  'Jakko Woudenberg is a master parquet layer. The step towards becoming a monumental wood artist did not happen all at once, but gradually. The same craft — wood, colour, pattern and laying direction — became a language for telling stories, for making thoughts and questions visible, and for understanding himself better. Alongside the question <em>how do I make this?</em> came the question <em>why do I make this?</em>'),
 ('Een belangrijk deel van dat pad is het vijf jaar durende avontuur rond <em>De Nachtwacht in Hout</em>. In <em>Between Doors</em> laat Jakko niet alleen het eindresultaat zien, maar ook het proces erachter: het zoeken, het maken en het doorzetten.',
  'An important part of that path is the five-year adventure of <em>The Night Watch in Wood</em>. In <em>Between Doors</em>, Jakko shows not only the final result, but also the process behind it: the searching, the making and the perseverance.'),
 ('Daar zit de gedachte achter <em>Between Doors</em>: het boek gaat over wat er tussen de deuren gebeurt. Over de weg zelf, en niet alleen over waar die uitkomt.',
  'That is the idea behind <em>Between Doors</em>: the book is about what happens between the doors. About the road itself, and not only about where it leads.'),
 ('Zowel een <strong>Nederlandse</strong> als een <strong>Engelse</strong> editie is in voorbereiding, als gesigneerd exemplaar. Prijs: <strong>€ 29,95 (excl. verzendkosten)</strong>.',
  'Both a <strong>Dutch</strong> and an <strong>English</strong> edition are in preparation, as signed copies. Price: <strong>€ 29.95 (excl. shipping)</strong>.'),
 ('<p class="eyebrow">Between Doors · Voorverkoop</p>', '<p class="eyebrow">Between Doors · Pre-order</p>'),
 ('<h2 class="form-title" id="reserveer-titel">Reserveer een <em>gesigneerd</em> exemplaar.</h2>', '<h2 class="form-title" id="reserveer-titel">Reserve a <em>signed</em> copy.</h2>'),
 ('Vrijblijvende voorverkoop-registratie voor het boek <em>Between Doors</em>.', 'Pre-order registration, without obligation, for the book <em>Between Doors</em>.'),
 ('<h2 id="uitleg-titel">Goed om te weten</h2>', '<h2 id="uitleg-titel">Good to know</h2>'),
 ('<li>Dit is een <strong>vrijblijvende reservering</strong> voor een gesigneerd exemplaar van <em>Between Doors</em>.</li>',
  '<li>This is a <strong>reservation without obligation</strong> for a signed copy of <em>Between Doors</em>.</li>'),
 ('<li><strong>Geen betaling vooraf:</strong> je ontvangt later een factuur met betaallink zodra het boek klaar is.</li>',
  '<li><strong>No payment in advance:</strong> you will receive an invoice with a payment link later, once the book is ready.</li>'),
 ('<li>Je gegevens worden <strong>alleen gebruikt voor <em>Between Doors</em></strong>.</li>',
  '<li>Your details are <strong>only used for <em>Between Doors</em></strong>.</li>'),
 ('<li>Prijs: <strong>€ 29,95 (excl. verzendkosten)</strong>. Je betaalt pas later, via de factuur met betaallink.</li>',
  '<li>Price: <strong>€ 29.95 (excl. shipping)</strong>. You only pay later, via the invoice with the payment link.</li>'),
 ('action="/between-doors/bedankt"', 'action="/between-doors/thank-you/"'),
 ('<input type="hidden" name="form-name" value="between-doors-voorverkoop">',
  '<input type="hidden" name="form-name" value="between-doors-voorverkoop">\n      <input type="hidden" name="site_taal" value="EN">'),
 ('<input type="hidden" name="subject" value="Nieuwe voorverkoop-registratie Between Doors (%{submissionId})">',
  '<input type="hidden" name="subject" value="New Between Doors pre-order registration (%{submissionId})">'),
 ('<label>Niet invullen: <input name="bot-field"', '<label>Do not fill in: <input name="bot-field"'),
 ('<h2>Jouw gegevens</h2>', '<h2>Your details</h2>'),
 ('<span class="req">*</span> Verplicht veld', '<span class="req">*</span> Required field'),
 ('Naam (voor- en achternaam) <span', 'Name (first and last name) <span'),
 ('<label for="email">E-mailadres <span', '<label for="email">Email address <span'),
 ('Adres (straat + huisnummer) <span', 'Address (street + house number) <span'),
 ('<label for="postcode">Postcode <span', '<label for="postcode">Postal code <span'),
 ('<label for="woonplaats">Woonplaats <span', '<label for="woonplaats">City / town <span'),
 ('<label for="land">Land <span', '<label for="land">Country <span'),
 ('autocomplete="country-name" value="Nederland"', 'autocomplete="country-name" value="Netherlands"'),
 ('<legend class="legend">Taal <span', '<legend class="legend">Language <span'),
 ('value="Nederlands" required><span>Nederlands</span>', 'value="Nederlands" required><span>Dutch</span>'),
 ('value="Engels" required><span>Engels</span>', 'value="Engels" required><span>English</span>'),
 ('<label for="aantal_exemplaren">Aantal exemplaren <span', '<label for="aantal_exemplaren">Number of copies <span'),
 ('Naam voor de signatuur <span class="opt">(optioneel)</span>', 'Name for the signature <span class="opt">(optional)</span>'),
 ('Laat leeg als je geen persoonlijke tenaamstelling wilt.', 'Leave empty if you do not want a personal dedication.'),
 ('Vrijblijvende reservering voor een gesigneerd exemplaar. <strong>Geen betaling vooraf</strong>: je ontvangt later een factuur met betaallink zodra het boek klaar is. Je gegevens worden alleen gebruikt voor <em>Between Doors</em>.',
  'Reservation of a signed copy, without obligation. <strong>No payment in advance</strong>: you will receive an invoice with a payment link later, once the book is ready. Your details are only used for <em>Between Doors</em>.'),
 ('<button class="primary-button" type="submit">Vrijblijvend reserveren</button>', '<button class="primary-button" type="submit">Reserve without obligation</button>'),
 ('Meer over hoe gegevens worden behandeld: <a href="/privacy">Privacyverklaring</a>.', 'More about how your details are handled: <a href="/privacy">Privacy Policy</a>.'),
 ('<nav class="page-nav" aria-label="Vorige en volgende pagina">', '<nav class="page-nav" aria-label="Previous and next page">'),
 ('aria-label="Vorige: News"', 'aria-label="Previous: News"'),
 ('aria-label="Volgende: Contact"', 'aria-label="Next: Contact"'),
]
en_page = apply(src, en, 'en book')
en_page = add_switcher(en_page, 'en', '/between-doors/', '/nl/between-doors/')
open('between-doors/index.html', 'w', encoding='utf8').write(en_page)

# ---------- English thank-you page ----------
ty = open('i18n/between-doors/bedankt/index.html', encoding='utf8').read()
ty_pairs = [
 ('<html lang="nl" class="story-page">', '<html lang="en" class="story-page">'),
 ('<link rel="canonical" href="https://dutchwoodartist.com/between-doors/bedankt">', '<link rel="canonical" href="https://dutchwoodartist.com/between-doors/thank-you/">'),
 ('<title>Bedankt voor je reservering — Between Doors | Dutch Wood Artist</title>', '<title>Thank you for your reservation — Between Doors | Dutch Wood Artist</title>'),
 ('content="Bedankt voor je vrijblijvende reservering van een gesigneerd exemplaar van Between Doors."', 'content="Thank you for your reservation, without obligation, of a signed copy of Between Doors."'),
 ('<span aria-current="page">Bedankt</span>', '<span aria-current="page">Thank you</span>'),
 ('<p class="eyebrow">Between Doors · Voorverkoop</p>', '<p class="eyebrow">Between Doors · Pre-order</p>'),
 ('<h1 id="bedankt-titel">Bedankt voor je reservering.</h1>', '<h1 id="bedankt-titel">Thank you for your reservation.</h1>'),
 ('Je vrijblijvende reservering voor een gesigneerd exemplaar van <em>Between Doors</em> is goed ontvangen.', 'Your reservation, without obligation, for a signed copy of <em>Between Doors</em> has been received.'),
 ('Er is <strong>geen betaling vooraf</strong>. Zodra het boek klaar is, ontvang je een factuur met betaallink. Prijs: <strong>€ 29,95 (excl. verzendkosten)</strong>.',
  'There is <strong>no payment in advance</strong>. Once the book is ready, you will receive an invoice with a payment link. Price: <strong>€ 29.95 (excl. shipping)</strong>.'),
 ('Dank je wel dat je dit verhaal — van meesterparketteur naar kunstenaar — wilt volgen.', 'Thank you for following this story — from master parquet layer to artist.'),
 ('<a class="primary-button" href="/between-doors">Terug naar Between Doors</a>', '<a class="primary-button" href="/between-doors/">Back to Between Doors</a>'),
 ('<a class="text-back" href="/">Naar de homepage</a>', '<a class="text-back" href="/">Go to the homepage</a>'),
]
ty_en = apply(ty, ty_pairs, 'en thanks')
ty_en = add_switcher(ty_en, 'en', '/between-doors/thank-you/', '/nl/between-doors/bedankt/')
os.makedirs('between-doors/thank-you', exist_ok=True)
open('between-doors/thank-you/index.html', 'w', encoding='utf8').write(ty_en)
# Old Dutch confirmation URL on the English site keeps serving the English thank-you page (canonical points to /thank-you/).
open('between-doors/bedankt/index.html', 'w', encoding='utf8').write(ty_en)

# ---------- Dutch book pages (approved copy kept) ----------
nl_common = [
 ('href="/#introduction"', 'href="/nl/#introduction"'),
 ('href="/#inssaei"', 'href="/nl/#inssaei"'),
 ('href="/artist/"', 'href="/nl/artist/"'),
 ('href="/art-floors/"', 'href="/nl/art-floors/"'),
 ('href="/#projects"', 'href="/nl/#projects"'),
 ('href="/#news"', 'href="/nl/#news"'),
 ('href="/#contact"', 'href="/nl/#contact"'),
 ('href="/contact/"', 'href="/nl/contact/"'),
 ('href="/between-doors"', 'href="/nl/between-doors/"'),
 ('href="/work/inssaei/"', 'href="/nl/work/inssaei/"'),
 ('href="/work/the-night-watch-in-wood/"', 'href="/nl/work/the-night-watch-in-wood/"'),
 ('href="/manifesto/"', 'href="/nl/manifesto/"'),
 ('href="/projects/between-doors/"', 'href="/nl/projects/between-doors/"'),
 ('href="/privacy"', 'href="/nl/privacy.html"'),
 ('<a href="/">Dutch Wood Artist</a>', '<a href="/nl/">Dutch Wood Artist</a>'),
 ('>Work</a>', '>Werk</a>'),
 ('>The artist</a>', '>De kunstenaar</a>'),
 ('>Commissions</a>', '>Opdrachten</a>'),
 ('>Projects</a>', '>Projecten</a>'),
 ('>News</a>', '>Nieuws</a>'),
 ('>Book</a>', '>Boek</a>'),
 ('>Get in touch</a>', '>Contact</a>'),
 ('<span>Book</span>', '<span>Boek</span>'),
 ('>Explore at your own pace<', '>Ontdek op je eigen tempo<'),
 ('aria-label="Main navigation"', 'aria-label="Hoofdnavigatie"'),
 ('aria-label="Explore Dutch Wood Artist"', 'aria-label="Ontdek Dutch Wood Artist"'),
 ('<small>Artist · Schagen, NL</small>', '<small>Kunstenaar · Schagen, NL</small>'),
 ('aria-label="Dutch Wood Artist®, introduction"', 'aria-label="Dutch Wood Artist®, introductie"'),
 ('Schagen, The Netherlands</p>', 'Schagen, Nederland</p>'),
 ('>The Night Watch in Wood</a>', '>De Nachtwacht in Hout</a>'),
 ('>Manifesto</a>', '>Manifest</a>'),
 ('>Art floor commissions</a>', '>Opdrachten voor kunstvloeren</a>'),
 ('>Privacy</a>', '>Privacyverklaring</a>'),
]
nb = open('i18n/between-doors/index.html', encoding='utf8').read()
nb = apply(nb, nl_common + [
 ('aria-label="Vorige: News"', 'aria-label="Vorige: Nieuws"'),
 ('aria-label="Volgende: Contact"', 'aria-label="Volgende: Contact"'),
 ('<input type="hidden" name="form-name" value="between-doors-voorverkoop">',
  '<input type="hidden" name="form-name" value="between-doors-voorverkoop">\n      <input type="hidden" name="site_taal" value="NL">'),
 ('<link rel="canonical" href="https://dutchwoodartist.com/between-doors">', '<link rel="canonical" href="https://dutchwoodartist.com/nl/between-doors/">'),
], 'nl book')
nb = nb.replace('href="/between-doors">Terug', 'x')
nb = add_switcher(nb, 'nl', '/between-doors/', '/nl/between-doors/')
os.makedirs('i18n/nl/between-doors/bedankt', exist_ok=True)
open('i18n/nl/between-doors/index.html', 'w', encoding='utf8').write(nb)

nt = open('i18n/between-doors/bedankt/index.html', encoding='utf8').read()
nt = apply(nt, nl_common + [
 ('<link rel="canonical" href="https://dutchwoodartist.com/between-doors/bedankt">', '<link rel="canonical" href="https://dutchwoodartist.com/nl/between-doors/bedankt/">'),
 ('<a class="primary-button" href="/between-doors">Terug naar Between Doors</a>', '<a class="primary-button" href="/nl/between-doors/">Terug naar Between Doors</a>'),
 ('<a class="text-back" href="/">Naar de homepage</a>', '<a class="text-back" href="/nl/">Naar de homepage</a>'),
 ('<a href="/between-doors">Between Doors</a>', '<a href="/nl/between-doors/">Between Doors</a>'),
], 'nl thanks')
nt = add_switcher(nt, 'nl', '/between-doors/thank-you/', '/nl/between-doors/bedankt/')
open('i18n/nl/between-doors/bedankt/index.html', 'w', encoding='utf8').write(nt)
print('book pages written')
