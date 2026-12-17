(() => {
  const $ = id=>document.getElementById(id);
  const dock=$('dock'), open=$('open'), panel=$('player'), toggle=$('toggle');
  const audio=$('audio'), seek=$('seek');
  const title=$('title').querySelector('text');
  let index=0, animation, request=0;
  const failed=new Set();
  const valid=()=>Number.isFinite(audio.duration)&&audio.duration>0;
  function nextIndex(from){
    for(let offset=0;offset<playlist.length;offset++){
      const n=(from+offset)%playlist.length;
      if(playlist[n].available && !failed.has(n))return n;
    }
    return -1;
  }
  function showTitle(){
    const track=playlist[index];
    title.textContent=track.artist+' — '+track.title;
    $('title').setAttribute('aria-label',title.textContent);
    title.setAttribute('lengthAdjust','spacingAndGlyphs');
    title.setAttribute('textLength',Math.min(340,title.textContent.length*17));
  }
  function showState(value){
    dock.classList.toggle('paused',!value);
    toggle.setAttribute('aria-label',value?'Пауза':'Воспроизвести');
  }
  function showProgress(fraction){
    const value=Math.min(1,Math.max(0,fraction));
    seek.value=Math.round(value*10000);
    dock.style.setProperty('--progress',(26.65+53.3*value)+'%');
    seek.setAttribute('aria-valuetext',Math.round(100*value)+'%');
  }
  function sync(){
    if(valid() && !seek.disabled)showProgress(audio.currentTime/audio.duration);
  }
  function unavailable(){
    request++;
    showState(false);
    seek.disabled=toggle.disabled=true;
    showProgress(0);
  }
  function skipFailed(){
    if(failed.has(index)||!dock.classList.contains('open'))return;
    failed.add(index);
    play(index+1);
  }
  function play(from=index){
    const n=nextIndex(from);
    if(n===-1){ unavailable();return; }
    const id=++request;
    toggle.disabled=false;
    const source=playlist[n].src;
    if(audio.getAttribute('src')!==source){
      index=n;
      showTitle();
      showProgress(0);
      seek.disabled=true;
      audio.src=source;
    }else if(audio.ended){
      audio.currentTime=0;
      showProgress(0);
    }
    audio.play().catch(error=>{
      if(id!==request)return;
      if(audio.error||error.name==='NotSupportedError')skipFailed();
      else showState(false);
    });
  }
  function pause(){
    request++;
    audio.pause();
    showState(false);
  }
  showTitle();
  showProgress(0);
  toggle.disabled=nextIndex(0)===-1;
  open.addEventListener('click',()=>{
    if(dock.classList.contains('open'))return;
    const keyboard=open.matches(':focus-visible');
    showProgress(0);
    dock.classList.add('open');
    panel.inert=false;
    open.inert=true;
    open.setAttribute('aria-expanded','true');
    if(keyboard)(toggle.disabled?$('close'):toggle).focus({preventScroll:true});
    animation=setTimeout(()=>dock.classList.add('ready'),640);
    play();
  });
  toggle.addEventListener('click',()=>audio.paused?play():pause());
  function close(){
    if(!dock.classList.contains('open'))return;
    clearTimeout(animation);
    pause();
    if(valid())audio.currentTime=0;
    dock.classList.remove('ready','open');
    const keyboard=panel.querySelector(':focus-visible');
    panel.inert=true;
    open.inert=false;
    open.setAttribute('aria-expanded','false');
    if(keyboard)open.focus({preventScroll:true});
  }
  $('close').addEventListener('click',close);
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && document.querySelector('#story').hidden && !e.defaultPrevented)close();});
  seek.addEventListener('input',()=>{
    const fraction=Number(seek.value)/10000;
    showProgress(fraction);
    if(valid()) audio.currentTime=audio.duration*fraction;
  });
  audio.addEventListener('timeupdate',sync);
  audio.addEventListener('loadedmetadata',()=>{
    seek.disabled=!valid();
    sync();
  });
  audio.addEventListener('playing',()=>{
    if(!dock.classList.contains('open')){pause();return;}
    showState(true);
  });
  audio.addEventListener('pause',()=>{if(audio.paused)showState(false);});
  audio.addEventListener('ended',()=>{
    if(!dock.classList.contains('open')||!audio.ended)return;
    showProgress(0);
    play(index+1);
  });
  audio.addEventListener('error',()=>{if(audio.error)skipFailed();});
})();
