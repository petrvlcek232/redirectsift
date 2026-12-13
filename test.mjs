import test from 'node:test';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {analyze,readTable} from './checks.mjs';
const exec=(args)=>spawnSync(process.execPath,['cli.mjs',...args],{encoding:'utf8'});
test('realistic migration fixture and privacy',()=>{
 const r=exec(['example/proposed.csv','--current','example/current.csv','--live','example/live-pages.csv','--json']);
 assert.equal(r.status,1);
 assert.deepEqual(JSON.parse(r.stdout).counts,{ready:8,hold:5,chain:1,review:2,skip:2});
 assert.ok(!r.stdout.includes('/summer'));
});
test('clean map and invalid input',()=>{
 assert.equal(exec(['example/current.csv']).status,0);
 assert.equal(exec(['example/live-pages.csv']).status,2);
});
test('loops, chains, duplicates and reserved paths',()=>{
 const r=analyze(readTable('/this,/that\n/that,/this\n/old,/short\n/short,/final\n/short,/final\n/cart,/basket'));
 assert.deepEqual(r.rows.map(x=>x.status),['hold','hold','chain','ready','skip','hold']);
});
test('existing rule with different target blocks a proposed update',()=>{
 const r=analyze(readTable('/sale,/new-sale'),readTable('/sale,/outlet'));
 assert.equal(r.rows[0].issue,'Would overwrite');
});
test('markdown shares counts without raw file contents',()=>{
 const r=exec(['example/proposed.csv','--current','example/current.csv','--live','example/live-pages.csv','--markdown']);
 assert.equal(r.status,1);
 assert.match(r.stdout,/\*\*7 need a decision\.\*\*/);
 assert.match(r.stdout,/\| Would overwrite \| 1 \|/);
 assert.doesNotMatch(r.stdout,/linen|\/outlet|example\/|\/summer|<script/);
 assert.equal(exec(['example/current.csv','--markdown','--json']).status,2);
});
test('wildcards require review on either side',()=>{
 assert.deepEqual(analyze(readTable('/this/*,/new\n/old,/products/*')).rows.map(r=>r.issue),['Possible wildcard','Possible wildcard']);
});
test('a malformed current export fails without printing the affected URL',async()=>{
 const fs=await import('node:fs'),os=await import('node:os'),path=await import('node:path');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'redirectsift-cli-test-'));
 try{
   const file=path.join(dir,'current.csv');
   fs.writeFileSync(file,'Redirect from,Redirect to\nprivate-name,/secret\n');
   const r=exec(['example/proposed.csv','--current',file,'--json']);
   assert.equal(r.status,2);
   assert.match(r.stderr,/record 2/);assert.doesNotMatch(r.stderr,/private-name|secret/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

import {compareMap} from './compare.mjs';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const plan='example/approved.csv', crawl='example/all-redirects.csv';
const followup=[plan,'--crawl',crawl];
const oneRule='Redirect from,Redirect to\n/p,/ok';
const header='Address,Final Address,Status Code 1,Final Status Code,Number of Redirects';
const measured='https://a.example/p,https://a.example/ok,301,200,1';
test('the after-launch exercise shows why HTTP 200 is insufficient',()=>{
 const r=exec([...followup,'--json']);
 assert.equal(r.status,1);
 const report=JSON.parse(r.stdout);
 assert.deepEqual(report.counts,{wrong:1,broken:1,review:3,missing:1,pass:2});
 assert.equal(report.total,8);assert.equal(report.observed,7);
 assert.equal(report.issues.length,6);
 assert.equal(report.issues.find(i=>i.row===3).status,'wrong');
 assert.equal(report.extra,0);assert.equal(report.invalid,0);
 assert.doesNotMatch(r.stdout+r.stderr,/https?:|example|shirt|products|linen|lookbook|.csv/i);
});
test('comparison Markdown and console output are safe for shared build logs',()=>{
 for (const option of [[],['--markdown']]){
  const r=exec([...followup,...option]);
  assert.equal(r.status,1);assert.match(r.stdout,/2 of 8/);
  assert.match(r.stdout,/Wrong page/i);
  assert.doesNotMatch(r.stdout+r.stderr,/https?:|example|shirt|products|linen|lookbook|.csv/i);
 }
});
test('a direct permanent hop passes, and unrelated observations fail only in strict mode',()=>{
 const dir=mkdtempSync(join(tmpdir(),'redirectsift-after-'));
 try {
  const planned=join(dir,'private-plan.csv'),actual=join(dir,'private-measurements.csv');
  const args=[planned,'--crawl',actual];
  writeFileSync(planned,oneRule);
  const writeRows=(...rows)=>writeFileSync(actual,[header,...rows].join('\n'));
  writeRows(measured);
  assert.equal(exec(args).status,0);
  assert.equal(exec([...args,'--strict']).status,0);
  writeRows(measured,measured.replace('/p,','/extra,'),'unreadable-address,,0,,0');
  const pass=exec([...args,'--json']);
  assert.equal(pass.status,0);const data=JSON.parse(pass.stdout);
  assert.equal(data.extra,1);assert.equal(data.invalid,1);
  assert.doesNotMatch(pass.stdout,/private-|unreadable-address|\/extra/);
  assert.equal(exec([...args,'--strict']).status,1);
  writeRows(measured,measured.replace('a.example/p','b.example/p'));
  assert.equal(exec(args).status,2);
  assert.equal(exec([...args,'--from','https://a.example']).status,0);
  writeRows(measured.replace('a.example/ok','b.example/ok'));
  assert.equal(exec(args).status,1);
  assert.equal(exec([...args,'--to','https://b.example']).status,0);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('reject incomplete files and conflicting modes without printing a URL or user input',()=>{
 for(const a of [[plan,'--crawl',plan],[...followup,'--current','example/current.csv'],[...followup,'--live','example/live-pages.csv'],[...followup,'--from','https://name:secret@a.example'],[...followup,'--to','https://b.example/path'],[...followup,'--json','--markdown'],[plan,'--from','https://a.example'],[plan,'--crawl=']]){
  const r=exec(a);assert.equal(r.status,2);assert.doesNotMatch(r.stderr,/secret|approved\.csv|all-redirects\.csv|a\.example|b\.example/);
 }
});
test('changed status, bad data, multiple observations and missing destinations cannot pass',()=>{
 for(const row of [measured.replace('301','302'),measured.replace('200','410'),measured.replace('/ok','/different'),measured.replace(',1',',2'),measured+'\n'+measured,measured+',extra',measured.replace('/p,','/other,'),measured.replace('200','')]){
  assert.equal(compareMap(oneRule,header+'\n'+row).counts.pass,0);
 }
 assert.equal(compareMap(oneRule,header+'\n'+measured.replace('301','308')).counts.pass,1);
});
test('raw crawl rows cannot inject content or leak domains into summaries',()=>{
 const dir=mkdtempSync(join(tmpdir(),'redirectsift-inputs-'));
 try{
   const planned=join(dir,'a.csv'),actual=join(dir,'b.csv');
   writeFileSync(planned,oneRule);
   writeFileSync(actual,header+'\n'+measured.replace('/ok,','/secret-sku?x=abc,'));
   const r=exec([planned,'--crawl',actual,'--json']);
   assert.equal(r.status,1);assert.doesNotMatch(r.stdout+r.stderr,/abc|secret|a\.example|b\.csv/);
   assert.equal(JSON.parse(r.stdout).issues[0].status,'wrong');
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test('the second measurement accounts for every rule in the same plan',()=>{
 const r=exec([plan,'--crawl','example/recrawl.csv','--strict','--json']);
 assert.equal(r.status,0);
 const x=JSON.parse(r.stdout);
 assert.deepEqual(x.counts,{wrong:0,broken:0,review:0,missing:0,pass:8});
 assert.equal(x.total,x.observed);
 assert.deepEqual(x.issues,[]);
});

import {readPages,coverageReport} from './coverage.mjs';
const coverageArgs=['example/proposed.csv','--current','example/current.csv','--live','example/live-pages.csv','--pages','example/pages.csv'];
test('coverage accounts for all clicks in the same project as the browser sample',()=>{
 const r=exec([...coverageArgs,'--json']);assert.equal(r.status,1);
 const x=JSON.parse(r.stdout);
 assert.deepEqual(x.counts,{ready:8,hold:5,chain:1,review:2,skip:2});
 assert.equal(x.coverage.pages,10);assert.equal(x.coverage.clicks,1000);
 assert.deepEqual(x.coverage.breakdown,{
  gap:{rows:2,clicks:280},review:{rows:2,clicks:228},proposed:{rows:3,clicks:359},existing:{rows:1,clicks:20},live:{rows:2,clicks:113}});
 assert.deepEqual(x.coverage.issues.map(r=>r.row),[2,4,7,9]);
 assert.equal(JSON.parse(exec([...coverageArgs.slice(0,-2),'--json']).stdout).coverage,undefined);
});
test('text, Markdown and JSON never echo searched URLs and raw filenames',()=>{
 const dir=mkdtempSync(join(tmpdir(),'redirectsift-local-'));
 try{
  const path=join(dir,'private-search-export.csv');
  writeFileSync(path,'Top pages,Clicks\nhttps://private.example/replacement?key=hidden,123\nhttps://private.example/unknown-path,94');
  for(const flags of [[],['--markdown'],['--json']]){
   const x=exec(['example/current.csv','--pages',path,...flags]);
   assert.equal(x.status,0);assert.match(x.stdout,/217/);
   assert.doesNotMatch(x.stdout+x.stderr,/private|hidden|key=|unknown-path|replacement\?/i);
  }
  assert.equal(exec(['example/current.csv','--pages',path,'--strict']).status,1);
  writeFileSync(path,'URL,Clicks\n/outlet,16\n/vip,0');
  assert.equal(exec(['example/current.csv','--pages',path,'--strict']).status,0);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('ambiguous data and incompatible switches exit with input errors',()=>{
 for(const a of [[...followup,'--pages','example/pages.csv'],[plan,'--pages',plan],[...coverageArgs,'--from','https://former.example'],[plan,'--pages=']]){
  assert.equal(exec(a).status,2);
 }
 for(const v of ['/same,1\n/same,2','https://one.example/a,1\nhttps://two.example/b,2','https://user:token@private.example/secret,1','/x,1.2','/x,-1','/x,1234560000000000000000','//y,123']){
  assert.throws(()=>readPages('URL,Clicks\n'+v),e=>!(/token|private\.example|secret/.test(e.message)));
 }
});
test('page spelling variants, live pages, missing inputs and non-redirected sources',()=>{
 const live=readTable('URL\n/new\n/keep','Live',true);
 const r=analyze(readTable('/old,/new'),[],live,true);
 const p=readPages('URL;Clicks\n/old;1\n/old/;2\n/old?utm=xxx;3\n/keep;4\n/missing;5\n/;6');
 const x=coverageReport(p,r,live);
 assert.equal(x.total,21);
 assert.deepEqual(x.rows.map(row=>row.status),['review','gap','live','review','review','proposed']);
 assert.ok(!JSON.stringify(x).includes('xxx'));
});
test('a large export counts every page once and rejects row 100001',()=>{
 const input='Page,Clicks\n'+Array.from({length:100000},(_,i)=>'/page-'+i+',10').join('\n');
 const x=readPages(input);
 assert.equal(x.total,1000000);assert.equal(x.pages.length,100000);
 assert.throws(()=>readPages(input+'\n/page-100000,1'),/100,000/);
});

test('a raw mixed crawl cannot confirm a redirect to a 404, redirect or different host',()=>{
 const list=s=>readTable(s,'Live URLs',true);
 for(const bad of [
 'Address,Status Code\nhttps://shop.example/good,200\nhttps://shop.example/gone,404',
 'URL,HTTP status\n/first,301', 'URL,HTTP status code\n/first,',
 'Address,Status Code,Status Code\n/good,200,302',
 'Address,URL\n/good,/wrong',
 'URL\nhttps://shop.example/first\nhttps://another.example/second',
 'URL\nhttps://shop.example/first\nhttp://shop.example/second',
 'URL\nhttps://name:password@shop.example/private',
 'URL\nhttps://shop.example/old/../new',
 'URL\nhttps://shop.example/first\n/second',
 'URL,Title\n/x,hello,extra',
 'URL\nhttps://shop.example/private?customer=token',
 'URL\n/products/a#tab','URL\n/sale*','URL\n//shop.example/x'
 ]){
  assert.throws(()=>list(bad),e=>!(/password|shop\.example|private|customer=|token/.test(e.message)));
 }
 const x=list('Address,Status Code,Title\nhttps://shop.example/good,200,OK\nhttps://shop.example/other,200,OK');
 assert.equal(x.size,2);assert.equal(analyze(readTable('/old,/good'),[],x).counts.ready,1);
});
test('a similar-looking page is not evidence that a specific destination exists',()=>{
 for(const page of ['/new/','/NEW','/new.html','/%6Eew']){
   const x=analyze(readTable('/old,/new'),[],readTable(page,'Live',true),true);
   assert.equal(x.rows[0].status,'review');assert.equal(x.rows[0].issue,'Target spelling');
   assert.equal(x.rows[0].output,'');assert.equal(x.sources.get('/old').status,'review');
 }
 const tied=analyze(readTable('/old,/middle\n/middle,/new'),[],readTable('/NEW','Live',true));
 assert.equal(tied.counts.review,2);
 const exact=analyze(readTable('/old,/new'),[],readTable('/NEW\n/new','Live',true));
 assert.equal(exact.counts.ready,1);
});

test('the portable Shopify SEO skill agrees with the CLI from a standalone directory',async()=>{
 const fs=await import('node:fs/promises'),os=await import('node:os'),path=await import('node:path');
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'redirectsift-skill-'));
 try{
   const skill='skills/shopify-seo-redirect-audit';
   await fs.cp(skill,folder,{recursive:true});
   const executable=path.join(folder,'scripts/redirectsift.mjs');
   const fixtures=(...paths)=>paths.map(x=>x.startsWith('--')?x:path.resolve('example',x));
   const examples=[
     [fixtures('proposed.csv','--current','current.csv','--live','live-pages.csv','--pages','pages.csv','--strict','--json'),1],
     [fixtures('approved.csv','--crawl','all-redirects.csv','--strict','--json'),1],
     [fixtures('approved.csv','--crawl','recrawl.csv','--strict','--json'),0],
     [fixtures('proposed.csv','--current','current.csv','--markdown'),1],
     [fixtures('proposed.csv','--pages','absent.csv','--json'),2],
     [fixtures('approved.csv','--current','current.csv','--crawl','recrawl.csv'),2],
   ];
   for(const [args,code] of examples){
     const result=spawnSync(process.execPath,[executable,...args],{cwd:folder,encoding:'utf8'});
     const cli=exec(args);
     assert.equal(result.status,code);
     assert.equal(cli.status,code);
     assert.equal(result.stdout,cli.stdout);
     assert.equal(result.stderr,cli.stderr);
     assert.doesNotMatch(result.stdout+result.stderr,/\/Users\/|\.example\/|\/products\/|\/collections\/|new-arrivals|absent\.csv/);
     if(args.includes('--pages')&&code===1){
       const parsed=JSON.parse(result.stdout);
       assert.equal(parsed.total,18);
       assert.deepEqual(parsed.coverage.breakdown.gap,{rows:2,clicks:280});
       assert.deepEqual(parsed.coverage.issues.filter(x=>x.status==='gap').map(x=>[x.row,x.clicks]),[[2,248],[9,32]]);
     }
   }
 }finally{await fs.rm(folder,{recursive:true,force:true})}
});

test('The WooCommerce example has two matched paths but only one Shopify candidate',()=>{
 const r=exec(['example/woocommerce/matched.csv','--json']);
 assert.equal(r.status,1);
 const result=JSON.parse(r.stdout);
 assert.deepEqual(result.counts,{ready:1,hold:1,chain:0,review:0,skip:0});
 assert.deepEqual(result.issues.map(x=>[x.row,x.issue]),[[2,'Reserved path']]);
 assert.doesNotMatch(r.stdout,/weekender|linen-shirt|shop\.example|0007/);
});
