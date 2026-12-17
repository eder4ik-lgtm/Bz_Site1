(() => {
  const $=s=>document.querySelector(s);
  const story=$('#story'), sheet=$('#sheet'), reader=$('#reader');
  const painting=$('#window'), foot=$('#legal'), group=$('#experience');
  const title=document.title;
  let current, origin, savedY=0, revision=0, lastUrl='', timer;
  const positions=new Map(), returnFocus=new Map();
  let morph,reveal,lastFrom='';
  history.scrollRestoration='manual';
  const dock=$('#dock');
  function measure(){
    const gap=parseFloat(getComputedStyle(dock).bottom)+dock.getBoundingClientRect().height;
    story.style.setProperty('--reserve',Math.ceil(gap+4)+'px');
  }
  new ResizeObserver(measure).observe(dock);
  window.addEventListener('resize',measure);
  window.addEventListener('scroll',()=>document.documentElement.classList.toggle('below',window.scrollY>0),{passive:true});
  measure();
  function go(name) {
    const url=location.pathname+location.search+(name?'#'+name:'');
    if(url===location.pathname+location.search+location.hash) return;
    const from=current?location.hash:'';
    history.pushState({from},'',url);
    update();
  }
  window.openStory=go;
  function finish() {
    story.hidden=true;
    story.inert=false;
    reader.replaceChildren();
    document.documentElement.classList.remove('reading');
    painting.inert=foot.inert=false;
    group.removeAttribute('role');
    group.removeAttribute('aria-modal');
    group.removeAttribute('aria-label');
    window.scrollTo(0,savedY);
    origin?.focus({preventScroll:true});
    window.dispatchEvent(new Event('storyreset'));
    origin=null;
  }
  function update() {
    const from=history.state?.from || '';
    const next=sections.resolve(location.hash,from);
    if(next?.name==='cart' && location.hash==='#checkout')history.replaceState({from},'','#cart');
    const prev=current;
    if(!next&&!prev)return;
    const version=++revision;
    clearTimeout(timer);
    const instant=transfer.reduced.matches;
    const opening=story.hidden;
    const previousBounds=prev && sheet.getBoundingClientRect();
    morph?.cancel();
    reveal?.cancel();
    if(opening) {
      savedY=window.scrollY;
      origin=foot.contains(document.activeElement)?document.activeElement:
        next.item?document.getElementById(next.item.id):foot.querySelector('a');
      window.scrollTo(0,0);
      document.documentElement.classList.add('reading');
      painting.inert=foot.inert=true;
      group.setAttribute('role','dialog');
      group.setAttribute('aria-modal','true');
      story.hidden=false;
      void story.offsetWidth;
    }
    window.dispatchEvent(new Event('storyreset'));
    for (const form of reader.querySelectorAll('form'))store.save(form);
    if(prev)positions.set(lastUrl,reader.scrollTop);
    if(opening){positions.clear();returnFocus.clear();}
    if(prev?.item){
      const oldSlot=reader.querySelector('.landing');
      transfer.show(prev.item,null,0,oldSlot.getBoundingClientRect().bottom<=reader.getBoundingClientRect().top);
    }
    current=next;
    const lastRoute=lastUrl;
    lastUrl=location.hash;
    document.title=next?next.title+' · '+title:title;
    story.classList.toggle('shown',!!next);
    story.inert=!next;
    if(!next){
      if(instant)finish();
      else timer=setTimeout(()=>{if(revision===version)finish()},530);
      return;
    }
    group.setAttribute('aria-label',next.title);
    sheet.dataset.section=next.name;
    reader.setAttribute('aria-label',next.title);
    reader.innerHTML=next.html;
    sheet.classList.toggle('detail',!!reader.querySelector('.album,.product'));
    store.restore(reader);
    const returning=prev && (lastFrom===location.hash || (!prev.item && next.item && lastRoute.split('/')[0]===location.hash));
    lastFrom=from;
    reader.scrollTop=returning?(positions.get(location.hash)||0):0;
    const slot=reader.querySelector('.landing');
    if(next.item)transfer.show(next.item,slot,prev?.item?135:0,slot.getBoundingClientRect().bottom<=reader.getBoundingClientRect().top);
    const saved=returning && returnFocus.get(location.hash);
    const target=saved && [...reader.querySelectorAll('a')].find(a=>a.hash===saved);
    (target||sheet).focus({preventScroll:true});
    if(!instant){
      // Move only the paper. The artwork has its own trajectory.
      if(previousBounds) {
        const end=sheet.getBoundingClientRect();
        const sx=previousBounds.width/end.width,sy=previousBounds.height/end.height;
        const options={duration:320,easing:'cubic-bezier(.28,.72,.22,1)'};
        morph=sheet.querySelector('.paper').animate([
          {transform:`scale(${sx},${sy})`},{transform:'none'}
        ],options);
      }
      reveal=reader.animate([{opacity:0},{opacity:0,offset:.15},{opacity:1}],
        {duration:opening?480:325,delay:opening?125:115,fill:'backwards',easing:'ease-out'});
    }
  }
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    if(e.target===story||e.target.closest('.exit'))return go('');
    const link=e.target.closest('#legal a, #sheet a[href^="#"]');
    if(link){
      e.preventDefault();
      const name=link.hash.slice(1);
      if(reader.contains(link))returnFocus.set(location.hash,link.hash);
      if(foot.contains(link)) link.focus({preventScroll:true});
      if(link.hash===location.hash){reader.scrollTop=0;return;}
      if(link.matches('.back') && history.state?.from===link.hash && history.length>1)return history.back();
      return go(name==='home'?'':name);
    }
    const action=e.target.closest('#sheet [data-action]')?.dataset;
    if(!action)return;
    store.change(action.id,{buy:1,minus:-1,plus:1,remove:0}[action.action]);
    if(action.action==='buy')return go('cart');
    const offset=reader.scrollTop;
    current=sections.resolve('#cart');
    const fragment=document.createElement('template');
    fragment.innerHTML=current.html;
    reader.querySelector('.carttop>div:last-child').replaceWith(fragment.content.querySelector('.carttop>div:last-child'));
    reader.querySelector('.items').replaceWith(fragment.content.querySelector('.items,.empty'));
    reader.scrollTop=offset;
    (reader.querySelector(`[data-id="${action.id}"][data-action="${action.action}"]:not(:disabled)`)||reader.querySelector('.carttop a')||sheet).focus({preventScroll:true});
  });
  document.addEventListener('keydown',e=>{
    if(story.hidden)return;
    if(e.key==='Escape'){
      e.preventDefault();
      if(current)go('');
    }
    if(e.key==='Tab'){
      const items=[...group.querySelectorAll('a[href],button:not(:disabled),input:not(:disabled),textarea,[tabindex="0"]')].filter(n=>!n.closest('[inert]')&&n.getClientRects().length);
      const i=items.indexOf(document.activeElement);
      if(i<0 || (e.shiftKey?i===0:i===items.length-1)) {
        e.preventDefault();
        (e.shiftKey?items.at(-1):items[0])?.focus();
      }
    }
  },true);
  window.addEventListener('hashchange',update);
  update();
})();
