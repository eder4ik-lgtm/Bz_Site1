(() => {
  const $ = id=>document.getElementById(id);
  const dock=$('dock'), open=$('open'), panel=$('player'), toggle=$('toggle');
  const audio=$('audio'), seek=$('seek'), track=scene.track;
  const title=$('title').querySelector('text');
  title.textContent=track.title;
  $('title').setAttribute('aria-label',track.title);
  title.setAttribute('textLength',Math.min(351,track.title.length*18.6));
  title.setAttribute('lengthAdjust','spacingAndGlyphs');

  // Рисованные строчные литеры. Высота строки 20, выносные элементы до 30.
  const glyphs={
    в:[15,'M0 0H7Q14 0 14 4.7Q14 8.6 9 9.2Q15 9.8 15 14.6Q15 20 7 20H0V19.45L2.1 19V1L0 .55Z M4.65 .8V9H6Q11.4 9 11.4 4.65Q11.4 .8 6.7 .8Z M4.65 9.8V19.2H7Q12.25 19.2 12.25 14.6Q12.25 9.8 6.7 9.8Z'],
    к:[16,'M0 0H7V.5L4.8 1V9.1C11 9.1 8.7 -.4 14 -.4Q17 -.3 16 2Q14.3 3.8 13.6 1Q11.7 .7 11 4Q10 8.2 7.3 9.3C12 9.6 12 13 14 17Q15 19.4 17 19.4V20H12Q10.6 18 9 13Q8 9.8 4.8 9.9V19L7 19.5V20H0V19.5L2 19V1L0 .5Z'],
    л:[16,'M2 0H16V.5L14 1V19L16 19.5V20H9V19.5L11.3 19V.9H5.4Q5 16 3 19Q1.5 21 -1 20Q-2.7 18.6 -1.5 17Q0 16 1 18Q3.5 20 4.3 1L2 .5Z'],
    ю:[23,'M0 0H7V.5L4.8 1V9.3H9Q9.2 -.5 16 -.5Q23 -.5 23 10Q23 20.5 16 20.5Q9.4 20.5 9 10.2H4.8V19L7 19.5V20H0V19.5L2.1 19V1L0 .5Z M11.9 10Q11.9 19.7 16 19.7Q20.2 19.7 20.2 10Q20.2 .3 16 .3Q11.9 .3 11.9 10Z'],
    ч:[16,'M0 0H7V.5L4.7 1V8Q5 13 11.2 9V1L9 .5V0H16V.5L14 1V19L16 19.5V20H9V19.5L11.2 19V10Q2 14.8 2 8V1L0 .5Z'],
    и:[17,'M0 0H7V.5L4.8 1V16.2L12.2 2.4V1L10 .5V0H17V.5L15 1V19L17 19.5V20H10V19.5L12.2 19V4.5L4.8 18.2V19L7 19.5V20H0V19.5L2 19V1L0 .5Z'],
    т:[15,'M0 0H15L15.3 5H14.7Q14 .6 11 .8H8.9V19L11.4 19.5V20H3.6V19.5L6 19V.8H4Q1 .7 .4 5H-.2Z'],
    ь:[15,'M0 0H7V.5L4.8 1V8.7H7Q15 8.6 15 14.3Q15 20 7.5 20H0V19.5L2 19V1L0 .5Z M4.8 9.5V19.2H7Q12.2 19.2 12.2 14.3Q12.2 9.5 7 9.5Z'],
    м:[21,'M0 0H5L11 16 16.4 0H21V.5L19 1V19L21 19.5V20H14V19.5L16.3 19V3L10.3 20H9.4L3 3V19L5.5 19.5V20H0V19.5L2 19V1L0 .5Z'],
    у:[15,'M-1 0H6V.5L4 1 8.7 16 13 1 10.5 .5V0H16V.5L14 1 7.5 22Q5 31 1 29Q-1 28 0 26Q1.4 24.7 2.5 27Q4 29.7 7 20L1 1 -1 .5Z'],
    з:[13,'M.6 5.2V.7Q7 -2 11 1Q16 6.9 8 9.3Q13 10.3 13 14Q13 22.3 1 19.7L.4 14.6H1Q2 21 8 19Q10.3 18.2 10.2 14Q10.2 9.5 4 9.9V9Q10 9 10 4.7Q10 0 6 .3Q1.9 .2 1.2 5.2Z'],
    ы:[22,'M0 0H7V.5L4.8 1V8.7H7Q14 8.6 14 14.3Q14 20 7 20H0V19.5L2 19V1L0 .5Z M4.8 9.5V19.2H7Q11.3 19.2 11.3 14.3Q11.3 9.5 7 9.5Z M15 0H22V.5L20 1V19L22 19.5V20H15V19.5L17.2 19V1L15 .5Z']
  };
  let x=0;
  for(const char of open.getAttribute('aria-label')){
    if(char===' '){x+=8;continue;}
    const [advance,d]=glyphs[char];
    const letter=document.createElementNS('http://www.w3.org/2000/svg','path');
    letter.setAttribute('d',d);
    letter.setAttribute('fill-rule','evenodd');
    letter.setAttribute('transform','translate('+x+' 0)');
    $('letters').append(letter);
    x+=advance+1.6;
  }
  $('letters').setAttribute('transform','scale('+(255/x)+' 1)');

  let preview=!track.available, playing=false, animation, request=0;
  const valid=()=>Number.isFinite(audio.duration)&&audio.duration>0;
  function showState(value){
    playing=value;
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
    if(!preview && valid()) showProgress(audio.currentTime/audio.duration);
  }
  function fallback(){
    preview=true;
    showProgress(track.previewPosition);
  }
  function play(){
    const id=++request;
    showState(true);
    if(preview) return;
    if(!audio.hasAttribute('src'))audio.src=track.file;
    audio.play().catch(error=>{
      if(id!==request) return;
      if(error.name==='NotSupportedError'||audio.error)fallback();
      else showState(false);
    });
  }
  function pause(){
    request++;
    audio.pause();
    showState(false);
  }
  open.addEventListener('click',()=>{
    if(dock.classList.contains('open'))return;
    const keyboard=open.matches(':focus-visible');
    showProgress(preview?track.previewPosition:0);
    dock.classList.add('open');
    panel.inert=false;
    open.inert=true;
    open.setAttribute('aria-expanded','true');
    if(keyboard)toggle.focus({preventScroll:true});
    animation=setTimeout(()=>dock.classList.add('ready'),640);
    play();
  });
  toggle.addEventListener('click',()=>playing?pause():play());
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
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  seek.addEventListener('input',()=>{
    const fraction=Number(seek.value)/10000;
    showProgress(fraction);
    if(!preview&&valid()) audio.currentTime=audio.duration*fraction;
  });
  audio.addEventListener('timeupdate',sync);
  audio.addEventListener('loadedmetadata',sync);
  audio.addEventListener('ended',()=>{sync();showState(false);});
  audio.addEventListener('error',fallback);
  audio.addEventListener('pause',()=>{if(!preview && audio.paused)showState(false);});
})();
