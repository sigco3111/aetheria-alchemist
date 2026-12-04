import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const root='/downloads/cand';
const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':'application/octet-stream'});r.end(d);});}).listen(8125);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=await b.newPage({viewport:{width:360,height:360}});
page.on('pageerror',e=>console.log('ERR',e.message));
const files=process.argv.slice(2); const out={};
for(const f of files){ await page.goto('http://localhost:8125/r.html'); try{ const s=await page.evaluate(u=>window.render(u),f); const n=f.replace(/[\/.]/g,'_'); fs.mkdirSync('/downloads/cand/t',{recursive:true}); await page.locator('#c').screenshot({path:`/downloads/cand/t/${n}.png`}); out[f]=s; console.log('ok',f,s);}catch(e){console.log('fail',f,e.message.slice(0,100));}}
await b.close(); srv.close();
