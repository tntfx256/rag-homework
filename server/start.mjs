import express from 'express';
import { fileURLToPath } from 'node:url';
import { runChat, valid } from './chat.mjs';
import { localOnly, serveIndex } from './index-view.mjs';
import { readModels } from './models.mjs';
const app=express();
let models=[];
try { models=readModels(process.env); }
catch (error) { console.error(error.message); }
app.get('/api/models',localOnly,(_req,res)=>{
  res.set('Cache-Control','no-store');
  if (!models.length) return res.status(503).json({error:'models'});
  res.json(models);
});
app.disable('x-powered-by');
app.get('/api/index',localOnly,serveIndex());
app.post('/api/chat',localOnly,(req,res,next) => {
  if(!req.is('application/json')) return res.sendStatus(415);
  next();
},express.json({limit:'24kb'}), async (req,res) => {
  if(!valid(req.body,models)) return res.sendStatus(400);
  const controller=new AbortController();
  res.on('close',()=>controller.abort());
  res.set({'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.flushHeaders();
  try { await runChat(req.body,{emit:event=>{ if(!controller.signal.aborted) res.write(JSON.stringify(event)+'\n'); },signal:controller.signal,key:process.env.OPENROUTER_API_KEY}); }
  catch { if(!controller.signal.aborted) res.write('{"error":"index"}\n'); }
  finally { if(!controller.signal.aborted) res.end(); }
});
if(process.argv.includes('--dev')) {
  const { createServer }=await import('vite');
  const vite=await createServer({envPrefix:'VITE_',server:{middlewareMode:true,fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**']}}});
  app.use(vite.middlewares);
} else app.use(express.static(fileURLToPath(new URL('../dist',import.meta.url))));
const port=Number(process.env.PORT||5173);
app.listen(port,'127.0.0.1',()=>console.log(`RAG Chat → http://127.0.0.1:${port}`));
