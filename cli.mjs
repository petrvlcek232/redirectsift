#!/usr/bin/env node
import {readFileSync,statSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {analyze,readTable,MAX_BYTES} from './checks.mjs';
import {compareMap} from './compare.mjs';
import {coverageReport,coverageLabels,readPages} from './coverage.mjs';
function content(file){
 const st=statSync(file);
 if(!st.isFile()||st.size>MAX_BYTES)throw Error('Provide a regular CSV or TSV file up to 16 MiB.');
 return readFileSync(file,'utf8');
}
function load(file,role,pages=false){
 if(!file)return pages?null:[];
 return readTable(content(file),role,pages);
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
const names={wrong:'Wrong page',broken:'Failed',review:'Review',missing:'No result',pass:'Matched'};
function compare(file,v){
 const matched=compareMap(content(file),content(v.crawl),{from:v.from,to:v.to});
 const {rows,observed,counts,extra,invalid}=matched,total=rows.length;
 const issues=rows.filter(r=>r.status!=='pass').map(({n,status,reason})=>({row:n,status,reason}));
 const summary=counts.pass+' of '+total+' planned redirects matched.';
 const quality=observed+' crawl records · '+extra+' outside the plan · '+invalid+' invalid start addresses.';
 if(v.json){
   console.log(JSON.stringify({total,observed,counts,extra,invalid,issues},null,2));
 }else if(v.markdown){
   console.log([
    '## RedirectSift comparison','','**'+summary+'** '+quality,'',
    '| Outcome | Planned rows |','| --- | ---: |',
    ...Object.entries(names).map(([outcome,title])=>'| '+title+' | '+counts[outcome]+' |'),'',
    'Checked the supplied files only. Confirm that the pages contain the intended content.'
   ].join('\n'));
 }else{
   console.log('RedirectSift / '+summary);
   console.log(quality);
   console.log(Object.entries(names).map(([id,label])=>counts[id]+' '+label).join(' | '));
   for(const issue of issues.slice(0,40))console.log('Row '+issue.row+' ['+names[issue.status]+'] '+issue.reason);
   if(issues.length>40)console.log('Showing the first 40 issues. Pass --json for the full list.');
   console.log('Compared files only. No live requests made.');
 }
 return (issues.length||(v.strict&&(extra||invalid)))?1:0;
}
// Expose record numbers and historical counts, never the URLs or filenames.
function summarizeCoverage(report){
 const {rows,total:clicks,breakdown}=report;
 const attention=rows.filter(r=>r.status==='gap'||r.status==='review');
 const issues=attention.map(({n,status,reason,clicks})=>({row:n,status,clicks,reason}));
 return {pages:rows.length,clicks,breakdown,issues};
}
function searchSummary(stats,markdown=false){
 const {pages,clicks,breakdown,issues}=stats;
 const table=Object.entries(coverageLabels).map(([k,label])=>({label,...breakdown[k]}));
 const title=clicks+' historical clicks across '+pages+(pages===1?' page':' pages')+'.';
 const note='Unlisted pages may be staying in place. Historical clicks are not a loss estimate.';
 if(markdown)return [
  '## Search Console coverage','',title,'',
  '| Evidence | Pages | Clicks |','| --- | ---: | ---: |',
  ...table.map(r=>'| '+r.label+' | '+r.rows+' | '+r.clicks+' |'),'',
  note
 ].join('\n');
 return [
  'Search Console / '+title,
  ...table.map(r=>r.label+' · '+r.rows+' pages · '+r.clicks+' clicks'),
  ...issues.slice(0,40).map(r=>'Pages record '+r.row+' ['+coverageLabels[r.status]+'] '+r.clicks+' clicks · '+r.reason),
  ...(issues.length>40?['Showing the first 40 search issues. Pass --json for the full list.']:[]),
  note
 ].join('\n');
}
function run(){
 const {values:v,positionals:args}=parseArgs({allowPositionals:true,options:{
  pages:{type:'string'},crawl:{type:'string'},from:{type:'string'},to:{type:'string'},
  current:{type:'string'},live:{type:'string'},json:{type:'boolean'},markdown:{type:'boolean'},strict:{type:'boolean'},help:{type:'boolean',short:'h'}
 }});
 if(v.help||args.length!==1){
  console.log('Usage: redirectsift proposed.csv [--current existing.csv] [--live inventory.csv] [--pages search-pages.csv] [--json | --markdown] [--strict]\n       redirectsift approved.csv --crawl report.csv [--from origin] [--to origin] [--json | --markdown] [--strict]\nSee https://redirectsift.vercel.app/guide for formats. No network calls.');
  return v.help?0:2;
 }
 if(v.json&&v.markdown)throw Error('Choose either --json or --markdown.');
 if(Object.values(v).includes('')||args[0]==='')throw Error('Missing input. Supply a value for each file or origin.');
 if(v.crawl){
   if(v.current||v.live||v.pages)throw Error('Use --current, --live or --pages before import. Run --crawl separately after launch.');
   return compare(args[0],v);
 }
 if(v.from||v.to)throw Error('Use --from and --to only with --crawl.');
 const live=load(v.live,'Live URLs',true);
 const r=analyze(load(args[0],'Proposed redirects'),current(v.current),live,Boolean(v.pages));
 const coverage=v.pages?summarizeCoverage(coverageReport(readPages(content(v.pages)),r,live)):undefined;
 const issues=r.rows.filter(row=>row.status!=='ready').map(({n,status,issue,advice})=>({row:n,status,issue,advice}));
 if(v.markdown)console.log(markdown(r,issues)+(coverage?'\n\n'+searchSummary(coverage,true):''));
 else if(v.json)console.log(JSON.stringify({total:r.rows.length,counts:r.counts,issues,coverage},null,2));
 else{
  console.log('RedirectSift / '+r.rows.length+' proposed · '+r.existing+' existing · '+r.live+' live paths');
  console.log(Object.entries(r.counts).map(([k,n])=>n+' '+k).join(' | '));
  for(const item of issues.slice(0,40))console.log('Row '+item.row+' ['+item.status+'] '+item.issue+' — '+item.advice);
  if(issues.length>40)console.log('Showing the first 40 issues. Pass --json to list them all.');
  if(coverage)console.log(searchSummary(coverage));
  console.log('No live requests made. Check HTTP responses separately.');
 }
 return (r.counts.hold||r.counts.review||(v.strict&&(issues.length||coverage?.issues.length)))?1:0;
}
try{process.exitCode=run();}catch(e){console.error('RedirectSift: '+(e.code?'Check input files and options ('+e.code+').':e.message));process.exitCode=2;}
