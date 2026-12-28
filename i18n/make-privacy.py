
import os
os.chdir('/workspace/dwa-site-bilingual')
SWITCH_CSS = """
    /* Taalwissel EN / NL */
    .lang-switch{display:inline-flex;align-items:center;gap:5px;font-size:12px;letter-spacing:.08em;color:#736a5d;white-space:nowrap;margin-left:18px}
    .lang-switch a{color:inherit;text-decoration:none;padding:4px 1px}
    .lang-switch a[aria-current]{color:#2c2922;text-decoration:underline;text-decoration-color:#936b40;text-underline-offset:5px}
    .lang-switch span{color:#dcd4c7;margin:0 4px}
"""
def switcher(lang):
    label = 'Language' if lang == 'en' else 'Taal'
    en_cur = ' aria-current="true"' if lang == 'en' else ''
    nl_cur = ' aria-current="true"' if lang == 'nl' else ''
    return (f'<nav class="lang-switch" aria-label="{label}" style="display:inline-flex"><a href="/privacy.html" hreflang="en" lang="en"{en_cur}>EN</a>'
            f'<span aria-hidden="true">/</span><a href="/nl/privacy.html" hreflang="nl" lang="nl"{nl_cur}>NL</a></nav>')

def add(s, lang):
    assert 'lang-switch' not in s
    i = s.index('</style>')
    s = s[:i] + SWITCH_CSS + s[i:]
    marker = '</a>'
    j = s.index('class="back"')
    k = s.index(marker, j) + len(marker)
    return s[:k] + switcher(lang) + s[k:]

en = open('privacy.html', encoding='utf8').read()
open('privacy.html', 'w', encoding='utf8').write(add(en, 'en'))

nl = open('i18n/privacy.nl.html', encoding='utf8').read()
pairs = [
 ('<html lang="en">', '<html lang="nl">'),
 ('<title>Privacy Policy — Dutch Wood Artist</title>', '<title>Privacyverklaring — Dutch Wood Artist</title>'),
 ('← Back to Dutch Wood Artist', '← Terug naar Dutch Wood Artist'),
 ('<h1>Privacy Policy</h1>', '<h1>Privacyverklaring</h1>'),
 ('Last updated: September 2026 · Dutch Wood Artist · KvK 51624842', 'Laatst bijgewerkt: september 2026 · Dutch Wood Artist · KvK 51624842'),
 ('This privacy policy explains how Dutch Wood Artist (operated by Jakko Woudenberg, registered in the Netherlands under KvK number 51624842, based in Schagen) collects, uses, and protects your personal data when you use this website.',
  'Deze privacyverklaring legt uit hoe Dutch Wood Artist (gevoerd door Jakko Woudenberg, in Nederland ingeschreven onder KvK-nummer 51624842, gevestigd in Schagen) je persoonsgegevens verzamelt, gebruikt en beschermt wanneer je deze website gebruikt.'),
 ('<h2>1. Who we are</h2>', '<h2>1. Wie we zijn</h2>'),
 ('Dutch Wood Artist is a sole proprietorship (eenmanszaak) registered in the Netherlands. The owner and data controller is Jakko Woudenberg, reachable through the options on the <a href="/contact/">contact page</a>.',
  'Dutch Wood Artist is een eenmanszaak, ingeschreven in Nederland. De eigenaar en verwerkingsverantwoordelijke is Jakko Woudenberg, bereikbaar via de mogelijkheden op de <a href="/nl/contact/">contactpagina</a>.'),
 ('<h2>2. What data we collect</h2>', '<h2>2. Welke gegevens we verzamelen</h2>'),
 ('You can contact us by phone, WhatsApp or email. We receive the contact details and message you choose to share through that service. This website no longer has a contact form or AI chat.',
  'Je kunt contact met ons opnemen via telefoon, WhatsApp of e-mail. We ontvangen de contactgegevens en het bericht dat je via die dienst wilt delen. Deze website heeft geen contactformulier of AI-chat meer.'),
 ('When your browser requests a page or a font, the hosting and font providers receive technical information needed to deliver it, such as your IP address. No advertising or analytics scripts are installed on this site.',
  'Wanneer je browser een pagina of een lettertype opvraagt, ontvangen de hosting- en lettertypeaanbieders technische informatie die nodig is om die te leveren, zoals je IP-adres. Op deze site zijn geen advertentie- of analysescripts geïnstalleerd.'),
 ('<h2>3. Why we collect your data</h2>', '<h2>3. Waarom we je gegevens verzamelen</h2>'),
 ('We use your contact details to respond to your inquiry. Your data is not used for marketing without your consent or sold to third parties. The communication service you choose processes your message as part of delivering it.',
  'We gebruiken je contactgegevens om op je vraag te reageren. Je gegevens worden niet zonder je toestemming voor marketing gebruikt en niet aan derden verkocht. De communicatiedienst die je kiest, verwerkt je bericht als onderdeel van de bezorging ervan.'),
 ('<h2>4. How long we keep your data</h2>', '<h2>4. Hoe lang we je gegevens bewaren</h2>'),
 ('We retain your contact information for as long as necessary to respond to your inquiry and for up to two years thereafter for administrative purposes. You may request deletion of your data at any time.',
  'We bewaren je contactgegevens zolang dat nodig is om op je vraag te reageren, en daarna maximaal twee jaar voor administratieve doeleinden. Je kunt op elk moment vragen om je gegevens te verwijderen.'),
 ('<h2>5. Where your data is stored</h2>', '<h2>5. Waar je gegevens worden opgeslagen</h2>'),
 ('The website is hosted by Netlify. New inquiries go through your chosen phone, WhatsApp or email service rather than a website form. Messages sent using the former contact form remain in our Netlify account subject to the retention period above.',
  'De website wordt gehost door Netlify. Nieuwe vragen komen binnen via de telefoon-, WhatsApp- of e-maildienst die je kiest, en niet via een formulier op de website. Berichten die via het vroegere contactformulier zijn verstuurd, blijven in ons Netlify-account staan, met de bewaartermijn hierboven.'),
 ('Fonts are loaded from Google Fonts. For information about these providers, see <a href="https://www.netlify.com/privacy/" target="_blank" rel="noopener">Netlify\'s privacy policy</a> and <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google\'s privacy policy</a>.',
  'Lettertypen worden geladen van Google Fonts. Zie voor informatie over deze aanbieders de <a href="https://www.netlify.com/privacy/" target="_blank" rel="noopener">privacyverklaring van Netlify</a> en het <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">privacybeleid van Google</a>.'),
 ('<h2>6. Your rights (GDPR)</h2>', '<h2>6. Je rechten (AVG)</h2>'),
 ('Under the General Data Protection Regulation (GDPR), you have the right to access the personal data we hold about you, request correction or deletion of your data, object to processing, and request data portability. To exercise any of these rights, use the <a href="/contact/">contact page</a>. You also have the right to lodge a complaint with the Dutch Data Protection Authority (Autoriteit Persoonsgegevens) at autoriteitpersoonsgegevens.nl.',
  'Op grond van de Algemene Verordening Gegevensbescherming (AVG) heb je het recht om de persoonsgegevens die we van je hebben in te zien, om correctie of verwijdering van je gegevens te vragen, om bezwaar te maken tegen de verwerking en om overdraagbaarheid van je gegevens te vragen. Gebruik de <a href="/nl/contact/">contactpagina</a> om een van deze rechten uit te oefenen. Je hebt ook het recht om een klacht in te dienen bij de Autoriteit Persoonsgegevens via autoriteitpersoonsgegevens.nl.'),
 ('<h2>7. Cookies</h2>', '<h2>7. Cookies</h2>'),
 ('The current site does not use Google Analytics or set advertising or analytics cookies. External websites and communication services have their own cookie and privacy policies.',
  'De huidige site gebruikt geen Google Analytics en plaatst geen advertentie- of analysecookies. Externe websites en communicatiediensten hebben hun eigen cookie- en privacybeleid.'),
 ('<h2>8. Third-party links</h2>', '<h2>8. Links naar derden</h2>'),
 ('This website contains links to external websites including thenightwatchinwood.com, app.unitedwoodfloorlayers.com, archdaily.com and others. Dutch Wood Artist is not responsible for the privacy practices of these external sites.',
  'Deze website bevat links naar externe websites, waaronder thenightwatchinwood.com, app.unitedwoodfloorlayers.com, archdaily.com en andere. Dutch Wood Artist is niet verantwoordelijk voor het privacybeleid van deze externe sites.'),
 ('<h2>9. Changes to this policy</h2>', '<h2>9. Wijzigingen in deze verklaring</h2>'),
 ('We may update this privacy policy from time to time. The date at the top of this page reflects the most recent revision.',
  'We kunnen deze privacyverklaring van tijd tot tijd bijwerken. De datum bovenaan deze pagina geeft de meest recente versie aan.'),
 ('<h2>10. Contact</h2>', '<h2>10. Contact</h2>'),
 ('For questions about this privacy policy or your personal data, use the options on the <a href="/contact/">contact page</a>.',
  'Gebruik voor vragen over deze privacyverklaring of je persoonsgegevens de mogelijkheden op de <a href="/nl/contact/">contactpagina</a>.'),
 ('<h2 id="business-tools">11. Connected business tools</h2>', '<h2 id="business-tools">11. Gekoppelde zakelijke tools</h2>'),
 ('Dutch Wood Artist uses an authorised Google Drive connection for internal document and project work. It can read, create and update files created through the connection or explicitly selected for it. File names, metadata and contents are processed for the requested task; the connection does not grant access to the entire Drive. These files are not published on this website.',
  'Dutch Wood Artist gebruikt een geautoriseerde Google Drive-koppeling voor intern document- en projectwerk. Die kan bestanden lezen, maken en bijwerken die via de koppeling zijn gemaakt of er uitdrukkelijk voor zijn geselecteerd. Bestandsnamen, metadata en inhoud worden verwerkt voor de gevraagde taak; de koppeling geeft geen toegang tot de hele Drive. Deze bestanden worden niet op deze website gepubliceerd.'),
 ('Selected content may be processed by the configured AI and document services to prepare drafts and carry out requested edits. Google provides file storage and account authorisation. Relevant content may also remain in task history and recovery copies. Access credentials are kept while the connection is active, and working files remain until removed. Disconnecting the account does not automatically erase previously saved files or copies; contact us to request their removal.',
  'Geselecteerde inhoud kan worden verwerkt door de ingestelde AI- en documentdiensten om concepten voor te bereiden en gevraagde bewerkingen uit te voeren. Google verzorgt de bestandsopslag en de autorisatie van het account. Relevante inhoud kan ook bewaard blijven in de taakgeschiedenis en in herstelkopieën. Toegangsgegevens worden bewaard zolang de koppeling actief is, en werkbestanden blijven staan tot ze worden verwijderd. Het ontkoppelen van het account wist eerder opgeslagen bestanden of kopieën niet automatisch; neem contact met ons op om verwijdering aan te vragen.'),
 ('Google user data is not sold or used for advertising. Its use and transfer must comply with the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including Limited Use. Google user data must not be used to train general-purpose AI models; configured services must support these restrictions before processing it.',
  'Google-gebruikersgegevens worden niet verkocht of voor advertenties gebruikt. Het gebruik en de doorgifte ervan moeten voldoen aan het <a href="https://developers.google.com/terms/api-services-user-data-policy">beleid voor gebruikersgegevens van Google API-services</a>, inclusief beperkt gebruik (Limited Use). Google-gebruikersgegevens mogen niet worden gebruikt om algemene AI-modellen te trainen; ingestelde diensten moeten deze beperkingen ondersteunen voordat ze die gegevens verwerken.'),
 ('Account owners can withdraw access through <a href="https://myaccount.google.com/connections">Google Account connections</a>. For questions or data requests, use our <a href="/contact/">contact details</a>.',
  'Accounteigenaren kunnen de toegang intrekken via de <a href="https://myaccount.google.com/connections">koppelingen van hun Google-account</a>. Gebruik voor vragen of verzoeken over gegevens onze <a href="/nl/contact/">contactgegevens</a>.'),
 ('<h2 id="business-use">12. Use of the connection</h2>', '<h2 id="business-use">12. Gebruik van de koppeling</h2>'),
 ('The connection is for authorised internal business use, not public registration. Only use accounts and files you are entitled to process. Review generated drafts and edits before relying on or publishing them. Availability depends on the connected service providers. Access can be ended through the Google Account settings linked above.',
  'De koppeling is bedoeld voor geautoriseerd intern zakelijk gebruik, niet voor openbare registratie. Gebruik alleen accounts en bestanden die je mag verwerken. Controleer gegenereerde concepten en bewerkingen voordat je erop vertrouwt of ze publiceert. De beschikbaarheid hangt af van de gekoppelde dienstverleners. De toegang kan worden beëindigd via de hierboven gelinkte instellingen van het Google-account.'),
 ('<a href="/" class="back">', '<a href="/nl/" class="back">'),
]
for a, b in pairs:
    if a not in nl:
        raise SystemExit('missing ' + a[:80])
    nl = nl.replace(a, b)
nl = add(nl, 'nl')
open('i18n/privacy.nl.html', 'w', encoding='utf8').write(nl)
print('privacy ok')
