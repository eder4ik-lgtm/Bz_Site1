(() => {
  const view = document.querySelector('#window');
  const canvas = document.querySelector('#canvas');
  const map = document.querySelector('#map');
  const defs = map.querySelector('defs');
  const outer = 'M0 0H'+scene.width+'V'+scene.height+'H0Z ';
  const make = (parent, tag, attrs = {}) => {
    const node = document.createElementNS(map.namespaceURI,tag);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    parent.append(node);
    return node;
  };
  const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));
  const frame = 1000/30;
  const ease = value => {
    const t=clamp(value,0,1);
    return t*t*(3-2*t);
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active, fading, timer, oldScale;
  // При касании браузер может притянуть click к соседней активной области.
  let touchHit;
  view.addEventListener('pointerup',e=>{
    touchHit=e.pointerType==='touch'?document.elementFromPoint(e.clientX,e.clientY):null;
  });
  scene.objects.forEach(item => {
    const {id,path,name,description} = item;
    const zone = make(map.querySelector('#zones'),'path',{
      d:path,id,role:'button',tabindex:0,'aria-haspopup':'dialog', 'aria-label':item.section+' — '+description
    });
    // Отсекаем внутреннюю половину всех штрихов и размытия, включая полутень.
    const clip = make(defs,'clipPath',{id:id+'-outside',clipPathUnits:'userSpaceOnUse'});
    make(clip,'path',{d:outer+path,'clip-rule':'evenodd'});
    const outside='url(#'+id+'-outside)';
    const lamp=make(map.querySelector('#lights'),'g',{'data-light':id,'clip-path':outside});
    make(lamp,'rect',{width:scene.width,height:scene.height,fill:'#260e02',opacity:'.27'});
    const rim=make(lamp,'g',{fill:'none','stroke-linecap':'round','stroke-linejoin':'round'});
    function line(stroke,width,opacity,filter){
      const attrs={d:path,stroke,'stroke-width':width,opacity,'vector-effect':'non-scaling-stroke'};
      if(filter)attrs.filter='url(#'+filter+')';
      make(rim,'path',attrs);
    }
    // Ширина указана до отсечения внутренней половины.
    line('#FFAE32',16,.85,'halo');
    line('#FFAE32',10.6,.72,'gold');
    line('#FFD45A',8.4,.94,'pencil');
    line('#FFF4BC',4.6,1,'pencil');
    const hint=make(map.querySelector('#hints'),'g',{'data-hint':id});
    const shadow=make(make(hint,'g',{'clip-path':outside}),'ellipse',{rx:139,ry:68,fill:'url(#shade)'});
    const word = make(hint,'g');
    make(word,'text',{fill:'#fff5bd','font-family':'Caveat, cursive','font-weight':550,'letter-spacing':'-.65',
      'font-size':name.length>6?43:50,x:68,'text-anchor':'middle',filter:'url(#pencil)'}).textContent=name;
    const area={item,zone,lamp,hint,shadow,word,level:0};
    // pointerenter может возникнуть без движения мыши при первой отрисовке SVG.
    zone.addEventListener('pointermove',e=>{if(e.pointerType!=='touch') select(area);});
    zone.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')select(area);});
    zone.addEventListener('pointercancel',()=>{if(active===area)select(null);});
    zone.addEventListener('pointerleave',e => { if(e.pointerType!=='touch' && active===area) select(null); });
    zone.addEventListener('focus',()=>{ if(zone.matches(':focus-visible')) select(area); });
    zone.addEventListener('blur',()=>{ if(active===area) select(null); });
    zone.addEventListener('keydown',e => {
      if(e.key===' '||e.key==='Enter'){e.preventDefault(); if(!e.repeat) press(area);}
    });
    zone.addEventListener('click',e=>{
      if(e.pointerType==='touch' && touchHit && touchHit!==zone)select(null);
      else press(area);
    });
  });

  // При прокрутке оставляем текст на видимой стороне объекта.
  function position(a) {
    const box=canvas.getBoundingClientRect(), scale=box.width/scene.width;
    const left=-box.left/scale, top=-box.top/scale;
    const right=left+view.clientWidth/scale, bottom=top+view.clientHeight/scale;
    const size=clamp(0.59/scale,1,1.85);
    let [x,y]=a.item.label;
    const bounds=a.zone.getBBox();
    if(x<left+18*size || x+154*size>right){
      if(bounds.x+bounds.width+180*size<right) x=bounds.x+bounds.width+24*size;
      else if(bounds.x-180*size>left) x=bounds.x-160*size;
      else if(bounds.y>top+80*size){x=bounds.x+bounds.width/2-68*size;y=bounds.y-16*size;}
      else y=bounds.y+bounds.height+62*size;
    }
    const half=Math.max(69,a.word.firstElementChild.getComputedTextLength()/2+6);
    x=clamp(x,left+(half-68+10)*size,right-(half+68+10)*size);
    y=clamp(y,top+54*size,bottom-40*size);
    a.word.setAttribute('transform',`translate(${x} ${y}) rotate(-3) scale(${size})`);
    a.shadow.setAttribute('transform',`translate(${x+67*size} ${y-15*size}) rotate(-6) scale(${size})`);
  }

  function clear(a){
    a.level=0;
    for(const node of [a.lamp,a.hint]){
      node.classList.remove('visible');
      node.style.opacity=0;
    }
  }

  function select(next){
    if(active===next)return;
    cancelAnimationFrame(timer);
    const now=performance.now();
    if(fading){clear(fading);fading=null;}
    if(active){
      if(next || !active.level) clear(active);
      else {
        fading=active;
        fading.out=now;
        fading.start=active.level;
        fading.hintStart=Number(active.hint.style.opacity);
      }
    }
    active=next;
    if(active){
      active.since=now;
      position(active);
      active.lamp.classList.add('visible');
      active.hint.classList.add('visible');
    }
    render();
  }

  window.addEventListener('storyreset',()=>select(null));
  function press(a) {
    select(a);
    if(a.item.href) window.openStory(a.item.href);
  }

  // Кадры света независимы от прежней частоты появления подписи.
  const ignition=[0,.35,.75,.60,1,1];
  const decay=[1,.72,.36,.12,0];
  function render(){
    const a=active||fading;
    if(!a)return;
    const age=reduced.matches?500:performance.now()-(active?a.since:a.out);
    const ms=Math.floor(age/frame)*frame;
    const level=active ? (ignition[Math.floor(age/70)] ?? 1)
                       : a.start*(decay[Math.floor(age/63)] ?? 0);
    if(a.level!==level){
      a.level=level;
      a.lamp.style.opacity=level;
    }
    const alpha=active?ease((ms-120)/190):a.hintStart*(1-ease(ms/185));
    if(Number(a.hint.style.opacity)!==alpha) a.hint.style.opacity=alpha;
    if(age<(active?350:252)) timer=requestAnimationFrame(render);
    else if(!active){ clear(a); fading=null; }
  }

  view.addEventListener('click',e=>{if(!e.target.closest('#zones path'))select(null);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')select(null);});
  view.addEventListener('scroll',()=>{if(active)position(active);},{passive:true});
  function fit() {
    const w=view.clientWidth,h=view.clientHeight;
    const s=Math.max(w/scene.width,h/scene.height);
    const extraY=scene.height-h/s;
    const center=oldScale?(view.scrollLeft+oldScale.viewWidth/2)/oldScale.s:1000;
    canvas.style.width=scene.width*s+'px';
    canvas.style.height=scene.height*s+'px';
    view.scrollLeft=(oldScale && oldScale.scrollable?center:1000)*s-w/2;
    view.scrollTop=Math.min(extraY,Math.max(extraY*.5,1201-(h<=540?.8:.86)*h/s))*s;
    oldScale={viewWidth:w,s,scrollable:canvas.clientWidth>w+1};
    if(active)position(active);
  }
  fit();
  new ResizeObserver(fit).observe(view);
})();
