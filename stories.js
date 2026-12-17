(() => {
  const $=s=>document.querySelector(s);
  const story=$('#story'), sheet=$('#sheet'), reader=$('#reader');
  const painting=$('#window'), foot=$('#legal'), group=$('#experience');
  const title=document.title;
  let current, origin, savedY=0, revision=0, lastUrl='', timer;
  const positions=new Map();
  let morph,reveal;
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
    history.pushState(null,'',url);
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
    const next=sections.resolve(location.hash);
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
    if(prev?.item)transfer.show(prev.item,null);
    current=next;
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
    reader.scrollTop=prev&&!prev.item&&next.item?(positions.get(location.hash)||0):0;
    const slot=reader.querySelector('.landing');
    if(slot && slot.getBoundingClientRect().bottom<reader.getBoundingClientRect().top)reader.scrollTop=0;
    if(next.item)transfer.show(next.item,slot,prev?.item?135:0);
    sheet.focus({preventScroll:true});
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
    const strip=reader.querySelector('.strip');
    if(strip)strip.onpointerdown=e=>{
      if(e.pointerType!=='mouse')return;
      const start=strip.scrollLeft;
      strip.setPointerCapture(e.pointerId);
      strip.onpointermove=ev=>strip.scrollLeft=start+e.clientX-ev.clientX;
      strip.onlostpointercapture=()=>strip.onpointermove=null;
    };
  }
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    if(e.target===story||e.target.closest('.exit'))return go('');
    const link=e.target.closest('#legal a, #sheet a[href^="#"]');
    if(link){
      e.preventDefault();
      const name=link.hash.slice(1);
      if(foot.contains(link)) link.focus({preventScroll:true});
      if(link.hash===location.hash){reader.scrollTop=0;return;}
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
    (reader.querySelector(`[data-action="${action.action}"]:not(:disabled)`)||reader.querySelector('.carttop a')||sheet).focus({preventScroll:true});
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
