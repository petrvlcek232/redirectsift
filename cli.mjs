#!/usr/bin/env node
import {readFileSync,statSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {analyze,readTable,MAX_BYTES} from './checks.mjs';
function load(file,role,pages=false){
 if(!file)return pages?null:[];
 const st=statSync(file);
 if(!st.isFile()||st.size>MAX_BYTES)throw Error('Provide a regular CSV or TSV file up to 16 MiB.');
 return readTable(readFileSync(file,'utf8'),role,pages);
}
function current(file){
 const rows=load(file,'Current redirects');
 const bad=rows.find(r=>r.malformed||!/^\/(?!\/)/.test(r.from)||!r.to);
 if(bad)throw Error('Check record '+bad.n+' in Current redirects. Provide the original Shopify export.');
 return rows;
}
function markdown(r,issues){
 const totals={};
 for(const {issue} of issues)totals[issue]=(totals[issue]||0)+1;
 const table=Object.entries(totals).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 const {counts:c}=r;
 return [
  '## RedirectSift review','',
  'Proposed redirects · '+r.rows.length+'  \nExisting rules · '+r.existing+'  \nSupplied live paths · '+r.live,'',
  '**'+(c.hold+c.review)+(c.hold+c.review===1?' needs':' need')+' a decision.** '+c.ready+' direct, '+c.chain+(c.chain===1?' chain':' chains')+' to shorten, '+c.skip+' repeated.','',
  ...(table.length?['| Reason | Rows |','| --- | ---: |',...table.map(([i,num])=>'| '+i+' | '+num+' |'),'']:[]),
  'Static file check only. Verify live status codes and final pages separately.'
 ].join('\n');
}
function run(){
 const {values:v,positionals:args}=parseArgs({allowPositionals:true,options:{
  current:{type:'string'},live:{type:'string'},json:{type:'boolean'},markdown:{type:'boolean'},strict:{type:'boolean'},help:{type:'boolean',short:'h'}
 }});
 if(v.help||args.length!==1){
  console.log('Usage: redirectsift proposed.csv [--current existing.csv] [--live pages.csv] [--json | --markdown] [--strict]\nSee https://redirectsift.vercel.app/guide for formats. No network calls.');
  return v.help?0:2;
 }
 if(v.json&&v.markdown)throw Error('Choose either --json or --markdown.');
 const r=analyze(load(args[0],'Proposed redirects'),current(v.current),load(v.live,'Live URLs',true));
 const issues=r.rows.filter(row=>row.status!=='ready').map(({n,status,issue,advice})=>({row:n,status,issue,advice}));
 if(v.markdown)console.log(markdown(r,issues));
 else if(v.json)console.log(JSON.stringify({total:r.rows.length,counts:r.counts,issues},null,2));
 else{
  console.log('RedirectSift / '+r.rows.length+' proposed · '+r.existing+' existing · '+r.live+' live paths');
  console.log(Object.entries(r.counts).map(([k,n])=>n+' '+k).join(' | '));
  for(const item of issues.slice(0,40))console.log('Row '+item.row+' ['+item.status+'] '+item.issue+' — '+item.advice);
  if(issues.length>40)console.log('Showing the first 40 issues. Pass --json to list them all.');
  console.log('No live requests made. Check HTTP responses separately.');
 }
 return (r.counts.hold||r.counts.review||(v.strict&&issues.length))?1:0;
}
try{process.exitCode=run();}catch(e){console.error('RedirectSift: '+(e.code?'Check input files and options ('+e.code+').':e.message));process.exitCode=2;}
