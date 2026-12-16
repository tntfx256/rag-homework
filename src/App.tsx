import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, ArrowUp, BookOpen, ChevronDown, Settings, Square, Trash2, Zap } from 'lucide-react'
import { Conversation, ConversationContent, ConversationEmptyState, ConversationScrollButton } from '@/components/ai-elements/conversation'
import { Message, MessageContent, MessageResponse } from '@/components/ai-elements/message'
import { PromptInput, PromptInputBody, PromptInputFooter, PromptInputSubmit, PromptInputTextarea } from '@/components/ai-elements/prompt-input'
import { ModelSelector, ModelSelectorContent, ModelSelectorInput, ModelSelectorItem, ModelSelectorList, ModelSelectorTrigger } from '@/components/ai-elements/model-selector'
import { Sources, SourcesContent, SourcesTrigger } from '@/components/ai-elements/sources'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger, DialogClose } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Switch } from '@/components/ui/switch'
import { TooltipProvider } from '@/components/ui/tooltip'
import { IndexDialog } from './IndexDialog'
import './index.css'
type Model={id:string;name:string;price:'Free'|'Paid'}
const example='How much did React Compiler improve performance at Zanders?'
const errors:Record<string,string>={truncated:'The model hit its output limit. Try asking for a shorter answer.',index:'The server couldn’t complete this request.',limit:'Model rate limit reached. Your question was kept.',key:'OpenRouter isn’t configured. Set OPENROUTER_API_KEY on the server.',auth:'OpenRouter rejected the API key.',provider:'OpenRouter didn’t return an answer.',connection:'Couldn’t reach the answer service.',stopped:'Stopped. Your question was kept.'}
type Stage='question'|'embed'|'search'|'generate'|'done'
type Passage={id:string;title:string;text:string}
type Retrieval='ranked'|'weak'|'none'|'unavailable'
type Turn={id:string;prompt:string;rag:boolean;model:Model;stage:Stage;sources:Passage[];retrieval?:Retrieval;answer?:string;error?:string}
type Event=Partial<Pick<Turn,'stage'|'answer'|'sources'|'retrieval'|'error'>>
function Pill({children}:{children:React.ReactNode}) {return <span className="whitespace-nowrap rounded-full border bg-muted px-2 py-0.5 text-xs text-muted-foreground">{children}</span>}
function contextLabel(turn:Turn) {
  switch(turn.retrieval) {
    case 'weak': return 'Low-confidence matches';
    case 'none': return 'No local matches';
    case 'unavailable': return 'Local index unavailable';
    case 'ranked': return `${turn.sources.length} ranked ${turn.sources.length===1?'passage':'passages'}`;
    default: return 'No local retrieval';
  }
}
function Pipeline({turn}:{turn:Turn}) {
  const stages:Stage[]=turn.rag?['question','embed','search','generate']:['question','generate']
  const names={question:'Question',embed:'Embed query',search:'Search & rank',generate:'Generate answer',done:'Done'}
  const active=turn.stage==='done'?stages.length:stages.indexOf(turn.stage)
  return <section aria-label="Pipeline" className="rounded-xl border bg-background p-3 text-sm">
    <div className="mb-3 flex items-center gap-2 font-medium"><Zap className="size-4"/> Pipeline <Pill>RAG {turn.rag?'on':'off'}</Pill></div>
    <ol className="flex flex-col gap-2 sm:flex-row">{stages.map((step,i)=>{
      const current=i===active&&i>0
      const status=i===0?'Received':i<active?(
        step==='search'?contextLabel(turn):step==='embed'&&turn.retrieval==='unavailable'?'Incomplete':'Done'
      ):current?(turn.error==='stopped'?'Stopped':turn.error==='limit'?'Rate limited':turn.error==='truncated'?'Output limit reached':turn.error?'Unavailable':'In progress…'):turn.error?'Not started':'Waiting';
      return <li key={step} aria-current={current?'step':undefined} className="flex min-w-0 flex-1 items-center gap-2">{i>0&&<ArrowRight aria-hidden="true" className="hidden size-3 shrink-0 sm:block"/>}<div className={`w-full rounded-lg border px-2 py-2 ${current&&!turn.error?'border-primary bg-accent':''}`}><strong className="block text-xs">{names[step]}</strong><span className="text-xs text-muted-foreground">{status}</span></div></li>
    })}</ol><span className="sr-only" role="status">{turn.error?errors[turn.error]:names[turn.stage]}</span>
  </section>
}
function stored(key:string) {try{return localStorage.getItem(key)!=='false'}catch{return true}}
function App({models}:{models:[Model,Model]}) {
  const [free,paid]=models
  const [rag,setRag]=useState(()=>stored('rag-enabled')), [visual,setVisual]=useState(()=>stored('pipeline-visible'))
  const [model,setModel]=useState<Model>(free), [select,setSelect]=useState(false), [draft,setDraft]=useState('')
  const [turns,setTurns]=useState<Turn[]>([]), [busy,setBusy]=useState(false)
  const active=useRef<AbortController|null>(null), input=useRef<HTMLTextAreaElement>(null)
  const setting=(key:string,set:(v:boolean)=>void,v:boolean)=>{set(v);try{localStorage.setItem(key,String(v))}catch{/* optional */}}
  async function ask(raw:string,using=model,retry?:Turn) {
    const prompt=raw.trim(); if(!prompt || active.current) return
    const id=retry?.id??crypto.randomUUID(), enabled=rag, controller=new AbortController()
    active.current=controller
    const turn:Turn={id,prompt,rag:enabled,model:using,stage:'question',sources:[]}
    setTurns(prev=>retry?prev.map(t=>t.id===id?turn:t):[...prev,turn]); if(!retry)setDraft('');setBusy(true)
    const patch=(e:Event)=>setTurns(prev=>prev.map(t=>t.id===id?{...t,...e}:t))
    try {
      const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt,rag:enabled,model:using.id}),signal:controller.signal})
      if(!response.ok||!response.body)throw Error('Request failed')
      const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();let buffer='',terminal=false
      while(true){
        const {done,value}=await reader.read();if(done)break
        const lines=(buffer+value).split('\n');buffer=lines.pop()??''
        for(const line of lines)if(line){const e:Event=JSON.parse(line);terminal ||= !!e.error||e.stage==='done';patch(e)}
      }
      if(!terminal)throw Error('Incomplete response')
    } catch {patch({error:controller.signal.aborted?'stopped':'connection'})}
    finally{active.current=null;setBusy(false)}
  }
  return <main className="mx-auto flex h-dvh max-w-4xl flex-col gap-3 p-3 sm:p-5">
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border bg-card">
      <header aria-label="Chat controls" className="flex items-center justify-between gap-2 border-b p-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-muted-foreground"><Pill>RAG {rag?'on':'off'}</Pill><Pill>Pipeline {visual?'shown':'hidden'}</Pill>{rag?'Local index':'Model only'}</div>
        <div className="flex shrink-0 gap-2">
      <IndexDialog/>
      <AlertDialog><AlertDialogTrigger asChild><Button variant="outline" size="icon-sm" aria-label="Clear chat" title="Clear chat" disabled={!turns.length||busy}><Trash2 aria-hidden="true"/></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogTitle>Clear chat?</AlertDialogTitle><AlertDialogDescription>Remove the messages. Your settings and local index stay as they are.</AlertDialogDescription><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={()=>{setTurns([]);setDraft('')}}>Clear chat</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
      <Dialog><DialogTrigger asChild><Button variant="outline" size="icon-sm" aria-label="Settings" title="Settings"><Settings aria-hidden="true"/></Button></DialogTrigger><DialogContent><DialogTitle>Settings</DialogTitle><DialogDescription>Control retrieval and how it appears.</DialogDescription>
        <label className="flex items-center justify-between gap-4"><span><strong>RAG</strong><small className="block text-muted-foreground">Search the local index before answering.</small></span><Switch aria-label="RAG" checked={rag} onCheckedChange={v=>setting('rag-enabled',setRag,v)}/></label>
        <label className="flex items-center justify-between gap-4"><span><strong>Show pipeline</strong><small className="block text-muted-foreground">Show the steps inside the chat.</small></span><Switch aria-label="Show pipeline" checked={visual} onCheckedChange={v=>setting('pipeline-visible',setVisual,v)}/></label><DialogClose asChild><Button className="justify-self-end">Done</Button></DialogClose>
      </DialogContent></Dialog></div></header>
      <Conversation className="min-h-0 flex-1"><ConversationContent className="min-h-full gap-6 p-3 sm:p-5">
        {!turns.length && <ConversationEmptyState><div className="space-y-3"><BookOpen className="mx-auto size-6"/><h2 className="font-semibold">{rag?'Ask your local index':'Ask the model'}</h2><p className="text-muted-foreground">{rag?'Ask about your résumé and portfolio projects.':'Local retrieval is off.'}</p><Button variant="outline" className="h-auto max-w-full whitespace-normal py-2" onClick={()=>{setDraft(example);input.current?.focus()}}>{example}</Button></div></ConversationEmptyState>}
        {turns.map(t=><article key={t.id} className="space-y-3"><Message from="user"><MessageContent className="whitespace-pre-wrap break-words">{t.prompt}</MessageContent></Message>
          {visual && <Pipeline turn={t}/>}
          {t.answer && <Message from="assistant" className="max-w-full"><MessageContent><div className="mb-2 flex flex-wrap items-center gap-2 text-sm font-medium">{t.error==='truncated'?'Partial answer':'Answer'} <Pill>{contextLabel(t)}</Pill><Pill>{t.model.name}</Pill></div>{(t.retrieval==='none'||t.retrieval==='unavailable')&&<p className="mb-2 text-xs text-muted-foreground">Answered without local sources.</p>}<MessageResponse mode="static" controls={false} components={{img:({alt})=><span>{alt}</span>}}>{t.answer}</MessageResponse></MessageContent></Message>}
          {t.sources.length>0 && <Sources className="mb-0"><SourcesTrigger count={t.sources.length}><BookOpen className="size-4"/> Show {t.sources.length} ranked {t.sources.length===1?'passage':'passages'} <ChevronDown className="size-4"/></SourcesTrigger><SourcesContent><p className="mb-2 text-muted-foreground">{t.retrieval==='weak'?'Low-confidence matches; the model is instructed to ignore irrelevant passages.':t.answer?'Passed to the model in this order. Citations are not verified.':'Selected as context for the model.'}</p><ol className="space-y-2">{t.sources.map((p,i)=><li key={p.id} className="rounded-md border p-2"><b>{i+1}. {p.title}</b><p className="whitespace-pre-line">{p.text}</p></li>)}</ol></SourcesContent></Sources>}
          {t.error && <div className="space-y-2 rounded-lg border bg-muted p-3 text-sm"><p role="status">{errors[t.error]??errors.provider}</p><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={busy} onClick={()=>void ask(t.prompt,t.model,t)}>Retry{t.error==='limit'&&t.model===free?' free':t.model===paid?' · Paid':''}</Button>{t.error==='limit'&&t.model===free&&<Button size="sm" disabled={busy} onClick={()=>void ask(t.prompt,paid,t)}>Retry with {paid.name} · Paid</Button>}</div></div>}
        </article>)}
      </ConversationContent><ConversationScrollButton/></Conversation>
    </div>
    <PromptInput maxFiles={0} onSubmit={({text})=>void ask(text)}><PromptInputBody><PromptInputTextarea ref={input} value={draft} onChange={e=>setDraft(e.target.value)} maxLength={4000} disabled={busy} aria-label="Question" placeholder="Ask a question…"/></PromptInputBody><PromptInputFooter>
      <ModelSelector open={select} onOpenChange={setSelect}><ModelSelectorTrigger asChild><Button type="button" size="sm" variant="outline" disabled={busy} aria-label={`Model: ${model.name} · ${model.price}`}><span className="truncate">{model.name}</span><Pill>{model.price}</Pill><ChevronDown/></Button></ModelSelectorTrigger><ModelSelectorContent title="Choose a model" aria-describedby={undefined}><ModelSelectorInput autoFocus aria-label="Filter models" placeholder="Filter models…"/><ModelSelectorList aria-label="Available models" className="p-2">{models.map(m=><ModelSelectorItem value={m.id} key={m.id} onSelect={()=>{setModel(m);setSelect(false)}}>{m.name} <Pill>{m.price}</Pill></ModelSelectorItem>)}</ModelSelectorList></ModelSelectorContent></ModelSelector>
      {busy?<PromptInputSubmit type="button" size="sm" aria-label="Stop" onClick={()=>active.current?.abort()}><Square/> Stop</PromptInputSubmit>:<PromptInputSubmit size="sm" aria-label="Send" disabled={!draft.trim()}><ArrowUp/> Send</PromptInputSubmit>}
    </PromptInputFooter></PromptInput>
  </main>
}
const root=createRoot(document.getElementById('root')!)
async function loadApp() {
  root.render(<p className="p-5" role="status">Loading model configuration…</p>)
  try {
    const response=await fetch('/api/models',{signal:AbortSignal.timeout(8000)})
    if (!response.ok) throw Error('Models unavailable')
    const models:[Model,Model]=await response.json()
    root.render(<TooltipProvider><App models={models}/></TooltipProvider>)
  } catch {
    root.render(<main className="mx-auto max-w-4xl space-y-3 p-5"><p role="alert">Models unavailable. Check the model settings in your server’s .env and restart it.</p><Button onClick={()=>void loadApp()}>Retry</Button></main>)
  }
}
void loadApp()
