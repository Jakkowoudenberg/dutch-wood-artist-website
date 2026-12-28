css = """
    /* Taalwissel EN / NL */
    .lang-switch{display:inline-flex;align-items:center;gap:5px;font-size:11px;letter-spacing:.08em;color:var(--muted);white-space:nowrap;flex:none}
    .lang-switch a{display:inline-flex;align-items:center;justify-content:center;min-height:40px;min-width:22px;padding:4px 1px}
    .lang-switch a[aria-current]{color:var(--ink);text-decoration:underline;text-decoration-color:var(--gold);text-underline-offset:5px}
    .lang-switch a:hover{color:var(--ink)}
    .lang-switch span{color:var(--line)}
    @media(max-width:760px),(max-width:900px) and (orientation:portrait){.lang-switch{font-size:10px;gap:4px}}
    @media(max-width:480px){body:not(.story-page) .lang-switch{gap:3px}}
"""
sw_en = '<nav class="lang-switch" aria-label="Language"><a href="/" hreflang="en" lang="en" aria-current="true">EN</a><span aria-hidden="true">/</span><a href="/nl/" hreflang="nl" lang="nl">NL</a></nav>'
sw_nl = '<nav class="lang-switch" aria-label="Taal"><a href="/" hreflang="en" lang="en">EN</a><span aria-hidden="true">/</span><a href="/nl/" hreflang="nl" lang="nl" aria-current="true">NL</a></nav>'
for p, sw in [('index.html', sw_en), ('i18n/index.nl.html', sw_nl)]:
    s = open(p, encoding='utf8').read()
    assert 'lang-switch' not in s
    i = s.index('</style>')
    s = s[:i] + css + '  ' + s[i:]
    anchor = '<a class="contact-button"'
    assert s.count(anchor) == 1
    s = s.replace(anchor, sw + anchor)
    open(p, 'w', encoding='utf8').write(s)
    print(p, 'ok')
