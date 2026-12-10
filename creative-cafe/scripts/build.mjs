import {build} from 'esbuild';
import {readdir,readFile,mkdir,cp} from 'node:fs/promises';
import {extname,join} from 'node:path';
const assets={};
const types={'.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.woff':'font/woff','.txt':'text/plain'};
async function collect(dir,prefix=''){
 for(const entry of await readdir(dir,{withFileTypes:true})){
   const key=prefix+'/'+entry.name,file=join(dir,entry.name);
   if(entry.isDirectory())await collect(file,key);
   else assets[key]={data:(await readFile(file)).toString('base64'),type:types[extname(file)]};
 }
}
await collect('public');
await mkdir('dist/server',{recursive:true});
await build({entryPoints:['src/worker.js'],bundle:true,platform:'browser',target:'es2022',format:'esm',outfile:'dist/server/index.js',banner:{js:'const ASSETS='+JSON.stringify(assets)+';'}});
await cp('.openai','dist/.openai',{recursive:true});
await cp('drizzle','dist/drizzle',{recursive:true});
