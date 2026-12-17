// Shared drawing. The page and the original SVG stay mounted throughout.
const transfer = (() => {
  const art = new Map(), running = new Map();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const zone = item => document.getElementById(item.id);
  // Repeat small areas of the actual paper, meadow and lake under the cutouts.
  const patches={
    rainbow:[851,35,110,137],castle:[851,35,110,137],
    tent:[646,785,160,115],bed:[646,785,160,115],
    bird:[1380,38,68,97],car:[377,725,92,112],
    dragon:[379,726,90,106],swan:[1485,758,150,66]
  };
  const defs=document.querySelector('#map defs');
  const svg=(parent,tag,attrs)=>{
    const node=document.createElementNS(defs.namespaceURI,tag);
    Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));
    parent.append(node);
    return node;
  };
  svg(defs,'image',{id:'pigment',href:'painting.png',width:scene.width,height:scene.height});
  for (const {id} of scene.objects) {
    const [x,y,w,h]=patches[id];
    const pat=svg(defs,'pattern',{id:'cut-'+id,patternUnits:'userSpaceOnUse',width:w*2,height:h*2});
    for(const sx of [1,-1])for(const sy of [1,-1]){
      const tile=svg(pat,'svg',{x:sx===1?0:w,y:sy===1?0:h,width:w,height:h,overflow:'hidden'});
      svg(tile,'use',{href:'#pigment',transform:`translate(${sx===1?0:w} ${sy===1?0:h}) scale(${sx} ${sy}) translate(${-x} ${-y})`});
    }
    const img=new Image();
    img.alt='';
    img.src='art/'+id+'.webp';
    art.set(id,img);
  }
  function box(node,img) {
    const r=node.getBoundingClientRect();
    const ratio=img.naturalWidth/img.naturalHeight || r.width/r.height;
    const w=Math.min(r.width,r.height*ratio), h=w/ratio;
    return {x:r.left+(r.width-w)/2,y:r.top+(r.height-h)/2,w,h};
  }
  function show(item,slot,delay=0,offscreen=false) {
    const img=art.get(item.id);
    const old=running.get(item.id);
    const origin=zone(item);
    const start=box(img.isConnected?img:origin,img);
    if(old) cancelAnimationFrame(old.frame);
    const target=slot||origin;
    const shadow=origin.cloneNode(false);
    shadow.removeAttribute('id');
    shadow.removeAttribute('tabindex');
    shadow.removeAttribute('role');
    shadow.setAttribute('aria-hidden','true');
    shadow.setAttribute('fill','url(#cut-'+item.id+')');
    shadow.style.pointerEvents='none';
    const imprint=old?.shadow||item.shadow||shadow;
    if(!imprint.isConnected) document.querySelector('#lights').before(imprint);
    item.shadow=imprint;
    const move={shadow:imprint};
    running.set(item.id,move);
    const end=()=>{
      running.delete(item.id);
      img.removeAttribute('style');
      img.className='subject';
      if(slot) slot.append(img);
      else { img.remove(); imprint.remove(); item.shadow=null; }
    };
    if(offscreen||reduced.matches||!start.w) return end();
    img.className='flight';
    document.body.append(img);
    img.style.width=start.w+'px';
    img.style.height=start.h+'px';
    const begin=performance.now()+delay;
    const duration=slot?765:515;
    let previous=start, progress=0;
    // Advance from the current visual rectangle to a live target, even on rotation.
    function tick(now) {
      const t=Math.min(1,Math.max(0,(now-begin)/duration));
      if(t>=1 || reduced.matches) return end();
      const goal=box(target,img);
      const eased=t*t*t*(10+t*(-15+6*t));
      const step=(eased-progress)/(1-progress||1);
      const next={};
      for (const k of ['x','y','w','h']) next[k]=previous[k]+(goal[k]-previous[k])*step;
      const lift=(slot?-1:1)*Math.sin(Math.PI*t)*Math.min(36,innerHeight*.038);
      img.style.transform=`translate3d(${next.x}px,${next.y+lift}px,0) scale(${next.w/start.w})`;
      img.style.filter=`brightness(${1+.21*Math.sin(Math.PI*t)})`;
      previous=next;
      progress=eased;
      move.frame=requestAnimationFrame(tick);
    }
    tick(performance.now());
  }
  return {show,reduced};
})();
