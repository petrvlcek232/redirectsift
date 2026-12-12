import Papa from 'papaparse';
export const LIMIT = 100000;
export const MAX_BYTES = 16*1024*1024;
const header = s => (s || '').trim().toLowerCase().replace(/[\s_-]+/g,' ');
const heads = [['redirect from','source','source url','old url','from','old path','source path'],['redirect to','destination','destination url','new url','to','new path','target','target url','destination path']];
export function readTable(text, label='Proposed redirects', inventory=false){
  if(typeof text !== 'string'||!text.trim()) throw Error(label+' is empty. Choose a file with data rows.');
  if(text.length>MAX_BYTES || new TextEncoder().encode(text).length>MAX_BYTES) throw Error(label+' exceeds 16 MiB. Use a smaller UTF-8 file.');
  if(/[\0\uFFFD]/.test(text)) throw Error(label+' needs UTF-8 encoding. Re-export as CSV UTF-8.');
  const first=text.replace(/^\uFEFF/,'').trimStart().split(/[\n\r]/,1)[0];
  const delimiter=first.includes('\t')?'\t':first.includes(';')&&!first.includes(',')?';':',';
  const data=[];
  Papa.parse(text,{delimiter,skipEmptyLines:'greedy', step(row,p){
    if(row.errors.length){p.abort();throw Error(label+' has a broken quote near record '+(data.length+1)+'. Check the CSV and try again.');}
    if(data.length>LIMIT || row.data.length>150){p.abort();throw Error('Use up to 100,000 rows and 150 columns per file.');}
    data.push(row.data);
  }});
  const names=(data[0]||[]).map(header);
  if(inventory){
    const paths=names.flatMap((n,i)=>['address','url','path','page','top pages','landing page','live url'].includes(n)?[i]:[]);
    const statuses=names.flatMap((n,i)=>['status code','http status','http status code'].includes(n)?[i]:[]);
    if(paths.length>1||statuses.length>1)throw Error('Use one Address or URL column and at most one HTTP status code column for live pages.');
    const idx=paths[0]??-1,status=statuses[0]??-1;
    const set=new Set(),exactPaths=new Set();
    let site=null;
    for(const [i,row] of data.entries()){
      if(i===0&&idx>=0)continue;
      if(idx<0&&row.length!==1)throw Error('Add a URL or Address header to your list of live pages.');
      if(row.length!==names.length)throw Error('Live pages, record '+(i+1)+'. The number of columns changed. Check CSV quoting.');
      if(status>=0&&row[status].trim()!=='200')throw Error('Live pages, record '+(i+1)+'. Filter the crawl to final HTTP 200 pages. Use the crawl comparison for redirect responses.');
      let val=(row[Math.max(idx,0)]||'').trim(),origin='';
      if(/[?#*]/.test(val))throw Error('Live pages, record '+(i+1)+'. Supply the verified base path without a query, fragment or wildcard.');
      if(/^https?:\/\//i.test(val)){
        const parts=val.match(/^https?:\/\/([^/]+)(.*)$/i);
        if(!parts||/[@\s\\\u0000-\u001f\u007f]/.test(parts[1]))throw Error('Live pages, record '+(i+1)+'. Use full URLs without credentials.');
        try {origin=new URL(val).origin;}catch{throw Error('Live pages, record '+(i+1)+'. Check the URL.');}
        val=parts[2]||'/';
      }
      if(site!==null&&site!==origin)throw Error('Live pages, record '+(i+1)+'. Use one origin (scheme, host and port), or paths only. Separate different stores.');
      site=origin;
      if(!/^\/(?!\/)/.test(val)||unsafe(val))throw Error('Invalid live page at record '+(i+1)+'. Use full URLs or paths starting with /.');
      set.add(key(val));exactPaths.add(val);
    }
    if(!set.size||data.length-Number(idx>=0)>LIMIT) throw Error('Include 1 to 100,000 live paths.');
    Object.defineProperty(set,'exactPaths',{value:exactPaths});
    return set;
  }
  const pos=heads.map(aliases=>names.flatMap((v,i)=>aliases.includes(v)?[i]:[]));
  const raw=pos.every(p=>!p.length)&&data[0]?.length===2&&/^(\/|https?:\/\/)/i.test(names[0]);
  if(!raw&&pos.some(p=>p.length!==1))throw Error(label+' needs one “Redirect from” and one “Redirect to” header. Use the template or paste two columns starting with /.');
  const cols=raw?[0,1]:pos.map(p=>p[0]);
  if(data.length<=Number(!raw))throw Error(label+' only has a header. Add at least one redirect.');
  if(data.length-Number(!raw)>LIMIT)throw Error('Use up to 100,000 redirects per file.');
  return data.slice(raw?0:1).map((cells,i)=>({
    n:i+(raw?1:2), from:(cells[cols[0]]||'').trim(), to:(cells[cols[1]]||'').trim(),
    malformed:cells.length!==names.length
  }));
}
function unsafe(s){
  if(s.length>2048||/[\s\\\u0000-\u001f\u007f<>^|{}"\u202a-\u202e\u2066-\u2069]/u.test(s)||/\/{2}|%(?:0[0-9a-f]|1[0-9a-f]|2f|5c|7f|25|3f|23)/i.test(s))return true;
  try {const d=decodeURIComponent(s);return /(^|\/)\.{1,2}(\/|$)|[\\\u0000-\u001f\u007f<>|{}"\u202a-\u202e\u2066-\u2069]/.test(d);}
  catch{return true;}
}
function key(s){
  try{s=decodeURIComponent(s);}catch{}
  return s.normalize('NFC').toLowerCase().replace(/\/+$/,'').replace(/\.html$/,'')||'/';
}
function verdict(status,issue,advice){return {status,issue,advice};}
const held=(issue,msg)=>verdict('hold',issue,msg);
const review=(issue,msg)=>verdict('review',issue,msg);
const clean=verdict('ready','Direct','Check that the old URL is broken and the new page is live.');
function pathCheck(r){
  if(r.malformed)return held('Column count','Check for missing fields or unquoted commas in this CSV record.');
  if(!r.from||!r.to)return held('Missing value','Supply both the source path and the destination.');
  if(!r.from.startsWith('/')||unsafe(r.from))return held('Invalid source','Use a single leading slash, no domain, no whitespace and valid path encoding.');
  if(r.from.includes('*')||r.to.includes('*'))return review('Possible wildcard','Check each literal source and target. Pattern rules require manual review.');
  if(/[?#]/.test(r.from))return review('Query or fragment','Match the base page separately. Test parameters and fragments on the storefront.');
  const k=r.k;
  const local=k.replace(/^\/[a-z]{2}(?:-[a-z]{2})?(?=\/)/i,'');
  if(k==='/'||local==='/404'||k==='/404')return held('Store system page','Leave the storefront root and the error page out of this import.');
  for(const p of [k,local]){
    if(/^\/(?:apps|application|carts?|orders|services|shop)/.test(p)||
       /^\/(?:a|community|tools)(?:\/|$)/.test(p)||
       /^\/(?:products|collections(?:\/(?:vendors|types|all))?)$/.test(p))
      return held('Reserved path','Remove this Shopify system path or verify the prefix with Shopify before importing.');
    if(/^\/collections\/[^/]+\/[^/]+$/.test(p))
      return held('Collection filter','Shopify treats this as a collection tag path. Check the collection template instead.');
    if(/^\/(?:account|admin|checkout|checkouts|search|policies)(\/|$)/.test(p)||/\/(?:shop|services)$/.test(p))
      return review('Storefront route','Verify that the source is not controlled by the platform or customer accounts.');
  }
  if(/^https?:\/\//i.test(r.to)){
    try{const u=new URL(r.to); if(!u.host||u.username||u.password||/[\s\\]/.test(r.to))throw Error();}
    catch{return held('Invalid URL','Fix the destination URL.');}
    return review('Full URL','Verify the host. Use a path for your own domain. Review off-site redirects separately.');
  }
  if(!r.to.startsWith('/')||unsafe(r.to))return held('Invalid target','Use a valid storefront path starting with one slash.');
  if(/[?#]/.test(r.to))return review('Query or fragment','Test these parameters or anchors manually before using this destination.');
  if(r.k===r.t)return held(r.from===r.to?'Self-loop':'Equivalent paths','A case, slash or .html variation can point back to the same page. Choose a distinct page.');
  if(r.t==='/')return review('Home page','Confirm that the home page is relevant to the old URL.');
  if(/^\/(?:cart|carts|orders|account|admin|checkouts?|404)(?:\/|$)/.test(r.t))return review('Sensitive target','Check this system destination on the live storefront.');
  return null;
}
function prepare(data,existing){
  return data.map(r=>({...r,existing,k:key(r.from.split(/[?#]/)[0]),t:key(r.to.split(/[?#]/)[0])}));
}
export function analyze(proposed,existing=[],live=null,withCoverage=false){
  const fresh=prepare(proposed,false), prior=prepare(existing,true);
  const index=new Map(), incoming=new Map();
  for(const r of [...prior,...fresh]){
    if(!r.from.startsWith('/')||!r.k)continue;
    if(!index.has(r.k))index.set(r.k,[]);
    index.get(r.k).push(r);
    if(r.existing&&r.to.startsWith('/'))incoming.set(r.t,(incoming.get(r.t)||0)+1);
  }
  const graph=new Map();
  for(const [k,rows] of index){
    const first=rows[0];
    const conflict=rows.some(r=>r.to!==first.to||r.from!==first.from||r.malformed);
    let issue=pathCheck(first);
    if(!issue&&conflict)issue=held(rows.some(r=>r.existing)?'Would overwrite':'Conflict','This source has different rules or equivalent spellings. Choose a single mapping first.');
    if(!issue&&live?.has(k))issue=held('Live source','The supplied inventory lists this page as live. Shopify redirects only broken sources.');
    if(!issue&&!first.existing&&incoming.has(k))issue=review('Existing inbound','This would extend '+incoming.get(k)+' existing redirect(s). Review their final targets before adding it.');
    graph.set(k,{first,issue,conflict});
  }
  // Resolve each node once. Never follow recursively, even for a 100k-row chain.
  const memo=new Map();
  function resolve(start){
    const path=[],seen=new Set();let cursor=start;
    let end;
    while(true){
      if(memo.has(cursor)){end=memo.get(cursor);break;}
      if(seen.has(cursor)){end={fail:held('Redirect loop','Break the cycle. Point every affected source to a final page outside this loop.')};break;}
      const item=graph.get(cursor);
      if(!item||item.issue){end={fail:held('Unsafe chain','A later step needs review. Fix that source first and recheck.')};break;}
      path.push(cursor);seen.add(cursor);
      const r=item.first, next=graph.get(r.t);
      if(!next){
        if(live&&!live.has(r.t))end={fail:review('Unlisted target','This destination is missing from the supplied live inventory. Verify the page or add it to the inventory.')};
        else if(live?.exactPaths&&!live.exactPaths.has(r.to))end={fail:review('Target spelling','The working page differs by case, encoding, .html or trailing slash. Check the exact destination.')};
        else end={dest:r.to,hops:0};
        break;
      }
      if(next.first.from!==r.to){end={fail:review('Path variation','An intermediate path differs by case, encoding, .html or trailing slash. Check it manually.')};break;}
      cursor=r.t;
    }
    for(let i=path.length-1;i>=0;i--){
      if(!end.fail)end={dest:end.dest,hops:end.hops+1};
      memo.set(path[i],end);
    }
    return end;
  }
  const counts={ready:0,chain:0,hold:0,review:0,skip:0};
  const rows=fresh.map(r=>{
    const item=graph.get(r.k);
    let judge=pathCheck(r), output='', hops=0;
    if(!judge&&item?.conflict) judge=held(item.first.existing?'Would overwrite':'Conflict','The same source has more than one rule or spelling. Resolve the difference before importing.');
    if(!judge&&item?.issue)judge=item.issue;
    if(!judge&&item?.first!==r)judge=verdict('skip',item?.first.existing?'Already in store':'Duplicate','The same rule already exists. This copy is excluded.');
    if(!judge){
      const end=resolve(r.k);
      if(end.fail)judge=end.fail;
      else{
        output=end.dest;hops=end.hops;
        judge=hops>1?verdict('chain','Chain · '+hops+' hops','Replace the intermediate path with the final destination.'):clean;
      }
    }
    counts[judge.status]++;
    return {...r,...judge,output,hops};
  });
  const report={rows,counts,existing:prior.length,live:live?.size||0,capacity:index.size};
  // Keep the first rule for each source and its effective status. Existing rules
  // are intentionally excluded from the proposed import file.
  if(withCoverage){
    const sources=new Map();
    for(const [k,item] of graph){
      const r=item.first;
      const end=item.issue?null:resolve(k);
      const issue=item.issue||end?.fail;
      const status=issue?'review':r.existing?(end.hops>1?'review':'existing'):'proposed';
      sources.set(k,{from:r.from,number:r.n,existing:r.existing,status,
        issue:issue?.issue||(end.hops>1?(r.existing?'Chain in current rules':'Shortened chain'):'Direct'),
        destination:issue?'':end.dest});
    }
    // Full URL sources are invalid Shopify import paths. Expose potential matches
    // for review only, including cases with a different host.
    for(const r of fresh){
      if(!/^https?:\/\//i.test(r.from))continue;
      try{
        const path=new URL(r.from).pathname,k=key(path);
        if(!sources.has(k))sources.set(k,{from:path,number:r.n,existing:false,status:'review',issue:'Full URL in source',destination:''});
      }catch{ /* Already flagged by the main map check. */ }
    }
    Object.defineProperty(report,'sources',{value:sources});
  }
  return report;
}
export { key as pathKey, unsafe as unsafePath };
