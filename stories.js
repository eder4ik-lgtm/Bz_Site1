const paragraphs = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
  'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo.',
  'Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt. Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit.',
  'Ut enim ad minima veniam, quis nostrum exercitationem ullam corporis suscipit laboriosam, nisi ut aliquid ex ea commodi consequatur? Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse quam nihil molestiae consequatur, vel illum qui dolorem eum fugiat quo voluptas nulla pariatur?',
  'At vero eos et accusamus et iusto odio dignissimos ducimus qui blanditiis praesentium voluptatum deleniti atque corrupti quos dolores et quas molestias excepturi sint occaecati cupiditate non provident, similique sunt in culpa qui officia deserunt mollitia animi, id est laborum et dolorum fuga.',
  'Et harum quidem rerum facilis est et expedita distinctio. Nam libero tempore, cum soluta nobis est eligendi optio cumque nihil impedit quo minus id quod maxime placeat facere possimus, omnis voluptas assumenda est, omnis dolor repellendus.',
  'Temporibus autem quibusdam et aut officiis debitis aut rerum necessitatibus saepe eveniet ut et voluptates repudiandae sint et molestiae non recusandae. Itaque earum rerum hic tenetur a sapiente delectus, ut aut reiciendis voluptatibus maiores alias consequatur aut perferendis doloribus asperiores repellat.',
  'Donec sollicitudin molestie malesuada. Curabitur non nulla sit amet nisl tempus convallis quis ac lectus. Vivamus suscipit tortor eget felis porttitor volutpat. Nulla quis lorem ut libero malesuada feugiat. Praesent sapien massa, convallis a pellentesque nec, egestas non nisi.'
];
const captions = {
  studio:'Гитары у окна студии', vinyl:'Виниловая пластинка', concert:'Вечерний концерт',
  music:'Микрофон', forest:'Солнечный лес', woods:'Туман в лесу', keys:'Клавиши',
  deck:'Проигрыватель', live:'Публика на фестивале', guitar:'Акустическая гитара'
};
const stories = [
  {id:'rainbow',route:'rainbow',title:'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua',color:'#101911',
   heading:'Nemo enim ipsam voluptatem',layout:'pair',photos:['forest','keys'],top:['cloud'],side:'cloud',end:['cloud','cloud']},
  {id:'castle',route:'castle',title:'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris',color:'#101614',
   heading:'Duis aute irure dolor',layout:'left',photos:['keys','concert'],top:[],side:'wall',end:['cloud','tower']},
  {id:'car',route:'car',title:'Duis aute irure dolor in reprehenderit in voluptate velit esse',color:'#191b10',
   heading:'Quis autem vel eum iure',layout:'right',photos:['live','deck'],top:['road','folks'],side:'tree',end:['grass','tree','folks']},
  {id:'tent',route:'tent',title:'Excepteur sint occaecat cupidatat non proident, sunt in culpa',color:'#141711',
   heading:'Sed ut perspiciatis unde',layout:'left',photos:['woods','guitar'],top:['cloud','stars'],side:'stars',end:['cloud','pair']},
  {id:'bird',route:'blue-bird',title:'Lorem ipsum dolor sit amet, consectetur adipiscing elit',color:'#10170e',
   heading:'Sed do eiusmod tempor',layout:'right',photos:['studio','vinyl'],top:['pair','grass'],side:'tree',end:['cloud','tent','cloud']},
  {id:'swan',route:'pink-bird',title:'Nemo enim ipsam voluptatem quia voluptas sit aspernatur',color:'#15170e',
   heading:'Et harum quidem rerum',layout:'pair',photos:['concert','music'],top:['waves','waves'],side:'waves',end:['grass','pine','pine','pine']},
  {id:'dragon',route:'dragon',title:'At vero eos et accusamus et iusto odio dignissimos ducimus',color:'#121a13',
   heading:'Nam libero tempore',layout:'right',photos:['deck','live'],top:[],side:'pair',end:['grass','pair','tree']},
  {id:'bed',route:'bed',title:'Donec sollicitudin molestie malesuada, curabitur non nulla sit amet',color:'#1a180f',
   heading:'Praesent sapien massa',layout:'pair',photos:['guitar','woods'],top:['stars'],side:'cloud',end:['cloud','stars']}
].map((s,i)=>({...s,art:s.art ?? s.id,paragraphs:s.paragraphs ?? paragraphs.slice(i).concat(paragraphs.slice(0,i))}));

const home = new URL('.',location.href);
const story = document.querySelector('#story');
const painting = document.querySelector('#window');
const originalTitle = document.title;
for(const s of stories){
  const preload=new Image();
  preload.src='assets/'+s.art+'.png';
  scene.objects.find(o=>o.id===s.id).href=new URL(s.route,home).pathname;
}
const currentStory=()=>stories.find(s=>location.pathname.replace(/\/$/,'')===home.pathname+s.route);
const decoration=name=>'<img alt="" class="'+name+'" src="assets/'+name+'.png">';
function renderArticle(s){
  const words=s.title.split(' ');
  const p=i=>'<p>'+s.paragraphs[i]+'</p>';
  const photo=i=>'<img class="photo" src="assets/'+s.photos[i]+'.jpg" alt="'+captions[s.photos[i]]+'">';
  const side='<aside>'+decoration(s.side)+'</aside>';
  const pair=s.layout==='pair';
  story.style.backgroundColor=s.color;
  document.body.style.setProperty('--paper',s.color);
  story.className=s.id+'-page '+s.layout;
  story.innerHTML=`<article>
    <a href="${home.pathname}">к картине</a>
    <header>
      <h1>${words.map((w,i)=>i===2?'<span>'+w+'</span>':w).join(' ')}</h1>
      <div class="scene">
        <img class="hero ${s.art}" src="assets/${s.art}.png" alt="${scene.objects.find(o=>o.id===s.id).description}">
        ${s.top.map(decoration).join('')}
      </div>
    </header>
    ${p(0)}
    ${pair?p(1)+'<div class="photos">'+photo(0)+photo(1)+'</div>'+p(2):
      '<div class="wrap"><figure>'+photo(0)+side+'</figure>'+p(1)+'</div>'}
    <h2>${s.heading}.</h2>
    ${pair?side:p(2)}
    ${pair?'':'<figure class="second">'+photo(1)+'</figure>'}
    ${p(3)+p(4)+p(5)}
    <footer>${s.end.map(decoration).join('')}</footer>
    ${p(6)+p(7)}
  </article>`;
  story.querySelector('a').onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(history.state?.fromPainting)history.back();
    else {history.pushState(null,'',home);navigate();}
  };
  story.scrollTop=0;
}

let activeStory, finishTransition;
function openStory(id,clearLight){
  if(activeStory)return;
  history.pushState({fromPainting:true},'',home.pathname+stories.find(s=>s.id===id).route);
  navigate(true,clearLight);
}
function navigate(animate=true,clearLight){
  finishTransition?.();
  const next=currentStory();
  if(next===activeStory)return;
  const s=next||activeStory;
  const zone=document.getElementById(s.id);
  if(next){
    if(!animate)zone.scrollIntoView({block:'center',inline:'center'});
    story.hidden=false;
    renderArticle(s);
  }else story.scrollTop=0;
  activeStory=next;
  document.title=next?s.title:originalTitle;
  const hero=story.querySelector('.hero');
  const animations=[];
  function finish(){
    animations.forEach(a=>a.cancel());
    hero.style.visibility='';
    clearLight?.();
    painting.inert=!!next;
    story.hidden=!next;
    story.inert=!next;
    (next?story:zone).focus({preventScroll:true});
    finishTransition=null;
  }
  if(!animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return finish();
  painting.inert=story.inert=true;
  const start=zone.getBoundingClientRect(),end=hero.getBoundingClientRect();
  // Account for the transparent margins created by object-fit: contain.
  const scale=Math.min(end.width/start.width,end.height/start.height);
  const width=start.width*scale,height=start.height*scale;
  const left=end.left+(end.width-width)/2,top=end.top+(end.height-height)/2;
  const clone=hero.cloneNode();
  clone.className='flight';
  Object.assign(clone.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
  document.body.append(clone);
  hero.style.visibility='hidden';
  const timing={duration:720,easing:'steps(12,end)',direction:next?'normal':'reverse',fill:'both'};
  const from='translate('+(start.left-left)+'px,'+(start.top-top)+'px) scale('+1/scale+')';
  animations.push(clone.animate([{transform:from},{transform:from,filter:'brightness(1.35)',offset:.22},{transform:'none',filter:'brightness(1)',offset:.88},{transform:'none'}],timing),
    story.animate([{opacity:0},{opacity:0,offset:.21},{opacity:1,offset:.73},{opacity:1}],timing),
    story.firstChild.animate([{opacity:0},{opacity:0,offset:.62},{opacity:1}],timing));
  finishTransition=()=>{clone.remove();finish()};
  animations[0].onfinish=finishTransition;
}
addEventListener('popstate',()=>navigate());
navigate(false);
