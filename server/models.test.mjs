import test from 'node:test';
import assert from 'node:assert/strict';
import { readModels } from './models.mjs';
import { valid } from './chat.mjs';
const env={OPENROUTER_API_KEY:'test-secret',OPENROUTER_FREE_MODEL:'test/free:free',OPENROUTER_FREE_LABEL:'Demo Free',OPENROUTER_PAID_MODEL:'test/paid',OPENROUTER_PAID_LABEL:'Demo Paid'};
test('environment sets both models and only those IDs can be requested',()=>{
  const models=readModels(env);
  assert.deepEqual(models,[{id:'test/free:free',name:'Demo Free',price:'Free'},{id:'test/paid',name:'Demo Paid',price:'Paid'}]);
  const body={prompt:'hello',rag:true};
  assert.ok(valid({...body,model:'test/free:free'},models));
  assert.ok(!valid({...body,model:'another/paid'},models));
});
test('missing configuration or a billable default is rejected',()=>{
  assert.throws(()=>readModels({}));
  assert.throws(()=>readModels({...env,OPENROUTER_FREE_MODEL:'test/paid'}));
  assert.throws(()=>readModels({...env,OPENROUTER_PAID_MODEL:'test/other:free'}));
});
