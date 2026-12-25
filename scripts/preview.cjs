'use strict';
const {createServer}=require('node:http');
const {readFileSync,existsSync}=require('node:fs');
const {join,extname}=require('node:path');

const dist=join(__dirname,'..','dist');
const types={
  '.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.xml':'application/xml','.txt':'text/plain; charset=utf-8','.png':'image/png',
  '.svg':'image/svg+xml','.webmanifest':'application/manifest+json'
};

function previewServer() {
  if (!existsSync(join(dist,'index.html'))) throw Error('请先运行 node scripts/build.mjs');
  return createServer((request,response)=>{
    const path=request.url.split('?')[0];
    const name=path==='/' ? 'index.html' :
      /^\/tools\/[a-z0-9-]+\/?$/.test(path) ? path.slice(1).replace(/\/$/,'')+'.html' : path.slice(1);
    const type=types[extname(name)];
    if (type && /^(?:(?:tools|vendor)\/)?[a-z0-9][a-z0-9.-]*$/i.test(name)) {
      try {
        const content=readFileSync(join(dist,name));
        response.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});
        return response.end(content);
      } catch { /* Unknown paths use the site's error page. */ }
    }
    response.writeHead(404,{'Content-Type':types['.html'],'Cache-Control':'no-store'});
    try {response.end(readFileSync(join(dist,'404.html')));}
    catch {response.end('404');}
  });
}

if (require.main===module) {
  previewServer().listen(8000,'127.0.0.1',()=>console.log('助理猪 · http://127.0.0.1:8000/'));
}
module.exports={previewServer};
