(function(){
  'use strict';
  var gallery=document.getElementById('gallery'),chapters=Array.from(gallery.querySelectorAll('.chapter'));
  var reader=document.getElementById('reader'),readerScroll=document.getElementById('reader-scroll'),readerContent=document.getElementById('reader-content');
  var indexDialog=document.getElementById('index-dialog'),archive=document.getElementById('original-stories').content;
  var current=0,currentStory=null,readerPushed=false,skipCloseHistory=false,opener=null,scrollTimer,programmaticUntil=0;
  var positions=new Map(),reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)'),mobileQuery=window.matchMedia('(max-width: 900px)');
  var nl=document.documentElement.lang==='nl';
  var titles={
    manifesto:'Manifesto',
    why:'Why',
    inssaei:'INSSAEI',
    nightwatch:'The Night Watch in Wood',
    artist:'The artist',
    commissions:'Commissions',
    uwfl:'United Wood Floor Layers',
    gemikigai:'Gemikigai®',
    'between-doors':'Between Doors — the installation',
    'six-human-needs':'Six Human Needs',
    contact:'Get in touch',
    'inssaei-photos':'INSSAEI · Photographs'
  };
  if(nl){
    titles.manifesto='Manifest';
    titles.why='Waarom';
    titles.nightwatch='De Nachtwacht in Hout';
    titles.artist='De kunstenaar';
    titles.commissions='Opdrachten';
    titles['between-doors']='Between Doors — de installatie';
    titles.contact='Contact';
    titles['inssaei-photos']='INSSAEI · Foto’s';
  }
  var tabs={manifesto:'Manifesto',why:'Why',artist:'The Artist',commissions:'Commissions',uwfl:'UWFL project',gemikigai:'Gemikigai','between-doors':'Between Doors','six-human-needs':'Six Human Needs',contact:'Contact'};
  var storyPathsNode=document.getElementById('story-paths'),storyPaths=storyPathsNode?JSON.parse(storyPathsNode.textContent):{};
  var storyNodes={};
  Object.keys(tabs).forEach(function(key){var source=archive.querySelector('[data-tab="'+tabs[key]+'"] .col');storyNodes[key]=source?Array.from(source.childNodes):[];});
  var works=archive.querySelector('[data-tab="Works"] .col'),nodes=Array.from(works.children),figureCount=0,split=nodes.findIndex(function(node){if(node.tagName==='FIGURE')figureCount++;return figureCount===2;});
  storyNodes.nightwatch=nodes.slice(1,split);storyNodes.inssaei=nodes.slice(split);
  function baseHash(){return '#'+chapters[current].id;}
  function setState(i){
    current=Math.max(0,Math.min(chapters.length-1,i));
    document.body.dataset.firstChapter=current===0?'true':'false';
    var vertical=mobileQuery.matches;
    chapters.forEach(function(ch,j){ch.inert=vertical?false:j!==current;});
    document.getElementById('chapter-count').textContent=String(current+1).padStart(2,'0')+' / '+String(chapters.length).padStart(2,'0');
    document.getElementById('chapter-name').textContent=chapters[current].dataset.label;
    document.getElementById('previous').disabled=current===0;
    document.getElementById('next').disabled=current===chapters.length-1;
    document.querySelectorAll('.chapter-dot').forEach(function(dot,j){if(j===current)dot.setAttribute('aria-current','page');else dot.removeAttribute('aria-current');});
    document.querySelectorAll('#index-list button').forEach(function(btn,j){if(j===current)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');});
    document.querySelectorAll('.nav-link, .contact-button').forEach(function(link){
      if(link.dataset.group&&link.dataset.group===chapters[current].dataset.group)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    document.getElementById('chapter-status').textContent=(nl?'Hoofdstuk ':'Chapter ')+(current+1)+(nl?' van ':' of ')+chapters.length+': '+chapters[current].dataset.label;
  }
  function navigate(i,push,smooth){
    i=Math.max(0,Math.min(chapters.length-1,i));setState(i);programmaticUntil=Date.now()+900;
    if(mobileQuery.matches){
      if(i>0||smooth)chapters[i].scrollIntoView({behavior:smooth&&!reduceMotion.matches?'smooth':'auto',block:'start'});
    }else{
      gallery.scrollTo({left:gallery.clientWidth*i,behavior:smooth&&!reduceMotion.matches?'smooth':'instant'});
    }
    if(push&&location.hash!==baseHash())history.pushState(null,'',baseHash());
    if(indexDialog.open)indexDialog.close();
  }
  function relatedButton(parent,key,label){var link=document.createElement('a');link.href=storyPaths[key]||baseHash()+'/read/'+key;link.dataset.story=key;link.textContent=label;link.setAttribute('aria-haspopup','dialog');parent.appendChild(link);}
  function fillStory(key){
    readerContent.replaceChildren();
    if(key==='inssaei-photos'){
      var intro=document.createElement('p');intro.className='eyebrow';intro.textContent=nl?'INSSAEI · Hoofdkantoor Krinkels, Breda':'INSSAEI · Krinkels HQ, Breda';readerContent.appendChild(intro);
      ['03','04','01','05','06','07'].forEach(function(n){var figure=document.createElement('figure'),img=document.createElement('img'),caption=document.createElement('figcaption');img.src='/images/Krinkels_'+n+'_Robbert_Vogtlander.webp';img.alt=(nl?'INSSAEI bij Krinkels, foto ':'INSSAEI at Krinkels, photograph ')+n;img.loading='lazy';caption.textContent='© Robbert Vogtlander';figure.append(img,caption);readerContent.appendChild(figure);});
    }else{(storyNodes[key]||[]).forEach(function(node){readerContent.appendChild(node.cloneNode(true));});}
    readerContent.querySelectorAll('img').forEach(function(img){img.loading='lazy';});
    var related=document.createElement('div');related.className='reader-related';
    if(key==='manifesto')relatedButton(related,'why',nl?'Waarom het werk bestaat':'Why the work exists');
    if(key==='artist'||key==='why')relatedButton(related,'manifesto',nl?'Lees het manifest':'Read the manifesto');
    if(key==='inssaei')relatedButton(related,'inssaei-photos',nl?'Bekijk alle foto’s':'View all photographs');
    if(key==='inssaei-photos')relatedButton(related,'inssaei',nl?'Lees het verhaal van INSSAEI':'Read the INSSAEI story');
    if(key==='commissions')relatedButton(related,'contact',nl?'Begin een gesprek':'Begin a conversation');
    if(key==='uwfl'){var link=document.createElement('a');link.href='https://app.unitedwoodfloorlayers.com/';link.target='_blank';link.rel='noopener';link.textContent=nl?'Ontdek United Wood Floor Layers ↗':'Explore United Wood Floor Layers ↗';related.appendChild(link);}
    if(key==='nightwatch'){var link=document.createElement('a');link.href='https://www.thenightwatchinwood.com';link.target='_blank';link.rel='noopener';link.textContent=nl?'Bezoek de website van het kunstwerk ↗':'Visit the artwork website ↗';related.appendChild(link);}
    if(related.children.length)readerContent.appendChild(related);
  }
  function openStory(key,push){
    if(!titles[key])return;
    if(reader.open&&currentStory===key)return;
    if(currentStory)positions.set(currentStory,readerScroll.scrollTop);
    if(!reader.open)opener=document.activeElement;
    currentStory=key;document.getElementById('reader-title').textContent=titles[key];fillStory(key);
    if(!reader.open)reader.showModal();readerScroll.scrollTop=positions.get(key)||0;
    if(push){var target=baseHash()+'/read/'+key;if(location.hash.indexOf('/read/')!==-1)history.replaceState(null,'',target);else{history.pushState(null,'',target);readerPushed=true;}}
    document.getElementById('close-reader').focus({preventScroll:true});
  }
  reader.addEventListener('close',function(){
    if(currentStory)positions.set(currentStory,readerScroll.scrollTop);
    currentStory=null;
    if(skipCloseHistory)skipCloseHistory=false;
    else if(location.hash.indexOf('/read/')!==-1){if(readerPushed)history.back();else history.replaceState(null,'',baseHash());}
    readerPushed=false;if(opener&&opener.isConnected&&!opener.closest('[inert]'))opener.focus({preventScroll:true});
  });
  function applyRoute(){
    var parts=location.hash.slice(1).split('/'),i=chapters.findIndex(function(ch){return ch.id===parts[0];});
    if(i<0)i=0;navigate(i,false,false);
    if(parts[1]==='read'&&titles[parts[2]])openStory(parts[2],false);
    else if(reader.open){skipCloseHistory=true;reader.close();}
  }
  chapters.forEach(function(ch,i){
    var dot=document.createElement('button');dot.type='button';dot.className='chapter-dot';dot.setAttribute('aria-label',(nl?'Ga naar ':'Go to ')+ch.dataset.label);dot.addEventListener('click',function(){navigate(i,true,true);});document.getElementById('chapter-dots').appendChild(dot);
    var entry=document.createElement('button'),num=document.createElement('span');entry.type='button';num.textContent=String(i+1).padStart(2,'0');entry.append(num,document.createTextNode(ch.dataset.label));entry.addEventListener('click',function(){navigate(i,true,true);});document.getElementById('index-list').appendChild(entry);
  });
  document.addEventListener('click',function(e){
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    var nativeLink=e.target.closest('a');if(nativeLink&&(nativeLink.target==='_blank'||nativeLink.hasAttribute('download')))return;
    var chapterLink=e.target.closest('[data-chapter]');if(chapterLink){e.preventDefault();var i=chapters.findIndex(function(ch){return ch.id===chapterLink.dataset.chapter;});if(i>=0)navigate(i,true,true);return;}
    var storyButton=e.target.closest('[data-story]');if(storyButton&&titles[storyButton.dataset.story]){e.preventDefault();openStory(storyButton.dataset.story,true);}
  });
  document.getElementById('previous').addEventListener('click',function(){navigate(current-1,true,true);});
  document.getElementById('next').addEventListener('click',function(){navigate(current+1,true,true);});
  document.getElementById('close-reader').addEventListener('click',function(){reader.close();});
  document.getElementById('open-index').addEventListener('click',function(){indexDialog.showModal();});
  document.getElementById('close-index').addEventListener('click',function(){indexDialog.close();});
  [reader,indexDialog].forEach(function(dialog){dialog.addEventListener('click',function(e){var r=dialog.getBoundingClientRect();if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();});});
  gallery.addEventListener('scroll',function(){
    if(mobileQuery.matches)return;
    clearTimeout(scrollTimer);scrollTimer=setTimeout(function(){if(reader.open)return;var i=Math.round(gallery.scrollLeft/gallery.clientWidth);if(i!==current){setState(i);history.replaceState(null,'',baseHash());}},Math.max(160,programmaticUntil-Date.now()+30));
  },{passive:true});
  if('IntersectionObserver' in window){
    var observer=new IntersectionObserver(function(entries){
      if(!mobileQuery.matches||Date.now()<programmaticUntil||reader.open)return;
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          var i=chapters.indexOf(entry.target);
          if(i>=0&&i!==current)setState(i);
        }
      });
    },{rootMargin:'-30% 0px -55% 0px',threshold:0});
    chapters.forEach(function(ch){observer.observe(ch);});
  }
  document.addEventListener('keydown',function(e){
    if(mobileQuery.matches||reader.open||indexDialog.open||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target.closest('input,textarea,select,[contenteditable]'))return;
    if(e.key==='ArrowRight'){e.preventDefault();navigate(current+1,true,true);}
    else if(e.key==='ArrowLeft'){e.preventDefault();navigate(current-1,true,true);}
    else if(e.key==='Home'){e.preventDefault();navigate(0,true,true);}
    else if(e.key==='End'){e.preventDefault();navigate(chapters.length-1,true,true);}
  });
  var resizeTimer,resizeFrame,viewport=window.visualViewport;
  function fitViewport(){
    if(viewport&&Math.abs(viewport.scale-1)>.01)return;
    var height=viewport?Math.min(viewport.height,window.innerHeight):window.innerHeight;
    if(height>0)document.documentElement.style.setProperty('--viewport-height',Math.floor(height)+'px');
  }
  function resizeGallery(){
    cancelAnimationFrame(resizeFrame);
    resizeFrame=requestAnimationFrame(function(){
      fitViewport();clearTimeout(resizeTimer);
      resizeTimer=setTimeout(function(){setState(current);if(!mobileQuery.matches)navigate(current,false,false);},120);
    });
  }
  fitViewport();
  window.addEventListener('resize',resizeGallery,{passive:true});
  window.addEventListener('pageshow',resizeGallery,{passive:true});
  if(viewport)viewport.addEventListener('resize',resizeGallery,{passive:true});
  document.querySelectorAll('.lang-switch a').forEach(function(link){link.addEventListener('click',function(){if(location.hash)link.href=link.getAttribute('href').split('#')[0]+location.hash;});});
  window.addEventListener('popstate',applyRoute);window.addEventListener('hashchange',applyRoute);applyRoute();
})();
