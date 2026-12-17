const sections = (() => {
  const {records,albums,qty,money,count,subtotal,rates} = store;
  const text = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const picture = p => JSON.parse(p.gallery)[0].img;
  const title = p => text(p.title);
  const slug = p => p.url.split('/')[0];
  const logo = '<img class="signature" src="assets/640457141a-Union.svg" alt="it’s good to be a tree">';
  const mark = '<div class="landing" aria-hidden="true"></div>';
  const decor = n => `<img class="sketch ${n}" src="art/${n}.webp" alt="">`;
  const outside = 'target="_blank" rel="noopener noreferrer"';
  const back = (path,caption) => `<a class="back" href="#${path}">← ${caption}</a>`;
  const cartLink=()=>count()?'<a class="bag" href="#cart">Корзина ('+count()+')</a>':'';
  const offline = '<small role="status">Предпросмотр · отправка данных отключена</small>';
  const covers = list => `<div class="covers">${list.map((p,i)=>`<a href="#releases/${slug(p)}" title="${title(p)}">
    <img alt="" width="500" height="500" loading="${i<8?'eager':'lazy'}" src="${picture(p)}"><span>${title(p)}</span></a>`).join('')}</div>`;
  const album = p => {
    const info=p.details||label.details[slug(p)];
    const notes=info.text || p.text.replaceAll('<br />','\n').replaceAll('&amp;','&');
    return `<article class="album"><aside><img src="${info.art||picture(p)}" alt="${title(p)}">
       <div class="platforms">${info.links.map(([name,url,img])=>`<a href="${text(url)}" ${outside}>${img?'<img alt="" src="'+text(img)+'">':''}${text(name)}</a>`).join('')}</div></aside>
       <div>${back('releases','All releases')}<h1>${title(p)}</h1><div class="liner">${text(notes)}</div></div></article>`;
  };
  const buy=p=> Number(p.quantity)>0?
    `<button class="black" data-id="${p.uid}" data-action="buy" ${qty(p)>=Number(p.quantity)?'disabled':''}>${qty(p)>=Number(p.quantity)?'Все экземпляры в корзине':'Добавить в корзину'}</button>`:
    '<strong class="sold">Нет в наличии</strong>';
  const product = p=>`<div class="product">
    <a href="${picture(p)}" ${outside} title="Открыть обложку"><img src="${picture(p)}" alt="${title(p)}"></a>
    <div>${back('shop','Все товары')}<h1>${title(p)}</h1><p>${text(p.descr)}</p><h2>${money(p.price)}</h2>
    ${buy(p)} ${cartLink()} <a href="#delivery">Информация о доставке</a></div></div>`;
  const merch = () => `<div class="merch">${records.map(p=>{
    const url='#shop/'+p.uid;
    return `<article><a href="${url}"><img src="${picture(p)}" alt="${title(p)}"></a>
      <div class="price">${money(p.price)}</div><h2><a href="${url}">${title(p)}</a></h2>
      <p>${text(p.descr)}</p>${Number(p.quantity)?`<a href="${url}" class="black">О пластинке →</a>`:buy(p)}</article>`;
  }).join('')}</div>`;
  function basket(){
    return `<div class="carttop">${mark}<div><h1>Корзина</h1>${count()?back('shop','В магазин'):'<a class="black" href="#shop">К пластинкам →</a>'}</div></div>
    ${!count()?'<div class="empty">В корзине пока нет товаров</div>':`<div class="items">${records.filter(qty).map(p=>`
    <article><a href="#shop/${p.uid}"><img src="${picture(p)}" alt=""></a>
    <a href="#shop/${p.uid}">${title(p)}</a>
    <div class="quantity">
    <button aria-label="Уменьшить" data-id="${p.uid}" data-action="minus">−</button>
    <output>${qty(p)}</output>
    <button aria-label="Увеличить" data-id="${p.uid}" data-action="plus" ${qty(p)>=Number(p.quantity)?'disabled':''}>+</button>
    </div><strong>${money(qty(p)*p.price)}</strong>
    <button data-id="${p.uid}" data-action="remove" aria-label="Удалить">×</button></article>`).join('')}
    <div class="summary"><span>Сумма &nbsp; ${money(subtotal())}</span><a class="black" href="#checkout">Оформить заказ</a></div></div>`}`;
  }
  const checkout = () => String.raw`<form id="checkout">
    ${back('cart','Корзина')}<h1>Оформить заказ</h1>
    ${records.filter(qty).map(p=>`<p>${title(p)} × ${qty(p)} &nbsp; ${money(qty(p)*p.price)}</p>`).join('')}
    <label>Ваше имя<input name="name" required autocomplete="name" pattern=".*\S.*"></label>
    <div class="pair"><label>Адрес электронной почты<input type="email" required name="email" autocomplete="email"></label>
    <label>Номер телефона<input type="tel" required name="tel" autocomplete="tel" pattern="(?=(?:\D*\d){7,15}\D*$)[\d \+\(\)\-]+"></label></div>
    <fieldset><legend>Доставка</legend>${rates.map((r,i)=>`<label><input type="radio" name="delivery" required value="${i}" ${i?'':'checked'}>${text(r.name)}</label>`).join('')}</fieldset>
    <label>Адрес для доставки<textarea name="address" autocomplete="street-address" rows="2"></textarea></label>
    <h2>Итого &nbsp; <output></output></h2><span class="tariff"></span>
    <p><a href="#offer">Публичная оферта</a> · <a href="#privacy">Политика конфиденциальности</a></p>
    <button class="black">Оформить заказ</button>${offline}</form>`;
  const pages={
    shop:()=>`<header class="storehead">${mark}<div>${logo}<span>ᗴᐯᗴᖇᘜᖇᗴᗴᑎ ᖇᗴᑕOᖇᗪ ᒪᗩᗷᗴᒪ</span></div><div class="storelinks">${cartLink()}<a href="#delivery">Доставка</a></div></header>${merch()}`,
    releases:()=>`<header class="discography">${mark}<h1>Releases</h1>${logo}</header>${covers(albums)}<div class="endlinks"><a href="#subscribe">Подписаться на новости лейбла →</a></div>`,
    contacts:()=>`<div class="contact split"><div class="sky">${decor('cloud')}${mark}${decor('tree')}</div>
    <div class="addresses"><p>just send the email to plant a seed</p>${label.social[0]}
    <p>or follow us in social media to grow together</p><div class="social">${label.social.slice(1).join('')}</div>
    <a class="join" href="#subscribe">Подписаться →</a></div></div>`,
    subscribe:()=>`<div class="lake split"><div>${mark}${decor('waves')}</div>
    <form id="newsletter"><h1>Подписаться</h1><div class="send"><input type="email" name="email" placeholder="Ваш e-mail" aria-label="Ваш e-mail" required><button aria-label="Подписаться" class="black">➤</button></div>${offline}</form></div>`,
    demo:()=>`<div class="demoform split"><div class="camp">${decor('stars')}<h1>Для того, чтобы предложить ваше демо, воспользуйтесь, пожалуйста этой формой.</h1>${mark}</div>
    <form id="demoform"><label>Почта<input type="email" name="email" required placeholder="Your Email"></label>
    <label>Имя<input name="artist" placeholder="Ваше артистическое имя / название проекта"></label>
    <label>Ссылка на трек<input name="track" type="url" required pattern="https?://.+" placeholder="SoundCloud, Bandcamp, YouTube, etc."></label>
    <label>Комментарии<textarea name="message" rows="3"></textarea></label>
    <button class="black">Отправить</button>${offline}</form></div>`,
    delivery:()=>`<article class="delivery"><div class="route">${decor('road')}${mark}${decor('pine')}</div>
    <div><h1>Информация о доставке</h1>${label.delivery.split(/ (?=Часть —|И ещё часть)/).map(t=>`<p>${text(t)}</p>`).join('')}<a href="#shop" class="black">В магазин</a> ${cartLink()}</div></article>`,
    cart:basket,checkout,
    events:()=>`<article class="events-page">${back('about','О лейбле')}<h1>Events</h1>
    <a class="event" href="https://leveldva-moscow.timepad.ru/event/4353702/" ${outside}><img loading="lazy" alt="" src="${label.poster}"><div>Next event<h2>Междугодний сеанс ↗</h2>31.12.26 · Leveldva</div></a>
    <div class="strip" tabindex="0">${label.photos.map((src,i)=>`<img loading="lazy" src="${src}" draggable="false" alt="Events · ${i+1}">`).join('')}</div>
    </article>`,
    about:()=>`<div class="intro"><div>${logo}<p>ᗴᐯᗴᖇᘜᖇᗴᗴᑎ ᖇᗴᑕOᖇᗪ ᒪᗩᗷᗴᒪ🌱</p>
    <h1>Artists and friends<br>Collaborators♾fractal<br>Soundtracks for✨no:w:here</h1><a class="black" href="#events">Events →</a></div>
    <div class="dusk">${decor('stars')}${mark}${decor('cloud')}</div></div>
    <h2 class="kicker">Latest releases</h2>${covers(albums.slice(0,4))}<a href="#releases" class="all">All releases →</a>
    <h2 class="kicker">Merch</h2>${merch()}
    <a class="label-art" href="mailto:itsgoodtobeatree@gmail.com"><img src="assets/247f8d7b58-G2B3_LOGO_W.png" loading="lazy" alt="it's good to be a tree">itsgoodtobeatree@gmail.com</a>`
  };
  const legal={privacy:'Политика конфиденциальности',offer:'Публичная оферта'};
  const documentPage=key=>`<article class="document"><a class="black" href="${key}.pdf" ${outside}>Оригинал PDF ↗</a>
    ${documents[key].map((pg,i)=>{
      const lines=pg.trim().split('\n');
      const heading=i?'':`<h1>${text(lines.shift().trim())}</h1>`;
      const body=text(lines.join('\n')).replace(/\n(?=[а-яёa-z])/g,' ')
        .replace(/^(\d+\. [А-ЯЁ ]+|ТЕРМИНЫ И ОПРЕДЕЛЕНИЯ|Реквизиты и контактная информация.*)$/gm,'<strong>$1</strong>');
      return `<div>${heading}${body}</div>`;
    }).join('')}</article>`;
  function resolve(hash){
    const [name,id]=hash.slice(1).split('/');
    if(Object.hasOwn(legal,name))return {name,title:legal[name],html:documentPage(name)};
    if(!Object.hasOwn(pages,name))return null;
    if(name==='checkout'&&!count())return resolve('#cart');
    const item=scene.objects.find(o=>o.href===name);
    const p=name==='shop'?records.find(r=>String(r.uid)===id):name==='releases'?albums.find(r=>slug(r)===id):null;
    if(p)return {name,title:p.title,html:name==='shop'?product(p):album(p)};
    return {name,item,title:item?.section||(name==='events'?'Events':'Оформление заказа'),html:pages[name]()};
  }
  return {resolve};
})();
