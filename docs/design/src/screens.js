const APP={name:'RAG Chat · UI review',phone:true,sections:[['chat','Chat'],['settings','Settings'],['index','Index'],['components','Components']]};
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
const Pair=(label,opt)=>({id:slug(label),label,mac:room(opt),phone:room({...opt,phone:true})});
const Parts=(label,cells)=>({id:slug(label),label,parts:cells.map(([label,html,c=''])=>({label,html,c}))});
const SpecCell=s=>`<div class="cell ${s.c}"><label>${s.label}</label>${s.html}</div>`;
const example=prompt()+flow()+answer();
const Pages={chat:()=>[
 Pair('Answer with RAG',{content:example}),Pair('Empty chat',{content:empty(),blank:true}),Pair('Search in progress',{content:prompt()+flow('search'),input:{busy:true}}),Pair('Model choice',{content:prompt(),input:{text:q,menu:true}}),
 Parts('Chat states',[
  ['Embedding',flow('embed'),'w2'],['Generating',flow('write'),'w2'],['RAG off',prompt()+flow('done',false)+answer(false),'w2'],['Pipeline hidden',prompt()+answer(),'w2'],
  ['Low-confidence matches',flow('weak')+fallbackAnswer('Low-confidence matches','The model received up to two passages and was instructed to ignore irrelevant text.')+btn('Show 2 ranked passages','','book'),'w2'],
  ['No local matches',flow('empty')+fallbackAnswer('No local matches','Answered without local sources.'),'w2'],
  ['Index unavailable',flow('missing')+fallbackAnswer('Local index unavailable','Answered without local sources.'),'w2'],
  ['Free model rate limit',flow('limit')+note('Free model limit reached','Your question is kept. Retry free or choose the paid model.',btn('Retry free')+btn('Retry with DeepSeek · Paid','primary')),'w2'],
  ['OpenRouter offline',note('Can’t reach OpenRouter','Your question is kept. Local search is available, but answers need a connection.',btn('Retry'))],
  ['Missing API key',note('OpenRouter isn’t configured','Set the API key on the server and try again.',btn('Retry'))],['Stopped',note('Stopped','Your question is still in the chat.',btn('Retry'))],['Expanded sources',answer(true,true),'w2'],['After clear',empty(true)]
 ])
],index:()=>[
 Pair('Local index',{content:example,overlay:indexInspector()}),
 Pair('Inspect Sparrow chunk',{content:example,overlay:indexInspector('chunk')}),
 Parts('Index states',[['Loading',indexInspector('loading'),'w2'],['Unavailable',indexInspector('error'),'w2']])
],settings:()=>[Pair('Settings dialog',{content:example,overlay:settings()}),Pair('Clear chat dialog',{content:example,overlay:clear()}),Parts('Settings states',[['Both on',settings()],['RAG off',settings(false,true)],['Pipeline hidden',settings(true,false)],['Both off',settings(false,false)]])],components:()=>[Parts('Composer',[['Empty',composer(),'w2'],['Ready',composer({text:q}),'w2'],['Running',composer({busy:true}),'w2'],['Paid model',composer({paid:true,text:q}),'w2'],['Model selector',modelList()]]),Parts('Control states',[['Default',btn('Settings','','gear')],['Hover',btn('Settings','hovered','gear')],['Focus visible',btn('Settings','focused','gear')],['Pressed',btn('Settings','pressed','gear')],['Disabled',btn('Send','disabled','send')],['Selected',modelList(true)]])]};
