import test from 'node:test';
import assert from 'node:assert/strict';
import { runChat, valid } from './chat.mjs';
import { loadIndex, search, rankPassages, embed, buildIndex } from './retrieval.mjs';
import { readFile } from 'node:fs/promises';
import { readCorpus } from '../scripts/corpus.mjs';
const FREE='test/free:free', PAID='test/paid';
const models=[{id:FREE},{id:PAID}];
const example='How much did React Compiler improve performance at Zanders?';
const grounded='What search stack did Sparrow use?';
const answer=()=>Response.json({choices:[{message:{content:'Sparrow used FTS5 and sqlite-vec [1].'}}]});
async function exercise(body,opts={}) {
  const events=[], calls=[];
  await runChat({rag:true,model:FREE,prompt:grounded,...body},{emit:e=>events.push(e),signal:new AbortController().signal,key:'test',fetcher:async(url,options)=>{calls.push([url,JSON.parse(options.body)]);return answer()},...opts});
  return {events,calls};
}
test('the prebuilt index reproduces the two Markdown sources offline', async()=>{
  const index=await loadIndex();
  const passages=await readCorpus();
  assert.deepEqual(JSON.parse(await readFile(new URL('../data/passages.json',import.meta.url),'utf8')),passages);
  assert.deepEqual(index,buildIndex(passages));
  assert.equal(passages.filter(p=>p.id.startsWith('experience-')).length,11);
  assert.equal(passages.filter(p=>p.id.startsWith('projects-')).length,9);
  assert.doesNotMatch(JSON.stringify(passages),/Cedar Lab|st\.atlas\.edu|mailto:|tel:/i);
  for (const [prompt,id] of [[example,'experience-zanders-technical-lead-later-ai-engineer'],[grounded,'projects-sparrow']]) {
    assert.equal(rankPassages(search(embed(prompt,index.idf),index))[0]?.id,id);
  }
});
test('RAG runs embedding and search before generating with numbered passages',async()=>{
  const {events,calls}=await exercise();
  assert.deepEqual(events.map(e=>e.stage??'sources'),['embed','search','sources','generate','done']);
  assert.equal(events[2].retrieval,'ranked');
  assert.equal(events[2].sources[0].id,'projects-sparrow');
  assert.equal(calls[0][0],'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(calls[0][1].model,FREE);
  assert.match(calls[0][1].messages[1].content,/FTS5 \+ sqlite-vec/);
});
// With a one-token normalized query, the fixture's query coordinate is the cosine score.
const fixturePassage=(id,score)=>({id,title:`Title ${id}`,text:`Passage ${id}`,vector:{...(score>0?{microphones:score}:{}),other:Math.sqrt(1-score**2)}});
const fixture={version:1,idf:{microphones:1,other:1},documents:[
  fixturePassage('fourth',0.25),fixturePassage('below',0.17),fixturePassage('second',0.74),
  fixturePassage('first',0.91),fixturePassage('third',0.44),
]};
test('ranked top three reach the UI and model in the same numbered order',async()=>{
  const prompt='microphones';
  assert.deepEqual(search(embed(prompt,fixture.idf),fixture).map(p=>p.id),['fourth','below','second','first','third']);
  const {events,calls}=await exercise({prompt},{getIndex:async()=>fixture});
  assert.deepEqual(events.map(e=>e.stage??'sources'),['embed','search','sources','generate','done']);
  const ids=['first','second','third'];
  assert.deepEqual(events[2].sources,ids.map(id=>({id,title:`Title ${id}`,text:`Passage ${id}`})));
  assert.equal(calls.length,1);
  assert.deepEqual(JSON.parse(calls[0][1].messages[1].content),{
    question:prompt,
    passages:ids.map((id,i)=>({number:i+1,title:`Title ${id}`,text:`Passage ${id}`})),
  });
});
test('no qualifying scores sends at most two positive matches in descending order',async()=>{
  const below={...fixture,documents:[fixturePassage('third',0.03),fixturePassage('zero',0),fixturePassage('first',0.17),fixturePassage('second',0.11)]};
  const {events,calls}=await exercise({prompt:'microphones'},{getIndex:async()=>below});
  assert.deepEqual(events[2],{retrieval:'weak',sources:['first','second'].map(id=>({id,title:`Title ${id}`,text:`Passage ${id}`}))});
  assert.equal(events.at(-1).stage,'done');
  assert.equal(calls.length,1);
  const [{content:system},{content:user}]=calls[0][1].messages;
  assert.match(system,/low-confidence/);
  assert.match(system,/Ignore irrelevant passages/);
  assert.deepEqual(JSON.parse(user),{question:'microphones',passages:['first','second'].map((id,i)=>({number:i+1,title:`Title ${id}`,text:`Passage ${id}`}))});
});
test('a threshold match does not get padded with weak matches',async()=>{
  const docs=[fixturePassage('below',0.17),fixturePassage('at-cutoff',0.18)];
  const {events}=await exercise({prompt:'microphones'},{getIndex:async()=>({...fixture,documents:docs})});
  assert.equal(events[2].retrieval,'ranked');
  assert.deepEqual(events[2].sources.map(p=>p.id),['at-cutoff']);
});
test('the abbreviated Helical question sends the Helical AI passage as a weak match',async()=>{
  const {events,calls}=await exercise({prompt:'what did Nick do on Helical project?'});
  assert.equal(events[2].retrieval,'weak');
  assert.equal(events[2].sources.length,2);
  assert.ok(JSON.parse(calls[0][1].messages[1].content).passages.some(p=>p.title.startsWith('Helical AI')));
});
test('RAG off skips lookup and uses only the explicitly selected model',async()=>{
  const {events,calls}=await exercise({rag:false,model:PAID},{getIndex:()=>assert.fail('index access')});
  assert.deepEqual(events.map(e=>e.stage),['generate','done']);
  assert.equal(calls[0][1].model,PAID);
  assert.equal(calls[0][1].messages[1].content,grounded);
});
test('zero matches and unavailable retrieval send the same request as RAG off',async()=>{
  const body={prompt:'zygomorphic sphagnum',model:PAID};
  const {calls:expected}=await exercise({...body,rag:false});
  for(const [retrieval,opts,stages] of [
    ['none',{},['embed','search']],
    ['unavailable',{getIndex:()=>{throw Error()}},['embed']],
    ['unavailable',{getIndex:async()=>({...fixture,documents:[null]})},['embed']],
  ]) {
    const {events,calls}=await exercise(body,opts);
    assert.deepEqual(events.map(e=>e.stage??e.retrieval),[...stages,retrieval,'generate','done']);
    assert.deepEqual(events.find(e=>e.retrieval)?.sources,[]);
    assert.deepEqual(calls,expected);
  }
});
test('missing key still prevents a provider call after retrieval',async()=>{
  const {events,calls}=await exercise({},{key:''});
  assert.equal(events.at(-1).error,'key');
  assert.equal(calls.length,0);
});
test('429 makes no paid fallback request',async()=>{
  const models=[];
  const {events}=await exercise({},{fetcher:async(_,o)=>{models.push(JSON.parse(o.body).model);return new Response(null,{status:429})}});
  assert.deepEqual(models,[FREE]);
  assert.equal(events.at(-1).error,'limit');
});
test('validates requests and model allowlist',()=>{
  assert.ok(valid({model:FREE,prompt:example,rag:true},models));
  assert.ok(!valid({model:'other',prompt:example,rag:true},models));
  assert.ok(!valid({model:FREE,prompt:' ',rag:true},models));
});
test('an output-limited response preserves partial text without marking generation done',async()=>{
  for (const content of ['Sparrow used',null]) {
    const {events}=await exercise({},{fetcher:async()=>Response.json({choices:[{finish_reason:'length',message:{content}}]})});
    assert.deepEqual(events.at(-1),content?{error:'truncated',answer:content}:{error:'truncated'});
    assert.ok(!events.some(e=>e.stage==='done'));
  }
});

test('direct portfolio names rank first even when their cosine score is below the cutoff',async()=>{
  for (const [prompt,id] of [
    ['What is Kryptonite?','projects-kryptonite'],
    ['What is heal.voyage?','projects-heal-voyage'],
    ['What was his role at Zanders?','experience-zanders-technical-lead-later-ai-engineer'],
    ['Tell me about Sparrow','projects-sparrow'],
    ['What did Nick build at super.AI?','experience-super-ai-senior-full-stack-engineer'],
  ]) {
    const {events,calls}=await exercise({prompt});
    const first=events.find(event=>event.sources)?.sources[0];
    assert.equal(first?.id,id,prompt);
    assert.equal(JSON.parse(calls[0][1].messages[1].content).passages[0].title,first.title);
  }
});
test('a title substring is not an exact name match',async()=>{
  const {events,calls}=await exercise({prompt:'What is Sparrowsville?'});
  assert.equal(events.find(e=>e.retrieval)?.retrieval,'none');
  assert.equal(calls.length,1);
  assert.equal(calls[0][1].messages[1].content,'What is Sparrowsville?');
});

test('generic lowercase info does not trigger the INFO employer name override',async()=>{
  const generic=await exercise({prompt:'Need info on parking permits'});
  assert.equal(generic.events.find(e=>e.retrieval)?.retrieval,'weak');
  assert.equal(generic.calls.length,1);
  assert.match(generic.calls[0][1].messages[0].content,/Ignore irrelevant passages/);
  const employer=await exercise({prompt:'What did Nick do at INFO?'});
  assert.equal(employer.events.find(event=>event.sources)?.sources[0].id,'experience-info-software-engineer');
  assert.equal(employer.calls.length,1);
});

test('corrupt stored weights fall back to exactly the RAG-off request',async()=>{
  const body={prompt:'microphones other',model:PAID};
  const {calls:expected}=await exercise({...body,rag:false});
  for(const corrupt of [
    {...fixture,documents:[{...fixture.documents[0],vector:{microphones:'Infinity'}}]},
    {...fixture,idf:{...fixture.idf,microphones:'1'}},
    {...fixture,documents:[{...fixture.documents[0],vector:{microphones:1,other:1}}]},
  ]) {
    const {events,calls}=await exercise(body,{getIndex:async()=>corrupt});
    assert.deepEqual(events.find(e=>e.retrieval),{retrieval:'unavailable',sources:[]});
    assert.equal(events.at(-1).stage,'done');
    assert.deepEqual(calls,expected);
  }
});

test('a legitimate empty sparse vector contributes no local context',async()=>{
  const index=buildIndex([
    {id:'stopwords',title:'The',text:'and the'},
    {id:'other',title:'Microphones',text:'Audio hardware'},
  ]);
  assert.deepEqual(index.documents[0].vector,{});
  const {events,calls}=await exercise({prompt:'sphagnum'},{getIndex:async()=>index});
  assert.deepEqual(events.find(e=>e.retrieval),{retrieval:'none',sources:[]});
  assert.equal(calls[0][1].messages[1].content,'sphagnum');
});
