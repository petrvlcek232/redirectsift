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
