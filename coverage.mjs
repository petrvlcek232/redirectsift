import Papa from 'papaparse';
import {LIMIT,MAX_BYTES,pathKey,unsafePath} from './checks.mjs';

export const coverageLabels={gap:'Unlisted',review:'Needs review',proposed:'Proposed',existing:'Current rule',live:'Listed live'};
const error=(num,msg)=>Error('Pages CSV, record '+num+'. '+msg);
const urlHeads=['top pages','page','url','page url','landing page','address','path'];
const normalize=s=>s.trim().toLowerCase().replace(/[\s_-]+/g,' ');
function parsePage(raw,n){
 const s=raw.trim();
 if(!s||s.length>8192||/[\s\\\u0000-\u001f\u007f<>"]/.test(s)||s.startsWith('//'))
   throw error(n,'Use a complete URL or a path starting with one slash.');
 let site='', value=s;
 if(!s.startsWith('/')){
   const p=s.match(/^https?:\/\/([^/?#]+)(.*)$/i);
   if(!p||p[1].includes('@'))throw error(n,'Use http or https without credentials, or a path.');
   let u;
   try{u=new URL(s);}catch{throw error(n,'Check the page URL and export again.');}
   site=u.origin;
   value=p[2].startsWith('/')?p[2]:'/'+p[2];
 }
 const path=value.split(/[?#]/,1)[0];
 // Only retain the path. Query strings and fragments are never shown or exported.
 const reason=value!==path?'Parameters or fragment':unsafePath(path)||path.includes('*')?'Unusual path':'';
 return {site,path,reason,value};
}
export function readPages(text){
 if(typeof text!=='string'||!text.trim()||/[\0\uFFFD]/.test(text))throw Error('Use an English UTF-8 Pages CSV with Top pages and Clicks columns.');
 if(text.length>MAX_BYTES||new TextEncoder().encode(text).length>MAX_BYTES)throw Error('Use a Pages CSV up to 16 MiB.');
 const raw=text.replace(/^\uFEFF/,'').trimStart(),first=raw.split(/[\r\n]/,1)[0];
 const delimiter=first.includes('\t')?'\t':first.includes(';')&&!first.includes(',')?';':',';
 const all=[],seen=new Set();
 let fail,site=null,cols=0,p=-1,c=-1,total=0;
 Papa.parse(raw,{delimiter,skipEmptyLines:'greedy',step(row,parser){
   const n=cols?all.length+2:1;
   try{
    if(row.errors.length||row.data.length>150)throw error(n,'Check CSV quotes and keep only the page and click columns if needed.');
    if(!cols){
      const h=row.data.map(normalize);
      const pages=h.flatMap((v,i)=>urlHeads.includes(v)?[i]:[]);
      const clicks=h.flatMap((v,i)=>v==='clicks'?[i]:[]);
      if(pages.length!==1||clicks.length!==1)throw Error('Use the Pages tab, with one “Top pages” or “URL” column and one “Clicks” column. Exclude queries and dates.');
      cols=h.length;p=pages[0];c=clicks[0];return;
    }
    if(all.length>=LIMIT)throw Error('Use up to 100,000 page rows.');
    if(cols!==row.data.length)throw error(n,'Column count changed. Quote numbers with thousands separators.');
    const {site:origin,path,reason,value:fingerprint}=parsePage(row.data[p],n);
    if(site!==null&&site!==origin)throw error(n,'Use a single origin (scheme, host and port), or paths only. Separate sites and protocols before comparing.');
    site=origin;
    const value=row.data[c].trim();
    if(!/^(?:\d+|[1-9]\d{0,2}(?:,\d{3})+)$/.test(value))throw error(n,'Clicks must be a nonnegative whole number. Check the delimiter and number format.');
    const clicks=Number(value.replaceAll(',',''));
    if(!Number.isSafeInteger(clicks+total))throw error(n,'Click total is too large to represent exactly.');
    const key=fingerprint;
    if(seen.has(key))throw error(n,'Repeated page. Supply one row per page for one reporting period.');
    seen.add(key);total+=clicks;
    all.push({n,path,reason,clicks});
   }catch(e){fail=e;parser.abort();}
 }});
 if(fail)throw fail;
 if(!all.length)throw Error('Add at least one page with its click count.');
 return {pages:all,total,site};
}
function classify(r,report,live){
 const manual=why=>({status:'review',reason:why,action:'Inspect this page before deciding on a redirect.'});
 if(r.reason)return manual(r.reason);
 const k=pathKey(r.path),rule=report.sources.get(k);
 if(rule){
   if(rule.from!==r.path)return manual('Path spelling differs');
   if(rule.status==='review')return {...manual(rule.issue),record:rule.number,current:rule.existing};
   return {status:rule.status,reason:rule.issue,record:rule.number,current:rule.existing,destination:rule.destination,
     action:rule.existing?'Test the existing rule before changing it.':'Test the proposed destination before import.'};
 }
 if(live?.has(k)){
   if(!live.exactPaths?.has(r.path))return manual('Live path spelling differs');
   return {status:'live',reason:'Present in live list',action:'Confirm this page is staying at the same address.'};
 }
 if(k==='/')return manual('Store home page');
 return {status:'gap',reason:'No matching source or live path',action:'Check whether it stays, moves or retires. Add a rule only for a relevant replacement.'};
}
export function coverageReport(performance,report,live=null){
 if(!report.sources)throw Error('Run the map check with coverage enabled.');
 const breakdown=Object.fromEntries(Object.keys(coverageLabels).map(k=>[k,{rows:0,clicks:0}]));
 const rows=performance.pages.map(page=>{
   const out={...page,...classify(page,report,live)};
   breakdown[out.status].rows++;
   breakdown[out.status].clicks+=page.clicks;
   return out;
 });
 rows.sort((a,b)=>b.clicks-a.clicks||a.n-b.n);
 return {total:performance.total,rows,breakdown};
}
