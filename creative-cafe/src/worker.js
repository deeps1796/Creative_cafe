import qrcode from './vendor/qrcode.mjs';
import {home,thanks,owner,denied,bookingPage} from './views.js';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff'}});
const html=(body,status=200)=>new Response(body,{status,headers:{'content-type':'text/html; charset=utf-8','cache-control':'private, no-store','referrer-policy':'strict-origin-when-cross-origin','x-content-type-options':'nosniff'}});
const bad=(message,status=400)=>json({error:message},status);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const statuses=['Pending','Confirmed','Completed','Cancelled'];
const trim=v=>typeof v==='string'?v.trim():'';
const isOwner=(req,env)=>!!env.OWNER_EMAIL&&!!req.headers.get('oai-authenticated-user-id')&&req.headers.get('oai-authenticated-user-email')?.toLowerCase()===env.OWNER_EMAIL.trim().toLowerCase();
async function read(req){if(!req.headers.get('content-type')?.includes('application/json'))return null;try{const raw=await req.text();if(raw.length>7000)return null;const val=JSON.parse(raw);return val&&typeof val==='object'&&!Array.isArray(val)?val:null}catch{return null}}
async function reserve(req,env){
 const d=await read(req);if(!d)return bad('Please check your request and try again.');
 const {id,date,time,guests}=d,name=trim(d.name),mobile=trim(d.mobile).replace(/[\s()-]/g,''),notes=trim(d.notes);
 if(!uuid.test(id))return bad('Please reload the page and try again.');
 if(!name||name.length>100)return bad('Enter your name (up to 100 characters).');
 if(!/^\+?\d{7,15}$/.test(mobile))return bad('Enter a valid mobile number, including the country code if needed.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return bad('Choose a valid date and time.');
 const instant=Date.parse(date+'T'+time+':00+05:30');
 if(!Number.isFinite(instant)||new Date(instant+19800000).toISOString().slice(0,10)!==date)return bad('Choose a valid reservation date.');
 if(!Number.isInteger(guests)||guests<1||guests>999)return bad('Enter a guest count between 1 and 999.');
 if(notes.length>1000)return bad('Keep special requests to 1,000 characters or fewer.');
 const occasion=trim(d.occasion);
 if(!['','Birthday','Anniversary','Other celebration'].includes(occasion))return bad('Choose a valid occasion.');
 const fields=[name,mobile,date,time,guests,notes,occasion];
 const existing=()=>env.DB.prepare('SELECT name,mobile,date,time,guests,notes,occasion FROM reservations WHERE id=?').bind(id).first();
 const match=r=>r&&[r.name,r.mobile,r.date,r.time,r.guests,r.notes,r.occasion].every((v,i)=>v===fields[i]);
 const saved=json({saved:true},201);const prior=await existing();if(prior)return match(prior)?saved:bad('Please reload and submit a new request.',409);
 if(instant<=Date.now())return bad('Choose a future date and time in Hyderabad.');
 const result=await env.DB.prepare('INSERT INTO reservations (id,name,mobile,date,time,guests,notes,occasion) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(id,...fields).run();
 if(result.meta.changes===0&&!match(await existing()))return bad('Please reload and submit a new request.',409);
 return saved;
}
export default {async fetch(req,env){
 const {pathname,origin}=new URL(req.url),path=pathname.replace(/\/$/,'')||'/';
 try{
   if(!['GET','HEAD'].includes(req.method)&&req.headers.has('origin')&&req.headers.get('origin')!==origin)return bad('This request could not be verified.',403);
   if(path==='/api/reservations'&&req.method==='POST')return await reserve(req,env);
   if(path==='/owner'){
     if(!req.headers.get('oai-authenticated-user-id'))return new Response(null,{status:302,headers:{location:'/signin-with-chatgpt?return_to=%2Fowner','cache-control':'no-store'}});
     return isOwner(req,env)?html(owner):html(denied,403);
   }
   if(path.startsWith('/api/owner/')){
     if(!isOwner(req,env))return bad('Sign in with the site owner account to view reservations.',403);
     if(path==='/api/owner/reservations'&&req.method==='GET'){
       const result=await env.DB.prepare('SELECT id,name,mobile,date,time,guests,notes,occasion,status FROM reservations ORDER BY date,time,created_at,id').all();
       return json(result.results);
     }
     const id=path.split('/').pop();
     if(req.method==='PATCH'&&path==='/api/owner/reservations/'+id&&uuid.test(id)){
       const d=await read(req);if(!statuses.includes(d?.status)||!statuses.includes(d?.previous))return bad('Choose a valid booking status.');
       const res=await env.DB.prepare('UPDATE reservations SET status=? WHERE id=? AND status=?').bind(d.status,id,d.previous).run();
       return res.meta.changes?json({saved:true}):bad('This booking changed. Review the latest status and try again.',409);
     }
   }
   if(req.method==='GET'||req.method==='HEAD'){
     if(path==='/qr/table.svg'||path==='/qr/occasion.svg'){
       const code=qrcode(0,'M');code.addData(origin+(path==='/qr/table.svg'?'/book':'/occasion'));code.make();
       return new Response(code.createSvgTag({cellSize:6,margin:24}),{headers:{'content-type':'image/svg+xml','cache-control':'public, max-age=86400'}});
     }
     if(path==='/book'||path==='/occasion')return html(bookingPage(path==='/occasion'));
     if(path==='/')return html(home);if(path==='/thank-you')return html(thanks);
     if(Object.hasOwn(ASSETS,path)){
       const a=ASSETS[path];return new Response(req.method==='HEAD'?null:Uint8Array.from(atob(a.data),c=>c.charCodeAt(0)),{headers:{'content-type':a.type,'cache-control':'public, max-age=3600','x-content-type-options':'nosniff'}});
     }
   }
   return bad('Page not found.',404);
 }catch{return bad('The café could not load or save this request. Please try again shortly.',503)}
}};
