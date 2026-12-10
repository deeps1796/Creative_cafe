const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const localDay = () => new Date(Date.now()+19800000).toISOString().slice(0,10);
const fullDate = day => new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(day+'T00:00:00Z'));
const clock = value => {const [h,m]=value.split(':').map(Number); return (h%12||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'am':'pm')};
const el = (tag,content,cls) => {const item=document.createElement(tag); if(content!==undefined)item.textContent=content;if(cls)item.className=cls;return item};
const setError = (target,msg) => {target.textContent=msg;target.hidden=!msg};
const navButton=$('#mobile-nav');
navButton.addEventListener('click',()=>{const open=$('#main-nav').classList.toggle('open'); navButton.setAttribute('aria-expanded',String(open));navButton.setAttribute('aria-label',open?'Close navigation':'Open navigation')});
$('#main-nav').addEventListener('click',()=>{$('#main-nav').classList.remove('open');navButton.setAttribute('aria-expanded','false');navButton.setAttribute('aria-label','Open navigation')});
$$('[data-filter]').forEach(button=>button.addEventListener('click',()=>{$$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));$$('[data-category]').forEach(card=>card.hidden=button.dataset.filter!=='All'&&card.dataset.category!==button.dataset.filter)}));
async function api(path,options={}) {
  const response=await fetch(path,{...options,headers:{'Content-Type':'application/json'},cache:'no-store'});
  const body=await response.json();
  if(!response.ok)throw Error(body.error||'Please try again.');
  return body;
}
const form=$('#reservation-form');
if(form){
  const date=form.elements.date;date.min=localDay();date.addEventListener('focus',()=>date.min=localDay());
  let requestId=crypto.randomUUID();
  form.addEventListener('input',()=>{requestId=crypto.randomUUID();setError($('.error'),'')});
  form.addEventListener('submit',async e=>{
    e.preventDefault(); const send=form.querySelector('[type=submit]'); if(send.disabled)return;
    const data=Object.fromEntries(new FormData(form));data.guests=Number(data.guests);
    send.disabled=true;send.textContent='Saving request…';setError($('.error'),'');
    try{
      await api('/api/reservations',{method:'POST',body:JSON.stringify({...data,id:requestId})});
      try{sessionStorage.setItem('cafe-receipt',JSON.stringify({date:data.date,time:data.time,guests:data.guests,occasion:data.occasion}))}catch{}
      window.location.assign('/thank-you');
    }catch(err){setError($('.error'),err.message||'Your request could not be sent. Please try again.');send.disabled=false;send.textContent=form.elements.occasion?'Request an Occasion':'Request a Table'}
  });
}
if($('#receipt')){try{const info=JSON.parse(sessionStorage.getItem('cafe-receipt'));if(info)$('#receipt').append(el('p',fullDate(info.date)+' · '+clock(info.time)+' IST · '+info.guests+' guest'+(info.guests===1?'':'s')),el('p',(info.occasion?info.occasion+' · ':'')+'Status · Pending'))}catch{}}
if($('#bookings')){
  let rows=[],period='Today',busy=false,saving=false,last='',lastDay='';
  const statusOptions=['Pending','Confirmed','Completed','Cancelled'];
  function render(){
    const today=localDay();
    const list=rows.filter(r=>period==='All'||(period==='Today'?r.date===today:period==='Upcoming'?r.date>today:r.date<today));
    if(period==='Past')list.reverse();
    const box=$('#bookings');box.replaceChildren();
    if(!list.length){const text={Today:'No reservations for today.',Upcoming:'No upcoming reservations.',Past:'No past reservations.',All:'No reservations yet.'};box.append(el('p',text[period],'empty'));return}
    for(const r of list){
      const row=el('article',undefined,'booking-entry'),person=el('div'),details=el('div');
      const phone=el('a',r.mobile);phone.href='tel:'+r.mobile;
      person.append(el('h3',r.name),phone);if(r.occasion)person.append(el('p',r.occasion));details.append(el('p',fullDate(r.date)+' · '+clock(r.time)+' IST'),el('small',r.guests+' guest'+(r.guests===1?'':'s')));
      const label=el('label','Booking status'),select=el('select');
      select.setAttribute('aria-label','Booking status for '+r.name);
      for(const s of statusOptions){const o=el('option',s);o.value=s;o.selected=s===r.status;select.append(o)}
      select.addEventListener('change',async()=>{
        if(saving)return; saving=true;$$('.booking-entry select').forEach(s=>s.disabled=true);
        try{await api('/api/owner/reservations/'+r.id,{method:'PATCH',body:JSON.stringify({status:select.value,previous:r.status})});r.status=select.value;setError($('#owner-error'),'')}
        catch(err){select.value=r.status;setError($('#owner-error'),err.message)}
        finally{saving=false;$$('.booking-entry select').forEach(s=>s.disabled=false);await refresh()}
      });
      label.append(select);row.append(person,details,label);if(r.notes)row.append(el('p','Special requests · '+r.notes,'notes'));box.append(row);
    }
  }
  async function refresh(){
    if(busy||saving)return;busy=true;
    try{const result=await api('/api/owner/reservations');if(saving)return;
      const serialized=JSON.stringify(result);if(last!==serialized||lastDay!==localDay()){last=serialized;lastDay=localDay();rows=result;render()}
      $('#live').textContent='Live · Updated '+new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'}).format(new Date())+' IST';
    }catch(err){$('#live').textContent='Updates paused · Retrying';setError($('#owner-error'),err.message)}finally{busy=false}
  }
  $$('[data-period]').forEach(b=>b.addEventListener('click',()=>{period=b.dataset.period;$$('[data-period]').forEach(t=>t.setAttribute('aria-pressed',String(b===t)));render()}));
  refresh();setInterval(()=>{if(!document.hidden)refresh()},5000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
}
