const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');const fs=require('fs'),path=require('path');
const T3='/tmp/three170/package',MIME={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png'};
const [q,out]=process.argv.slice(2);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();
await p.route('**/*',async r=>{const u=new URL(r.request().url());let f=null;if(u.hostname==='l.local')f=u.pathname.startsWith('/rb/')?'/tmp'+decodeURIComponent(u.pathname):path.join('/tmp/rbw',u.pathname);else if(u.hostname==='cdn.jsdelivr.net')f=path.join(T3,u.pathname.replace('/npm/three@0.170.0/',''));
 if(f&&fs.existsSync(f))return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}});return r.abort();});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
await p.goto('http://l.local/convert.html?'+q);try{await p.waitForFunction(()=>window.__ready,null,{timeout:300000});}catch(e){errs.push('timeout');}
const r=await p.evaluate(()=>({g:window.__glb,l:window.__log}));if(r.g)fs.writeFileSync(out,Buffer.from(r.g,'base64'));console.log((r.l||[]).join('\n'));console.log(errs.slice(0,5).join('\n'));await b.close();})();
