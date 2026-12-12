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
