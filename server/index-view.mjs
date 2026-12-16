import { loadIndex, validateIndex } from './retrieval.mjs';

export function localOnly(req,res,next) {
  const host=req.get('host');
  const origin=req.get('origin');
  if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host??'') || (origin && origin!==`http://${host}`)) return res.sendStatus(403);
  next();
}

export function indexView(index) {
  const groups=new Map(['experience','projects'].map(name=>[name,[]]));
  for(const {id,title,text,vector} of validateIndex(index).documents) {
    const group=/^(experience|projects)-[a-z0-9-]+$/.exec(id)?.[1];
    if(!group) throw Error('Invalid chunk group');
    const weights=Object.entries(vector);
    weights.sort((a,b)=>b[1]-a[1]);
    groups.get(group).push({id,title,text,weights:weights.slice(0,5).map(([term,weight])=>({term,weight}))});
  }
  return {chunkCount:index.documents.length,documents:[...groups].filter(([,chunks])=>chunks.length).map(([name,chunks])=>({name:`${name}.md`,chunks}))};
}

export const serveIndex = (getIndex=loadIndex) => async (_req,res) => {
  res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  try { res.json(indexView(await getIndex())); }
  catch { res.status(503).json({error:'index'}); }
};
