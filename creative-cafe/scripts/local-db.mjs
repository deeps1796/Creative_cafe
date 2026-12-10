import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function openDB(path=':memory:'){
 const db=new DatabaseSync(path);
 if(!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='reservations'").get())db.exec(readFileSync(new URL('../drizzle/0000_reservations.sql',import.meta.url),'utf8'));
 return {prepare(query){
   const stmt=db.prepare(query);
   function bound(values){return {
     bind:(...args)=>bound(args),
     first:()=>stmt.get(...values),
     all:()=>({results:stmt.all(...values)}),
     run:()=>({meta:stmt.run(...values)})
   }}
   return bound([]);
 }};
}
