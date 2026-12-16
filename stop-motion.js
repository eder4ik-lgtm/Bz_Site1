(() => {
  const view = document.querySelector('#window');
  const canvas = document.querySelector('#canvas');
  const map = document.querySelector('#map');
  const defs = map.querySelector('defs');
  const dusk = map.querySelector('#dusk');
  const make = (parent, tag, attrs = {}) => {
    const node = document.createElementNS(map.namespaceURI,tag);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    parent.append(node);
    return node;
  };
  const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));
  const frame = 1000/12;
  const ease = value => {
    const t=clamp(value,0,1);
    return t*t*(3-2*t);
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active, timer, oldScale;
  const areas = scene.objects.map(item => {
    const {id,path,lamps,name,description} = item;
    const zone = make(map.querySelector('#zones'),'path',{
      d:path,id,role:'button',tabindex:0, 'aria-label':name+' — '+description
    });
    const clip = make(defs,'clipPath',{id:id+'-clip'});
    make(clip,'path',{d:path});
    const bounds = zone.getBBox();
    const x = Math.floor(bounds.x-140), y = Math.floor(bounds.y-140);
    const rect = {x,y,width:Math.ceil(bounds.width+280),height:Math.ceil(bounds.height+280)};
    const pool = make(defs,'mask',{id:id+'-pool',maskUnits:'userSpaceOnUse',...rect});
    make(pool,'path',{d:path, fill:'white',opacity:'.57',filter:'url(#soft)'});
    for(const [cx,cy,rx,ry,opacity] of lamps) {
      make(pool,'ellipse',{cx,cy,rx,ry,opacity,fill:'url(#pool)'});
    }
    // Тёплая полутень и более контрастный свет на самой фигуре.
    function litCopy(parent,kind,tables) {
      const fid = id+'-'+kind;
      const filter = make(defs,'filter',{id:fid,filterUnits:'userSpaceOnUse',...rect,'color-interpolation-filters':'sRGB'});
      const curve = make(filter,'feComponentTransfer',{result:'warm'});
      ['R','G','B'].forEach((ch,i)=>make(curve,'feFunc'+ch,{type:'table',tableValues:tables[i]}));
      // Сохраняем синий пигмент на холодных краях, куда попадает меньше света.
      make(filter,'feColorMatrix',{in:'SourceGraphic',values:
        '0 0 0 0 0  0 0 0 0 0  -.73 0 .74 0 0  0 0 0 1 0',result:'blue'});
      make(filter,'feBlend',{in:'warm',in2:'blue',mode:'lighten'});
      make(parent,'use',{href:'#art',filter:'url(#'+fid+')'});
    }
    const lamp = make(map.querySelector('#lights'),'g',{'data-light':id,display:'none'});
    const spill = make(lamp,'g',{mask:'url(#'+id+'-pool)'});
    litCopy(spill,'spill',[
      '.04 .24 .47 .68 .85 .97 1 1 1',
      '.012 .119 .23 .36 .48 .59 .69 .77 .83',
      '0 .06 .113 .17 .22 .26 .3 .35 .48'
    ]);
    const inside = make(lamp,'g',{'clip-path':'url(#'+id+'-clip)'});
    inside.setAttribute('opacity',id==='tent'?.96:.77);
    inside.setAttribute('mask','url(#'+id+'-pool)');
    litCopy(inside,'lit',[
      '.02 .139 .316 .51 .724 .898 1 1 1',
      '.01 .082 .156 .277 .456 .69 .808 .90 .972',
      '0 .05 .099 .153 .219 .277 .349 .426 .63'
    ]);
    const bloom = make(lamp,'g',{mask:'url(#'+id+'-pool)'});
    for(const [cx,cy,rx,ry,power] of lamps) {
      const gradient = make(defs,'radialGradient',{id:id+'-hot-'+cx});
      make(gradient,'stop',{'stop-color':'#ffaf29','stop-opacity':power*.086});
      make(gradient,'stop',{offset:'1','stop-color':'#ffaf29','stop-opacity':0});
      make(bloom,'ellipse',{cx,cy,rx:rx*.74,ry:ry*.79,fill:'url(#'+id+'-hot-'+cx+')',style:'mix-blend-mode:screen'});
    }
    make(bloom,'rect',{...rect,filter:'url(#paper)',opacity:'.07',style:'mix-blend-mode:soft-light'});
    const flash = make(bloom,'path',{d:path,fill:'#ffe29a',opacity:0,style:'mix-blend-mode:screen'});
    const hint = make(map.querySelector('#hints'),'g',{display:'none'});
    const shadow = make(hint,'ellipse',{rx:149,ry:76,fill:'url(#shade)'});
    const ink = make(hint,'g',{fill:'none',stroke:'#fff1cc','stroke-linecap':'round','stroke-linejoin':'round',filter:'url(#pencil)'});
    const arrow = make(ink,'path',{pathLength:1,'stroke-dasharray':1});
    const tip = make(ink,'path');
    const word = make(hint,'g');
    if(name==='button') make(word,'use',{href:'#handwriting'});
    else make(word,'text',{fill:'#fff1cc','font-family':'cursive','font-size':38,textLength:136,lengthAdjust:'spacingAndGlyphs'}).textContent=name;
    const caption = make(map.querySelector('#captions'),'g',{'data-caption':id});
    make(caption,'ellipse',{cx:68,cy:-12,rx:112,ry:44,fill:'url(#shade)',opacity:'.74'});
    const small=word.cloneNode(true);
    small.setAttribute('class','small-word');
    caption.append(small);
    const area = {item,zone,lamp,hint,shadow,ink,tip,arrow,word,flash,bounds,caption,level:0};
    zone.addEventListener('pointerenter',e => { if(e.pointerType!=='touch') select(area); });
    zone.addEventListener('pointerleave',e => { if(e.pointerType!=='touch' && active===area) select(null); });
    zone.addEventListener('focus',()=>{ if(zone.matches(':focus-visible')) select(area); });
    zone.addEventListener('blur',()=>{ if(active===area) select(null); });
    zone.addEventListener('keydown',e => {
      if(e.key===' '||e.key==='Enter'){e.preventDefault(); if(!e.repeat) press(area);}
    });
    zone.addEventListener('click',()=>press(area));
    return area;
  });

  // При прокрутке оставляем текст на видимой стороне объекта.
  function position(a) {
    const box=canvas.getBoundingClientRect(), scale=box.width/scene.width;
    const left=-box.left/scale, top=-box.top/scale;
    const right=left+view.clientWidth/scale, bottom=top+view.clientHeight/scale;
    const size=clamp(0.59/scale,1,1.85);
    let [x,y,tx,ty]=a.item.label;
    const b=a.bounds;
    if(tx<left || tx>right || ty<top || ty>bottom) {
      tx=clamp(tx, Math.max(left+24,b.x), Math.min(right-24,b.x+b.width));
      ty=clamp(ty, Math.max(top+24,b.y), Math.min(bottom-24,b.y+b.height));
    }
    if(x>tx && x+150*size>right) x=tx-225*size;
    else if(x<tx && x<left+10) x=tx+85*size;
    x=clamp(x,left+18*size,right-154*size);
    y=clamp(y,top+54*size,bottom-40*size);
    const dir=x+68*size<tx?1:-1;
    const sx=x+(dir===1?150:-20)*size, sy=y-16*size;
    const mx=sx+(tx-sx)*.58, my=sy+(ty-sy)*.18-7*size;
    a.word.setAttribute('transform',`translate(${x} ${y}) rotate(-6) scale(${size})`);
    a.shadow.setAttribute('transform',`translate(${x+48*size} ${y-15*size}) rotate(-6) scale(${size})`);
    a.ink.setAttribute('stroke-width',3.65*size);
    a.arrow.setAttribute('d',`M${sx} ${sy} Q${mx} ${my} ${tx} ${ty}`);
    a.tip.setAttribute('transform',`translate(${tx} ${ty}) rotate(${Math.atan2(ty-my,tx-mx)*180/Math.PI}) scale(${size})`);
    a.tip.setAttribute('d','M-12 -7 Q-5 -2 0 0 L-12 6');
  }

  function captions() {
    const box=canvas.getBoundingClientRect(), s=box.width/scene.width;
    const k=clamp(.36/s,.53,1.05);
    const dock=document.querySelector('#dock');
    const player=dock.classList.contains('open');
    const footprint=dock.getBoundingClientRect();
    for(const a of areas){
      let [x,y]=a.item.caption;
      // На широких экранах нижняя полоса иногда проходит прямо под фигурой.
      const b=a.bounds;
      const visible=Math.min(view.clientWidth,box.left+(b.x+b.width)*s)-Math.max(0,box.left+b.x*s);
      const margin=82*k*s;
      if(visible>margin) x=(clamp(box.left+x*s,margin,view.clientWidth-margin)-box.left)/s;
      const screenX=box.left+x*s;
      if(box.top+y*s>footprint.top+3 && screenX>footprint.left-34 && screenX<footprint.right+34) {
        if(a.item.id==='tent' && player) { x=722; y=1178; }
        if(a.item.id==='dragon' && !player) { x=84; y=1213; }
      }
      a.caption.setAttribute('transform',`translate(${x-68*k} ${y}) rotate(-5) scale(${k})`);
      const overlaps=active && a.item.id==='bed' && active.item.id==='tent';
      a.caption.setAttribute('opacity',a===active || overlaps || visible<=margin ? 0 : active ? .77 : 1);
    }
  }
  function select(next) {
    if(active===next) return;
    if(active) {
      if(!active.level) active.lamp.setAttribute('display','none');
      active.out=performance.now();
      active.start=active.level;
      active.hintStart=Number(active.hint.getAttribute('opacity')||0);
      active.flash.setAttribute('opacity',0);
    }
    active=next;
    captions();
    if(active){
      active.lamp.removeAttribute('display');
      active.since=performance.now();
      active.initial=active.level;
      active.pressed=-Infinity;
      position(active);
    }
    render();
  }

  function press(a) {
    select(a);
    a.pressed=performance.now();
    render();
    if(a.item.href) location.assign(a.item.href);
  }

  function render() {
    clearTimeout(timer);
    let max=0, moving=false;
    const now=performance.now();
    for(const a of areas){
      if(a===active){
        const ms=reduced.matches?500:Math.floor((now-a.since)/frame)*frame;
        const tap=Math.floor((now-a.pressed)/frame)*frame;
        // Пять кадров прогрева лампы, с небольшим спадом на третьем кадре.
        const ramp=[0,.29,.72,.59,.91][Math.round(ms/frame)] ?? 1;
        a.level=a.initial+(1-a.initial)*ramp;
        if(ms>490 && !reduced.matches) a.level-=Math.random()*.013;
        const flash=tap<300?.19*(1-ease((tap-86)/214))*(.4+.6*ease(tap/86)):0;
        a.flash.setAttribute('opacity',flash);
        if(ms>120) {
          a.hint.removeAttribute('display');
          a.hint.setAttribute('opacity',ease((ms-120)/190));
          a.arrow.setAttribute('stroke-dashoffset',1-ease((ms-184)/230));
          a.tip.setAttribute('opacity',ease((ms-386)/70));
        }
        moving=moving||ms<468||tap<305;
      } else if(a.level>0){
        const ms=reduced.matches?320:Math.floor((now-a.out)/frame)*frame;
        a.level=a.start*([1,.66,.32,.13][Math.round(ms/frame)] ?? 0);
        a.hint.setAttribute('opacity',a.hintStart*(1-ease(ms/185)));
        if(!a.level) {
          a.lamp.setAttribute('display','none');
          a.hint.setAttribute('display','none');
        }else moving=true;
      } else continue;
      max=Math.max(max,a.level);
      a.lamp.setAttribute('opacity',a.level*a.item.intensity);
    }
    dusk.setAttribute('opacity',.27*max);
    if(moving || (active && !reduced.matches)) timer=setTimeout(render,moving?frame:260+Math.random()*490);
  }

  view.addEventListener('click',e=>{if(!e.target.closest('#zones path'))select(null);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')select(null);});
  view.addEventListener('scroll',()=>{captions();if(active)position(active);},{passive:true});
  document.querySelector('#dock').addEventListener('transitionend',e=>{
    if(e.propertyName==='left') captions();
  });
  new ResizeObserver(captions).observe(document.querySelector('#dock'));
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
    captions();
    if(active)position(active);
  }
  fit();
  new ResizeObserver(fit).observe(view);
})();

