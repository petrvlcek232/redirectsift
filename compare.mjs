import Papa from 'papaparse';
import {MAX_BYTES,LIMIT,readTable} from './checks.mjs';

const names={
 start:'Address',end:'Final Address',code:'Status Code 1',final:'Final Status Code',hops:'Number of Redirects',
 loop:'Redirect Loop',temp:'Temp Redirect in Chain',index:'Indexability',why:'Indexability Status',method:'Redirect Type 1',chain:'Chain Type'
};
const required=['start','end','code','final','hops'];
const normalize=s=>s.trim().replace(/[\s_-]+/g,' ').toLowerCase();
const yes=s=>/^(true|yes|1)$/i.test(s);
const bit=s=>/^(true|yes|1|false|no|0|)$/i.test(s);
const status=s=>/^[1-5]\d\d$/.test(s)?Number(s):null;
function address(text,origin=''){
 if(!text||text.length>4096||/[\s\\\u0000-\u001f\u007f#<>"\u202a-\u202e\u2066-\u2069]/u.test(text))return null;
 const absolute=/^https?:\/\/[^/]/i.test(text);
 if(!absolute&&!(origin&&/^\/(?!\/)/.test(text)))return null;
 try{
   const decoded=decodeURIComponent(text);
   if(/[\u0000-\u001f\u007f\\\u202a-\u202e\u2066-\u2069]/.test(decoded)||/(^|\/)\.{1,2}(?:\/|[?#]|$)/.test(decoded))return null;
   const parsed=absolute?new URL(text):new URL(text,origin);
   if(parsed.username||parsed.password||!parsed.hostname||!['https:','http:'].includes(parsed.protocol))return null;
   return parsed;
 }catch{return null;}
}
function root(value,label){
 const raw=String(value||'').trim();
 if(!raw)return '';
 const u=address(raw);
 if(!u||!/^https?:\/\/[^/?#@]+\/?$/i.test(raw)||u.pathname!=='/'||u.search)throw Error('Use an origin like https://store.example for '+label+'. Omit paths, credentials and query strings.');
 return u.origin;
}
function reportColumns(cells){
 const keys=cells.map(normalize),result={};
 for(const [key,name] of Object.entries(names)){
   const idx=keys.indexOf(normalize(name));
   if(idx<0&&required.includes(key))throw Error('Missing “'+name+'”. Choose the English All Redirects CSV with the start, final, status and hop columns.');
   if(idx>=0&&idx!==keys.lastIndexOf(normalize(name)))throw Error('There is more than one “'+name+'” column.');
   result[key]=idx;
 }
 return result;
}
function observedRows(text){
 if(typeof text!=='string'||!text.trim()||/[\0\uFFFD]/.test(text))throw Error('Choose a non-empty UTF-8 All Redirects report.');
 if(text.length>MAX_BYTES||new TextEncoder().encode(text).length>MAX_BYTES)throw Error('The crawl report exceeds 16 MiB. Keep the required columns or split into separate batches.');
 const header=text.replace(/^\uFEFF/,'').trimStart().split(/[\n\r]/,1)[0];
 const delimiter=header.includes('\t')?'\t':header.includes(';')&&!header.includes(',')?';':',';
 const index=new Map(),origins=new Set();
 let columns,count=0,invalid=0,width=0;
 Papa.parse(text,{delimiter,skipEmptyLines:'greedy',step(row,p){
   if(row.errors.length){p.abort();throw Error('Check CSV quoting near crawl record '+(count+(columns?2:1))+'.');}
   const cells=row.data;
   if(cells.length>240){p.abort();throw Error('Limit the report to 240 columns. Keep the first hop and the fixed columns.');}
   if(!columns){columns=reportColumns(cells);width=cells.length;return;}
   if(++count>LIMIT){p.abort();throw Error('Use up to 100,000 rows per crawl report.');}
   const item={};
   for(const [name,i] of Object.entries(columns))item[name]=(cells[i]||'').trim();
   const url=address(item.start);
   if(!url){invalid++;return;}
   origins.add(url.origin);
   item.malformed=width!==cells.length;
   const prev=index.get(url.href);
   if(prev){prev.visits++;return;}
   item.visits=1;
   index.set(url.href,item);
 }});
 if(!count||!index.size)throw Error('The report needs at least one absolute start address using http or https.');
 return {index,origins,count,invalid};
}
function classify(rule,row,duplicate){
 const result=(status,reason)=>({status,reason});
 if(rule.malformed)return result('review','Check the column count in the plan.');
 if(!rule.key||!rule.goal)return result('review','Use a full HTTP URL or a path starting with /. Check the origin, encoding and any fragments.');
 if(duplicate)return result('review','This source appears more than once in the plan.');
 if(rule.key===rule.goal)return result('review','The plan sends the source to itself.');
 if(!row)return result('missing','No matching start address in the report. Check the exact host and path.');
 if(row.visits>1)return result('review','Multiple crawl records for this start address. Keep one measurement.');
 if(row.malformed)return result('review','Check the report column count for this start address.');
 if(yes(row.loop))return result('broken','The report flagged a redirect loop.');
 const start=status(row.code),end=status(row.final);
 const hops=/^\d{1,6}$/.test(row.hops)?Number(row.hops):null;
 if(start>=400)return result('broken','The start address returned HTTP '+start+'.');
 if(end>=400)return result('broken','The final page returned HTTP '+end+'.');
 if(start>=200&&start<300&&hops===0)return result('broken','The start address returned content without the planned redirect.');
 const dest=address(row.end);
 if(!dest||!start||!end||hops===null)return result('review','Incomplete HTTP evidence. Check start and final statuses, full final URL and redirect count.');
 if(hops===0)return result('review','The report shows no redirect. Check the first response.');
 if(!bit(row.loop)||!bit(row.temp))return result('review','Unrecognized loop or temporary redirect value.');
 if(end!==200)return result('review','Expected a final HTTP 200 response.');
 const notes=[];
 if(dest.href!==rule.goal)notes.push('Final URL differs from the plan.');
 if(hops>1)notes.push(hops+' hops. Check intermediate rules.');
 if([302,303,307].includes(start)||yes(row.temp))notes.push('Check the temporary redirect.');
 else if(![301,308].includes(start))notes.push('Expected an HTTP 301 or 308 at the start.');
 if([row.chain,row.method].some(v=>v&&!/^https? redirect(?:s| chain)?$/i.test(v)))notes.push('Check the reported redirect method.');
 if((row.index&&normalize(row.index)!=='indexable')||(row.why&&normalize(row.why)!=='indexable'))notes.push('Review the final page’s indexability.');
 if(notes.length)return result(dest.href!==rule.goal?'wrong':'review',notes.join(' '));
 return result('pass','One permanent hop to the planned URL, ending at HTTP 200.');
}
export function compareMap(map,crawl,config={}){
 const planned=readTable(map,'Expected redirect map');
 const observed=observedRows(crawl);
 const source=root(config.from,'source site'),target=root(config.to,'destination site');
 const relative=planned.some(r=>/^\/(?!\/)/.test(r.from));
 if(relative&&!source&&observed.origins.size!==1)throw Error('The crawl has multiple source sites. Enter the source site or use full URLs in the plan.');
 const inferred=relative&&!source?[...observed.origins][0]:'';
 const occurrences=new Map();
 for(const r of planned){
   const start=address(r.from,source||inferred);
   r.key=start?.href||'';
   r.goal=address(r.to,target||start?.origin)?.href||'';
   if(r.key)occurrences.set(r.key,(occurrences.get(r.key)||0)+1);
 }
 const counts={wrong:0,broken:0,review:0,missing:0,pass:0};
 let extra=0;
 for(const [key,item] of observed.index)if(!occurrences.has(key))extra+=item.visits;
 const rows=planned.map(rule=>{
   const rec=observed.index.get(rule.key);
   const verdict=classify(rule,rec,occurrences.get(rule.key)>1);
   counts[verdict.status]++;
   const single=rec&&rec.visits===1&&!rec.malformed?rec:null;
   return {n:rule.n,from:rule.key||rule.from,expected:rule.goal||rule.to,
     actual:single?.end||'',start:single?.code||'',final:single?.final||'',hops:single?.hops||'',...verdict};
 });
 return {rows,counts,source:relative?(source||inferred):'',inferred:!!inferred,target:planned.some(r=>r.to.startsWith('/'))?target:'',observed:observed.count,extra,invalid:observed.invalid};
}
