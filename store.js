// The catalogue is a local snapshot. No order or personal data is sent.
const store = (() => {
  const records = inventory.shop;
  const albums = inventory.releases;
  const key = 'g2b3.cart.v1';
  const counts = new Map();
  const drafts = Object.create(null);
  const rates = label.rates.map(line => {
    const [name, price] = line.split('=');
    return {name:name.trim(), price:Number(price || 0)};
  });
  const qty = p => counts.get(p.uid) || 0;
  function set(p,n) {
    const next = Math.min(Number(p.quantity),Math.max(0,Math.trunc(n)));
    if(next) counts.set(p.uid,next);
    else counts.delete(p.uid);
  }
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    records.forEach(p => set(p,saved[p.uid]));
  } catch {}
  function change(id,delta) {
    const p = records.find(r => String(r.uid)===id);
    if(!p) return;
    set(p,delta ? qty(p)+delta : 0);
    try { localStorage.setItem(key,JSON.stringify(Object.fromEntries(counts))); } catch {}
  }
  const count = () => records.reduce((s,p)=>s+qty(p),0);
  const subtotal = () => records.reduce((s,p)=>s+qty(p)*Number(p.price),0);
  const money = n => Number(n).toLocaleString('ru-RU')+' ₽';
  const shipping = () => rates[Number(drafts.checkout?.delivery || 0)] || rates[0];
  function total(form) {
    const rate=shipping();
    form.querySelector('output').textContent=money(subtotal()+rate.price);
    form.querySelector('[name=address]').required=!rate.name.startsWith('Самовывоз');
    form.querySelector('.tariff').textContent=rate.name.startsWith('СДЭК')?'CDEK shipping is charged separately.':'';
  }
  function save(form) {
    drafts[form.id]=Object.fromEntries(new FormData(form));
    if(form.id==='checkout') total(form);
  }
  function restore(parent) {
    for(const f of parent.querySelectorAll('form')) {
      for (const [k,v] of Object.entries(drafts[f.id] || {})) f.elements.namedItem(k).value=v;
      if(f.id==='checkout') total(f);
    }
  }
  const reader=document.querySelector('#reader');
  reader.addEventListener('input',e=>{
    const form=e.target.form;
    if(form){
      save(form);
      form.querySelector('[role=status]').textContent='';
    }
  });
  reader.addEventListener('submit',e=>{
    e.preventDefault();
    save(e.target);
    const note=e.target.querySelector('[role=status]');
    note.textContent='The fields look valid. Nothing was sent.';
    note.scrollIntoView({block:'nearest'});
  });
  return {records,albums,qty,count,subtotal,money,rates,change,save,restore};
})();
