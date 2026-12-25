'use strict';
// Check the built site at an HTTP origin, then remove the server entirely.
const assert=require('node:assert/strict');
const {previewServer}=require('../scripts/preview.cjs');
const guides=require('../scripts/tool-guides.json');
const {setTimeout:sleep}=require('node:timers/promises');
const {runBrowser}=require('./edge-helper.cjs');

const server=previewServer();
async function stop() {
  if (!server.listening) return;
  await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});
}

async function test() {
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  try {
    const sitemap=await (await fetch(origin+'/sitemap.xml')).text();
    assert.equal(sitemap.match(/<loc>/g)?.length,25);
    for (const {slug,id} of guides) {
      const path='/tools/'+slug;
      const page=await fetch(origin+path,{redirect:'error'});
      assert.equal(page.status,200,path);
      assert.ok((await page.text()).includes('data-tool-page="'+id+'"'),path);
      assert.ok(sitemap.includes(path+'</loc>'),path);
    }
    assert.equal((await fetch(origin+'/tools/unknown')).status,404);
    console.log('24 clean tool URLs and sitemap passed');
    await runBrowser(async({evaluate,cmd,viewport})=>{
      async function wait(condition,label) {
        for (let i=0;i<160;i++) {
          try { if (await evaluate(condition)) return; }
          catch (error) { if (!/context/i.test(error.message)) throw error; }
          await sleep(100);
        }
        throw Error(label);
      }
      await wait(()=>!!navigator.serviceWorker.controller,'Service worker did not take control');
      assert.equal(await evaluate(()=>document.querySelectorAll('#cards [data-open]').length),24);
      assert.equal(await evaluate(()=>document.querySelectorAll('#guideIndex a').length),24);
      await evaluate(()=>{
        document.querySelector('#customize').click();
        document.querySelector('#personalDialog .pdItem button:last-child').click();
        document.querySelector('#personalDialog .pdFooter .pdPrimary').click();
      });
      assert.equal(await evaluate(()=>document.querySelectorAll('#cards [data-open]').length),23);
      await stop();
      await viewport(375,812,true);
      async function navigate(path) {
        const {result}=await cmd('Page.navigate',{url:origin+path});
        assert.ok(!result.errorText,result.errorText);
        await wait('location.pathname==='+JSON.stringify(path)+' && document.readyState==="complete"','Offline page failed '+path);
        assert.ok(await evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow '+path);
      }
      await navigate('/tools/image-compress');
      assert.ok(await evaluate(()=>document.querySelector('body').dataset.toolPage==='compress' &&
        !!document.querySelector('#work input[type=file]') && document.querySelectorAll('#instructions li').length===3));
      await evaluate(()=>document.querySelector('#saveTool').click());
      await navigate('/tools/pdf-merge');
      assert.ok(await evaluate(()=>!!document.querySelector('#work input[type=file]')));
      assert.ok(await evaluate(async()=> (await fetch('vendor/pdf-lib-1.17.1.min.js')).ok));
      await navigate('/');
      assert.equal(await evaluate(()=>document.querySelectorAll('#cards [data-open]').length),23);
      assert.ok(await evaluate(()=>{
        document.querySelector('#favorites').click();
        return !!document.querySelector('#cards [data-open="compress"]');
      }));
      console.log('Offline workbench, mobile tool pages, local PDF library and preferences passed');
    },{target:origin+'/'});
  } finally { await stop(); }
}
test().catch(error=>{console.error(error);process.exitCode=1;});
