/* Browser integration tests using a deterministic in-memory mock of the Supabase HTTP API.
 * Run after starting the app with VITE_SUPABASE_URL=https://example.supabase.co
 * VITE_SUPABASE_ANON_KEY=sb_publishable_testing (never use live credentials for this test).
 * npm install --no-save playwright; npx playwright install chromium
 * node tests/share-flow.mjs
 */
import assert from 'node:assert/strict';
import { resolve, sep } from 'node:path';
import { stat } from 'node:fs/promises';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = (process.env.TEST_APP_URL || 'http://localhost:5173').replace(/\/+$/, '');
const staticDir = process.env.TEST_STATIC_DIR ? resolve(process.env.TEST_STATIC_DIR) : null;
const backend = 'https://example.supabase.co';
const user = { id:'aa6cb069-42c6-47d8-9f5e-8bd6073caf0c', email:'tester@example.invalid', aud:'authenticated', role:'authenticated', app_metadata:{}, user_metadata:{}, created_at:'2026-01-01T00:00:00Z' };
const part = x => Buffer.from(JSON.stringify(x)).toString('base64url');
const token=part({alg:'HS256',typ:'JWT'})+'.'+part({sub:user.id,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})+'.test';
const meta={id:'m0000000000000001',owner_id:user.id,title:'Research roadmap',created_at:new Date().toISOString(),updated_at:new Date().toISOString(),node_count:2,preview:{n:[[0,0,80,'#2563eb'],[220,0,54,'#8b93a1']],e:[[0,1]]}};
let map={...meta,data:{title:meta.title,nodes:[{id:'node1',label:'Research',x:0,y:0,r:80,color:'#2563eb',description:'Main topic',images:[]},{id:'node2',label:'Methods',x:220,y:0,r:54,color:'#8b93a1',description:'Field work',images:[]}],edges:[{id:'edge1',from:'node1',to:'node2',type:'hier'}],refs:[],settings:{levelColors:['#2563eb','#8b93a1','#f08a24']}}};
let share=null,failPublish=false,requests=[];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const errors=[];
async function context(owner=false,opts={}){
  const c=await browser.newContext({viewport:{width:1280,height:800},...opts});
  if(staticDir)await c.route(base+'/**',async route=>{
    const pathname=new URL(route.request().url()).pathname;
    const rootPath=new URL(base+'/').pathname;
    const relative=decodeURIComponent(pathname.slice(rootPath.length))||'index.html';
    const file=resolve(staticDir,relative);
    if(!file.startsWith(staticDir+sep))return route.fulfill({status:403,body:'Forbidden'});
    try{if(!(await stat(file)).isFile())throw Error('not a file');return route.fulfill({path:file})}
    catch{return route.fulfill({status:404,body:'Missing static file: '+relative})}
  });
  await c.route(backend+'/**',async route=>{
    const r=route.request(),u=new URL(r.url()),method=r.method(),p=u.pathname;
    const authorized=r.headers().authorization==='Bearer '+token;
    const payload=()=>r.postDataJSON();
    const reply=(data,status=200)=>route.fulfill({status,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'},body:JSON.stringify(data)});
    if(method==='OPTIONS')return reply(null,200);
    requests.push({method,p,authorized});
    if(p.includes('/auth/v1/user'))return reply(user);
    if(p.endsWith('/rpc/get_shared_map'))return reply(share&&payload().p_id===share.id?share.sealed:null);
    if(p.endsWith('/rpc/bubble_map_schema_version'))return reply(1);
    if(!authorized)return reply({code:'42501',message:'Permission denied'},403);
    const accept=r.headers().accept||'',one=accept.includes('vnd.pgrst.object');
    const result=rows=>reply(one?(rows[0]||null):rows);
    if(p.endsWith('/maps')){
      if(method==='GET')return result([map]);
      if(method==='POST'){map={...map,...payload()};return reply(null,201)}
    }
    if(p.endsWith('/map_shares')){
      if(method==='GET')return result(share?[share]:[]);
      if(method==='POST'||method==='PATCH'){
        if(failPublish)return reply({code:'23514',message:'Simulated write failure'},400);
        if(method==='POST'&&share)return reply({code:'23505',message:'Duplicate'},409);
        if(method==='PATCH'&&(!share||u.searchParams.get('id')!=='eq.'+share.id))return reply({code:'PGRST116',message:'Changed'},406);
        share={...share,...payload()};return result([{id:share.id}]);
      }
      if(method==='DELETE'){
        const old=share;share=null;return result(old?[{id:old.id}]:[]);
      }
    }
    console.error('Unexpected mock request',method,p);return reply({message:'Unhandled test request'},500);
  });
  if(owner)await c.addInitScript(({token,user,base})=>{
    if(location.origin!==new URL(base).origin)return;
    localStorage.setItem('bubble-map-auth',JSON.stringify({access_token:token,refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user}));
    localStorage.setItem('bubble-map-welcomed:'+user.id,'1');
  },{token,user,base});
  c.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  return c;
}
async function waitVisible(p,id){await p.locator(id).waitFor({state:'visible',timeout:15000})}
async function click(p,id){await p.locator(id).click()}
async function visitor(url,expected='active'){
  const c=await context(false),p=await c.newPage();
  await p.goto(url);
  if(expected==='active'){
    await waitVisible(p,'#roBadge');await p.locator('#gate').waitFor({state:'hidden'});
    assert.equal(await p.locator('#title').inputValue(),map.data.title);
    assert.equal(await p.locator('#bAdd').isVisible(),false);assert.equal(await p.locator('#signin').isVisible(),false);
  }else{
    await waitVisible(p,'#gate');await p.waitForFunction(()=>document.querySelector('#gT').textContent.includes('no longer active'));
  }
  await c.close();
}
try{
  const c=await context(true),p=await c.newPage();
  await p.goto(base+'/#map-'+map.id);await waitVisible(p,'#bShare');await p.locator('#gate').waitFor({state:'hidden'});
  await click(p,'#bShare');await waitVisible(p,'#shCreate');await click(p,'#shCreate');await waitVisible(p,'#shOn');
  const first=await p.locator('#shUrl').inputValue();assert.match(first,/#view-[a-f0-9]{24}-[a-f0-9]{64}$/);
  assert.equal(first.split('#')[0],base+'/','Share URL must preserve the deployed repository path');
  // Test a real Chromium clipboard write, not only the status message.
  await c.grantPermissions(['clipboard-read','clipboard-write'],{origin:new URL(base).origin});
  await click(p,'#shCopy');await p.waitForFunction(()=>document.querySelector('#shCopyLabel').textContent==='Copied!');
  assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),first);
  await visitor(first);console.log('PASS: publish, real clipboard, anonymous Explore mode');
  // Force both automated clipboard paths to fail; the full URL must remain selected.
  await p.evaluate(()=>{Object.defineProperty(navigator.clipboard,'writeText',{configurable:true,value:async()=>{throw Error('blocked')}});document.execCommand=()=>false});
  await click(p,'#shCopy');await p.waitForFunction(()=>document.querySelector('#shCopyFeedback').textContent.includes('Clipboard blocked'));
  assert.equal(await p.locator('#shUrl').evaluate(el=>el.selectionEnd-el.selectionStart),first.length);
  console.log('PASS: denied clipboard selects entire link and reports fallback');
  await click(p,'#shX');await p.locator('#title').fill('Updated research roadmap');await click(p,'#bShare');await waitVisible(p,'#shOn');await click(p,'#shUpdate');await p.waitForFunction(()=>document.querySelector('#shState').textContent.includes('Up to date'));
  assert.equal(await p.locator('#shUrl').inputValue(),first);await visitor(first);
  console.log('PASS: update changes snapshot but preserves URL');
  failPublish=true;await click(p,'#shNew');await click(p,'#shNew');await waitVisible(p,'#shErr');assert.equal(await p.locator('#shUrl').inputValue(),first);await visitor(first);failPublish=false;
  console.log('PASS: failed replacement keeps previous URL active');
  await click(p,'#shNew');await click(p,'#shNew');await p.waitForFunction(old=>document.querySelector('#shUrl').value!==old,first);
  const second=await p.locator('#shUrl').inputValue();assert.notEqual(second,first);await visitor(first,'inactive');await visitor(second);
  console.log('PASS: successful replacement invalidates previous URL');
  await p.screenshot({path:process.env.TEST_SCREENSHOT||'/tmp/bubble-share-desktop.png'});
  await p.setViewportSize({width:375,height:812});await p.screenshot({path:process.env.TEST_MOBILE_SCREENSHOT||'/tmp/bubble-share-mobile.png'});
  assert.equal(await p.locator('#share .modal').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
  await click(p,'#shRevoke');await click(p,'#shRevoke');await waitVisible(p,'#shCreate');await visitor(second,'inactive');
  console.log('PASS: revocation and mobile dialog layout');
  assert(requests.some(x=>x.p.endsWith('/rpc/get_shared_map')&&!x.authorized));
  assert.deepEqual(errors,[]);
  console.log('All share workflow tests passed with mock Supabase API.');
}finally{await browser.close()}
