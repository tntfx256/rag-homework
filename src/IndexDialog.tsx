import { useRef, useState } from 'react'
import { ArrowRight, ChevronRight, Database } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

type Chunk = { id: string; title: string; text: string; weights: {term: string; weight: number}[] }
type View = { chunkCount: number; documents: {name: string; chunks: Chunk[]}[] }
type State = {kind: 'loading' | 'error'} | {kind: 'ready'; view: View}
const pill = 'rounded-full border bg-muted px-2 py-0.5 text-xs text-muted-foreground'

function Disclosure({label, suffix, children}: {label: string; suffix?: string; children: React.ReactNode}) {
  return <Collapsible className="border-t">
    <CollapsibleTrigger asChild><Button variant="ghost" className="group h-auto w-full justify-start gap-2 py-2 text-left whitespace-normal">
      <ChevronRight aria-hidden="true" className="shrink-0 group-data-[state=open]:rotate-90"/>
      <span className="min-w-0 flex-1 wrap-break-word">{label}</span>{suffix && <span className={pill}>{suffix}</span>}
    </Button></CollapsibleTrigger>
    <CollapsibleContent className="px-2 pb-2">{children}</CollapsibleContent>
  </Collapsible>
}

export function IndexDialog() {
  const [state,setState]=useState<State>({kind:'loading'})
  const request=useRef<AbortController|null>(null)
  async function load() {
    request.current?.abort()
    const controller=new AbortController()
    request.current=controller
    setState({kind:'loading'})
    try {
      const response=await fetch('/api/index',{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(8000)])})
      if(!response.ok) throw Error('Index unavailable')
      const view:View=await response.json()
      if(!controller.signal.aborted) setState({kind:'ready',view})
    } catch {
      if(!controller.signal.aborted) setState({kind:'error'})
    }
  }
  return <Dialog onOpenChange={open=>{if(open) void load(); else request.current?.abort()}}>
    <DialogTrigger asChild><Button variant="outline" size="icon-sm" aria-label="Index" title="Index"><Database aria-hidden="true"/></Button></DialogTrigger>
    <DialogContent showCloseButton={false} className="flex max-h-[calc(100dvh-2rem)] flex-col gap-3 p-4 sm:max-w-xl">
      <div className="flex items-center justify-between gap-2"><DialogTitle>Local index</DialogTitle><span className={pill}>Read-only</span></div>
      <DialogDescription>Inspect the stored chunks and a sample of their sparse TF-IDF vectors.</DialogDescription>
      <div className="min-h-0 overflow-y-auto rounded-lg border bg-card p-3">
        {state.kind==='loading' && <p role="status" className="text-sm text-muted-foreground">Loading local index…</p>}
        {state.kind==='error' && <div className="space-y-2 text-sm"><p role="alert" className="font-semibold">Local index unavailable.</p><p className="text-muted-foreground">The index file may be missing or unreadable.</p><Button size="sm" variant="outline" onClick={()=>void load()}>Retry</Button></div>}
        {state.kind==='ready' && <>
          <div className="flex flex-wrap gap-2"><span className={pill}>{state.view.documents.length} documents</span><span className={pill}>{state.view.chunkCount} chunks</span><span className={pill}>TF-IDF</span></div>
          <figure aria-label="Each Markdown document produces chunks, and each chunk stores a TF-IDF vector." className="my-3 flex items-center gap-1 text-xs sm:gap-2">
            {[['Document','Markdown file'],['Chunk','Title + text'],['Vector','Term + weight']].map(([label,detail],i)=><div key={label} className="flex min-w-0 flex-1 items-center gap-1 sm:gap-2">
              {i>0 && <ArrowRight aria-hidden="true" className="size-3 shrink-0 text-muted-foreground"/>}
              <div className="min-w-0 flex-1 rounded-md border bg-background p-2"><strong className="block">{label}</strong><span className="text-muted-foreground">{detail}</span></div>
            </div>)}
          </figure>
          {state.view.documents.map(doc=><Disclosure key={doc.name} label={doc.name} suffix={`${doc.chunks.length} chunks`}>
            {doc.chunks.map(chunk=><Disclosure key={chunk.id} label={chunk.title}>
              <div className="space-y-2 rounded-md border bg-background p-2 text-sm">
                <p className="whitespace-pre-wrap wrap-break-word">{chunk.text}</p>
                <h3 className="text-xs font-semibold">Sample vector weights</h3>
                {chunk.weights.length>0 ? <ul className="flex flex-wrap gap-1">{chunk.weights.map(({term,weight})=><li key={term} className={`${pill} max-w-full !whitespace-normal wrap-break-word font-mono`}>{term} {weight.toFixed(3)}</li>)}</ul> : <p className="text-xs text-muted-foreground">No nonzero weights.</p>}
              </div>
            </Disclosure>)}
          </Disclosure>)}
        </>}
      </div>
      <DialogClose asChild><Button className="self-end">Done</Button></DialogClose>
    </DialogContent>
  </Dialog>
}
