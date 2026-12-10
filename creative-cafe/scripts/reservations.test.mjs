import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {openDB} from './local-db.mjs';
const env={DB:openDB(),OWNER_EMAIL:'owner@example.test'};
const owner={'oai-authenticated-user-id':'owner-test','oai-authenticated-user-email':env.OWNER_EMAIL};
const guest={'oai-authenticated-user-id':'guest-test','oai-authenticated-user-email':'guest@example.test'};
const base='https://cafe.example.test';
const tomorrow=new Date(Date.now()+86400000).toISOString().slice(0,10);
const data={id:crypto.randomUUID(),name:'Sample Guest',mobile:'+91 00000 00000',date:tomorrow,time:'19:30',guests:4,notes:'Window table',occasion:'Birthday'};
const call=(path,method='GET',body,headers={})=>worker.fetch(new Request(base+path,{method,headers:{'content-type':'application/json',...headers},body:body?JSON.stringify(body):undefined}),env);
test('public pages, QR images, styles, fonts and menu photos load',async()=>{
 for(const p of ['/','/book','/occasion','/thank-you','/qr/table.svg','/qr/occasion.svg','/style.css','/app.js','/images/espresso-pour.webp','/images/cafe-interior.webp','/images/croissant.webp','/images/flat-white.webp','/images/iced-coffee.webp','/images/sandwich.webp','/fonts/dm-sans-400-normal.woff'])assert.equal((await call(p)).status,200,p);
 assert.match(await (await call('/occasion')).text(),/name="occasion"/);
 assert.doesNotMatch(await (await call('/book')).text(),/name="occasion"/);
});
test('owner-only route and data authorization',async()=>{
 assert.equal((await call('/owner')).status,302);assert.equal((await call('/owner','GET',null,guest)).status,403);assert.equal((await call('/owner','GET',null,owner)).status,200);
 for(const who of [{},guest]){assert.equal((await call('/api/owner/reservations','GET',null,who)).status,403);assert.equal((await call('/api/owner/reservations/'+data.id,'PATCH',{status:'Confirmed',previous:'Pending'},who)).status,403)}
});
test('table and occasion requests persist, retry safely and support all owner statuses',async()=>{
 const url='/api/reservations',list='/api/owner/reservations';
 for(const change of [{guests:0},{date:'2000-01-01'},{date:'2032-02-31'},{time:'28:61'},{name:' '},{mobile:'oops'},{occasion:'Invalid'}])assert.equal((await call(url,'POST',{...data,...change})).status,400);
 assert.equal((await call(url,'POST',data)).status,201);assert.equal((await call(url,'POST',data)).status,201);
 assert.equal((await call(url,'POST',{...data,name:'different'})).status,409);
 const table={...data,id:crypto.randomUUID(),occasion:'',notes:''};
 assert.equal((await call(url,'POST',table)).status,201);
 let rows=await (await call(list,'GET',null,owner)).json();assert.equal(rows.length,2);
 const row=rows.find(x=>x.id===data.id);assert.equal(row.status,'Pending');assert.equal(row.occasion,'Birthday');assert.equal(row.guests,4);assert.equal(row.notes,'Window table');assert.equal(row.mobile,'+910000000000');
 let previous='Pending';
 for(const status of ['Confirmed','Completed','Cancelled','Pending']){
   assert.equal((await call(list+'/'+data.id,'PATCH',{previous,status},owner)).status,200);
   assert.equal((await (await call(list,'GET',null,owner)).json()).find(x=>x.id===data.id).status,status);
   previous=status;
 }
 assert.equal((await call(list+'/'+data.id,'PATCH',{previous:'Completed',status:'Cancelled'},owner)).status,409);
});
