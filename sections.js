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
  const cartLink=()=>`<a class="bag" href="#cart">Cart (${count()})</a>`;
  const offline = '<small role="status"></small>';
  const covers = list => !list.length ? '<p class="empty">No releases available yet.</p>' : `<div class="covers">${list.map((p,i)=>`<a href="#releases/${slug(p)}" title="${title(p)}">
    <img alt="" width="500" height="500" loading="${i<8?'eager':'lazy'}" src="${picture(p)}"><span>${title(p)}</span></a>`).join('')}</div>`;
  const album = (p,from) => {
    const info=p.details||label.details[slug(p)];
    const notes=info.text || (p.text||'').replaceAll('<br />','\n').replaceAll('&amp;','&');
    return `<article class="album"><aside><img src="${info.art||picture(p)}" alt="${title(p)}">
       <div class="platforms">${info.links.map(([name,url,img])=>`<a href="${text(url)}" ${outside}>${img?'<img alt="" src="'+text(img)+'">':''}${text(name)}</a>`).join('')}</div></aside>
       <div>${from==='#about'?back('about','About'):back('releases','All releases')}<h1>${title(p)}</h1><div class="liner">${text(notes)}</div></div></article>`;
  };
  const buy=p=> Number(p.quantity)>0?
    `<button class="black" data-id="${p.uid}" data-action="buy" ${qty(p)>=Number(p.quantity)?'disabled':''}>${qty(p)>=Number(p.quantity)?'All available copies in cart':'Add to cart'}</button>`:
    '<strong class="sold">Sold out</strong>';
  const product = p=>`<div class="product">
    <a href="${picture(p)}" ${outside} title="View cover"><img src="${picture(p)}" alt="${title(p)}"></a>
    <div>${back('shop','Shop')}<h1>${title(p)}</h1><p>${text(p.descr)}</p><h2>${money(p.price)}</h2>
    ${buy(p)} ${cartLink()} <a href="#delivery">Delivery</a></div></div>`;
  const merch = () => !records.length ? '<div class="empty">The shop is empty. <a href="#releases">Browse releases →</a></div>' : `<div class="merch">${records.map(p=>{
    const url='#shop/'+p.uid;
    return `<article><a href="${url}"><img src="${picture(p)}" alt="${title(p)}"></a>
      <div class="price">${money(p.price)}</div><h2><a href="${url}">${title(p)}</a></h2>
      <p>${text(p.descr)}</p>${Number(p.quantity)?`<a href="${url}" class="black">Details →</a>`:buy(p)}</article>`;
  }).join('')}</div>`;
  function basket(){
    return `<div class="carttop">${mark}<div><h1>Cart</h1>${count()?back('shop','Shop'):'<a class="black" href="#shop">Shop →</a>'}</div></div>
    ${!count()?'<div class="empty">Your cart is empty.</div>':`<div class="items">${records.filter(qty).map(p=>`
    <article><a href="#shop/${p.uid}"><img src="${picture(p)}" alt="${title(p)}"></a>
    <a href="#shop/${p.uid}">${title(p)}</a>
    <div class="quantity">
    <button aria-label="Decrease quantity" data-id="${p.uid}" data-action="minus">−</button>
    <output>${qty(p)}</output>
    <button aria-label="Increase quantity" data-id="${p.uid}" data-action="plus" ${qty(p)>=Number(p.quantity)?'disabled':''}>+</button>
    </div><strong>${money(qty(p)*p.price)}</strong>
    <button data-id="${p.uid}" data-action="remove" aria-label="Remove item">×</button></article>`).join('')}
    <div class="summary"><span>Subtotal &nbsp; ${money(subtotal())}</span><a class="black" href="#checkout">Checkout</a></div></div>`}`;
  }
  const checkout = () => String.raw`<form id="checkout">
    ${back('cart','Cart')}<h1>Checkout</h1><small>Checkout is in preview. For orders, contact the label. <a href="#contacts">Contacts →</a></small>
    ${records.filter(qty).map(p=>`<p>${title(p)} × ${qty(p)} &nbsp; ${money(qty(p)*p.price)}</p>`).join('')}
    <label>Name<input name="name" required autocomplete="name" pattern=".*\S.*"></label>
    <div class="pair"><label>Email<input type="email" required name="email" autocomplete="email"></label>
    <label>Phone<input type="tel" required name="tel" autocomplete="tel" pattern="(?=(?:\D*\d){7,15}\D*$)[\d \+\(\)\-]+"></label></div>
    <fieldset><legend>Delivery</legend>${rates.map((r,i)=>`<label><input type="radio" name="delivery" required value="${i}" ${i?'':'checked'}>${text(r.name)}</label>`).join('')}</fieldset>
    <label>Delivery address<textarea name="address" autocomplete="street-address" rows="2"></textarea></label>
    <h2>Total &nbsp; <output></output></h2><span class="tariff"></span>
    <p><a href="#offer">Public offer</a> · <a href="#privacy">Privacy policy</a></p>
    <button class="black">Check details</button>${offline}</form>`;
  const pages={
    shop:()=>`<header class="storehead">${mark}<div>${logo}<span>ᗴᐯᗴᖇᘜᖇᗴᗴᑎ ᖇᗴᑕOᖇᗪ ᒪᗩᗷᗴᒪ</span></div><div class="storelinks">${cartLink()}<a href="#delivery">Delivery</a></div></header>${merch()}`,
    releases:()=>`<header class="discography">${mark}<h1>Releases</h1>${logo}</header>${covers(albums)}<div class="endlinks"><a href="#shop">Shop →</a><a href="#subscribe">Subscribe →</a></div>`,
    contacts:()=>`<div class="contact split"><div class="sky">${decor('cloud')}${mark}${decor('tree')}</div>
    <div class="addresses"><p>send an email to plant a seed</p>${label.social[0]}
    <p>or follow us on social media to grow together</p><div class="social">${label.social.slice(1).join('')}</div>
    <a class="join" href="#subscribe">Subscribe →</a></div></div>`,
    subscribe:()=>`<div class="lake split"><div>${mark}${decor('waves')}</div>
    <form id="newsletter"><h1>Subscribe</h1><small>Newsletter offline. <a href="#contacts">Social media →</a></small><div class="send"><input type="email" name="email" placeholder="Your email" aria-label="Your email" required><button aria-label="Check email format" class="black">➤</button></div>${offline}</form></div>`,
    demo:()=>`<div class="demoform split"><div class="camp">${decor('stars')}<h1>Submit a demo</h1>${mark}</div>
    <form id="demoform"><small>Demo submissions are offline. <a href="#contacts">Contacts →</a></small><label>Email<input type="email" name="email" required placeholder="name@example.com"></label>
    <label>Artist<input name="artist" placeholder="Artist or project"></label>
    <label>Track URL<input name="track" type="url" required pattern="https?://.+" placeholder="SoundCloud, Bandcamp, YouTube, etc."></label>
    <label>Message<textarea name="message" rows="3"></textarea></label>
    <button class="black">Check details</button>${offline}</form></div>`,
    delivery:()=>`<article class="delivery"><div class="route">${decor('road')}${mark}${decor('pine')}</div>
    <div><h1>Delivery</h1>${label.delivery.split(/ (?=Часть —|И ещё часть)/).map(t=>`<p>${text(t)}</p>`).join('')}<a href="#shop" class="black">Shop</a> ${cartLink()}</div></article>`,
    cart:basket,checkout,
    events:()=>`<article class="events-page">${back('about','About')}<h1>Events</h1>
    <a class="event" href="https://leveldva-moscow.timepad.ru/event/4353702/" ${outside}><img width="1600" height="872" alt="" src="${label.poster}"><div><time datetime="2026-12-31">31 Dec 2026</time> · Leveldva<h2>Междугодний сеанс</h2><span>Timepad ↗</span></div></a>
    <div class="strip">${label.photos.map((src,i)=>`<a href="${src}" ${outside}><img loading="lazy" width="${label.photoSizes[i][0]}" height="${label.photoSizes[i][1]}" src="${src}" alt="Event photo ${i+1}"></a>`).join('')}</div>
    </article>`,
    about:()=>`<div class="intro"><div>${logo}<p>ᗴᐯᗴᖇᘜᖇᗴᗴᑎ ᖇᗴᑕOᖇᗪ ᒪᗩᗷᗴᒪ🌱</p>
    <h1>Artists and friends<br>Collaborators♾fractal<br>Soundtracks for✨no:w:here</h1><a class="black" href="#events">Events →</a></div>
    <div class="dusk">${decor('stars')}${mark}${decor('cloud')}</div></div>
    <h2 class="kicker">Latest releases</h2>${covers(albums.slice(0,4))}<a href="#releases" class="all">All releases →</a>
    <div class="endlinks"><a href="#shop">Shop →</a><a href="#contacts">Contacts →</a></div>
    <a class="label-art" href="mailto:itsgoodtobeatree@gmail.com"><img src="assets/247f8d7b58-G2B3_LOGO_W.png" loading="lazy" alt="it's good to be a tree">itsgoodtobeatree@gmail.com</a>`
  };
  const legal={privacy:'Privacy policy',offer:'Public offer'};
  const documentPage=key=>`<article class="document" lang="ru"><a class="black" href="${key}.pdf" ${outside}>Original PDF ↗</a>
    ${documents[key].map((pg,i)=>{
      const lines=pg.trim().split('\n');
      const heading=i?'':`<h1>${text(lines.shift().trim())}</h1>`;
      const body=text(lines.join('\n')).replace(/\n(?=[а-яёa-z])/g,' ')
        .replace(/^(\d+\. [А-ЯЁ ]+|ТЕРМИНЫ И ОПРЕДЕЛЕНИЯ|Реквизиты и контактная информация.*)$/gm,'<strong>$1</strong>');
      return `<div>${heading}${body}</div>`;
    }).join('')}</article>`;
  function resolve(hash,from=""){
    const [name,id]=hash.slice(1).split('/');
    if(Object.hasOwn(legal,name))return {name,title:legal[name],html:(from==="#checkout" && count()?back("checkout","Checkout"):"")+documentPage(name)};
    if(!Object.hasOwn(pages,name))return null;
    if(name==='checkout'&&!count())return resolve('#cart');
    const item=scene.objects.find(o=>o.href===name);
    const p=name==='shop'?records.find(r=>String(r.uid)===id):name==='releases'?albums.find(r=>slug(r)===id):null;
    if(p){
      return {name,title:p.title,html:name==='shop'?product(p):album(p,from)};
    }
    return {name,item,title:item?.section||(name==='events'?'Events':'Checkout'),html:pages[name]()};
  }
  return {resolve};
})();
