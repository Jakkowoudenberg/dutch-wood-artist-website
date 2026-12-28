p = 'assets/gallery.js'
s = open(p, encoding='utf8').read()
nl = "document.documentElement.lang==='nl'"
reps = [
 ("var storyPathsNode=", "var nl=" + nl + ";var storyPathsNode="),
 ("textContent='Chapter '+(current+1)+' of '+chapters.length+': '", "textContent=(nl?'Hoofdstuk ':'Chapter ')+(current+1)+(nl?' van ':' of ')+chapters.length+': '"),
 ("dot.setAttribute('aria-label','Go to '+ch.dataset.label)", "dot.setAttribute('aria-label',(nl?'Ga naar ':'Go to ')+ch.dataset.label)"),
 ("intro.textContent='INSSAEI · Krinkels HQ, Breda'", "intro.textContent=nl?'INSSAEI · Hoofdkantoor Krinkels, Breda':'INSSAEI · Krinkels HQ, Breda'"),
 ("img.src='images/Krinkels_'+n+'_Robbert_Vogtlander.jpg'", "img.src='/images/Krinkels_'+n+'_Robbert_Vogtlander.jpg'"),
 ("img.alt='INSSAEI at Krinkels, photograph '+n", "img.alt=(nl?'INSSAEI bij Krinkels, foto ':'INSSAEI at Krinkels, photograph ')+n"),
 ("relatedButton(related,'why','Why the work exists')", "relatedButton(related,'why',nl?'Waarom het werk bestaat':'Why the work exists')"),
 ("relatedButton(related,'manifesto','Read the manifesto')", "relatedButton(related,'manifesto',nl?'Lees het manifest':'Read the manifesto')"),
 ("relatedButton(related,'inssaei-photos','View all photographs')", "relatedButton(related,'inssaei-photos',nl?'Bekijk alle foto’s':'View all photographs')"),
 ("relatedButton(related,'inssaei','Read the INSSAEI story')", "relatedButton(related,'inssaei',nl?'Lees het verhaal van INSSAEI':'Read the INSSAEI story')"),
 ("relatedButton(related,'contact','Begin a conversation')", "relatedButton(related,'contact',nl?'Begin een gesprek':'Begin a conversation')"),
 ("link.textContent='Explore United Wood Floor Layers ↗'", "link.textContent=nl?'Ontdek United Wood Floor Layers ↗':'Explore United Wood Floor Layers ↗'"),
 ("link.textContent='Visit the artwork website ↗'", "link.textContent=nl?'Bezoek de website van het kunstwerk ↗':'Visit the artwork website ↗'"),
]
for a, b in reps:
    assert s.count(a) == 1, a
    s = s.replace(a, b)
# titles: Dutch reader titles
old = "var tabs={manifesto:'Manifesto'"
assert s.count(old) == 1
s = s.replace(old, "if(nl){titles.manifesto='Manifest';titles.why='Waarom';titles.nightwatch='De Nachtwacht in Hout';titles.artist='De kunstenaar';titles.commissions='Opdrachten';titles.contact='Contact';titles['inssaei-photos']='INSSAEI · Foto’s';}\n    " + old)
# keep language when moving between chapters via hash: nothing needed.
# Language switch keeps the current chapter hash.
anchor = "window.addEventListener('popstate',applyRoute);"
assert s.count(anchor) == 1
s = s.replace(anchor, "document.querySelectorAll('.lang-switch a').forEach(function(link){link.addEventListener('click',function(){if(location.hash)link.href=link.getAttribute('href').split('#')[0]+location.hash;});});\n    " + anchor)
open(p, 'w', encoding='utf8').write(s)
print('ok')
