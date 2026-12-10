import http from 'node:http';
import {mkdirSync} from 'node:fs';
import worker from '../dist/server/index.js';
import {openDB} from './local-db.mjs';
mkdirSync('.runtime',{recursive:true});
const env={DB:openDB('.runtime/preview.sqlite')};
const arg=process.argv.indexOf('--port');
http.createServer(async(req,res)=>{
 try{
   const chunks=[];for await(const chunk of req)chunks.push(chunk);
   const body=Buffer.concat(chunks),headers=new Headers();
   if(req.headers['content-type'])headers.set('content-type',req.headers['content-type']);
   const input=new Request('http://'+req.headers.host+req.url,{method:req.method,headers,body:body.length?body:undefined});
   const output=await worker.fetch(input,env);res.writeHead(output.status,Object.fromEntries(output.headers));res.end(Buffer.from(await output.arrayBuffer()));
 }catch{res.writeHead(500);res.end()}
}).listen(arg===-1?4173:Number(process.argv[arg+1]),'0.0.0.0');
