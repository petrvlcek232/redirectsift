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
