import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import { indexView, localOnly, serveIndex } from './index-view.mjs';
import { loadIndex } from './retrieval.mjs';

test('inspector groups actual stored chunks and exposes only the strongest five weights',async()=>{
  const raw=await loadIndex();
  const view=indexView(raw);
  assert.equal(view.chunkCount,raw.documents.length);
  assert.deepEqual(view.documents.map(d=>[d.name,d.chunks.length]),[['experience.md',11],['projects.md',9]]);
  const rawChunk=raw.documents.find(c=>c.id==='projects-sparrow');
  const chunk=view.documents[1].chunks.find(c=>c.id===rawChunk.id);
  assert.equal(chunk.text,rawChunk.text);
  assert.deepEqual(Object.keys(chunk),['id','title','text','weights']);
  assert.deepEqual(chunk.weights,Object.entries(rawChunk.vector).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([term,weight])=>({term,weight})));
});
test('index route refuses cross-origin requests and responds to corrupt data with noncacheable 503',async()=>{
  let reads=0;
  const index=await loadIndex();
  const app=express();
  app.get('/api/index',localOnly,serveIndex(async()=>{reads++;return index}));
  const listener=app.listen(0,'127.0.0.1');
  try {
    await once(listener,'listening');
    const url=`http://127.0.0.1:${listener.address().port}/api/index`;
    const forbidden=await fetch(url,{headers:{Origin:'https://example.com'}});
    assert.equal(forbidden.status,403);
    assert.equal(reads,0);
    const ok=await fetch(url);
    assert.equal(ok.status,200);
    assert.equal(ok.headers.get('cache-control'),'no-store');
    assert.equal((await ok.json()).chunkCount,20);
    const originalIdf=index.idf;
    const originalVector=index.documents[0].vector;
    for (const [idf,vector] of [
      [{sparrow:'not numeric'},originalVector],
      [[],originalVector],
      [{},originalVector],
      [{sparrow:0},originalVector],
      [originalIdf,{bad:'not numeric'}],
    ]) {
      index.idf=idf;
      index.documents[0].vector=vector;
      const failed=await fetch(url);
      assert.equal(failed.status,503);
      assert.equal(failed.headers.get('cache-control'),'no-store');
      assert.deepEqual(await failed.json(),{error:'index'});
    }
  } finally {listener.close();await once(listener,'close');}
});
