import { readFile } from 'node:fs/promises';
const stop = new Set('a an the what is are was do does can could should did will to of for at by and or if how when where why before after on into from in my your you i it this that with be have has as already which'.split(' '));
const tokens = text => (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(t => !stop.has(t));
export function embed(text, idf) {
  const counts = new Map();
  for (const t of tokens(text)) if (Object.hasOwn(idf,t)) counts.set(t,(counts.get(t) ?? 0)+1);
  const weights = [...counts].map(([t,n]) => [t,(1+Math.log(n))*idf[t]]);
  const norm = Math.hypot(...weights.map(([,v]) => v));
  if (!Number.isFinite(norm)) throw Error('Invalid embedding norm.');
  return Object.fromEntries(weights.map(([t,v]) => [t,v/norm]));
}
export function buildIndex(passages) {
  const searchable = ({title,text}) => `${title}\n${text}`;
  const df = new Map();
  for (const passage of passages) for (const t of new Set(tokens(searchable(passage)))) df.set(t,(df.get(t) ?? 0)+1);
  const idf = Object.fromEntries([...df].sort(([a],[b]) => a.localeCompare(b,'en')).map(([t,n]) => [t,1+Math.log((1+passages.length)/(1+n))]));
  return {version:1,idf,documents:passages.map(p => ({...p,vector:embed(searchable(p),idf)}))};
}
export async function loadIndex() {
  return JSON.parse(await readFile(new URL('../data/index.json',import.meta.url),'utf8'));
}

function weightEntries(dictionary) {
  if (!dictionary || typeof dictionary !== 'object' || Array.isArray(dictionary)) throw Error('Invalid index weight dictionary.');
  const entries = Object.entries(dictionary);
  if (entries.some(([term,weight]) => !term.trim() || !Number.isFinite(weight) || weight <= 0)) throw Error('Invalid index weight.');
  return entries;
}

// Both chat and the inspector validate the index before using its contents.
export function validateIndex(index) {
  if (index?.version !== 1 || !Array.isArray(index.documents) || !index.documents.length) throw Error('Invalid local index.');
  if (!weightEntries(index.idf).length) throw Error('Empty index vocabulary.');
  const seen = new Set();
  for (const {id,title,text,vector} of index.documents) {
    if (typeof id !== 'string' || !id.trim() || seen.has(id) || typeof title !== 'string' || !title.trim() || typeof text !== 'string' || !text.trim()) throw Error('Invalid index chunk.');
    const entries = weightEntries(vector);
    if (entries.some(([term]) => !Object.hasOwn(index.idf,term))) throw Error('Invalid stored vector term.');
    // A nonempty TF-IDF vector is L2-normalized; allow floating-point rounding.
    const squaredNorm = entries.reduce((sum,[,weight]) => sum + weight * weight,0);
    if (entries.length && Math.abs(squaredNorm - 1) > 1e-9) throw Error('Invalid stored vector norm.');
    seen.add(id);
  }
  return index;
}
// Both the query and stored passage vectors are L2-normalized, so their dot
// product is cosine similarity. Keep scores in index order until ranking.
export function search(vector,index) {
  const queryEntries = Object.entries(vector);
  return index.documents.map(({vector:stored,id,title,text}) => ({
    id, title, text,
    score: queryEntries.reduce((sum,[token,weight]) =>
      sum + (Object.hasOwn(stored,token) ? stored[token] * weight : 0),0),
  }));
}

// An explicit project or employer name is a stronger signal than overlap
// with generic résumé terms. Use complete normalized words, not substrings.
const phrase = text => (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join(' ');
export function rankPassages(matches, query='') {
  const normalizedQuery = ` ${phrase(query)} `;
  const named = ({title}) => {
    const label = title.split(' — ',1)[0];
    // Lowercase ‘info’ usually means information, not the employer.
    if (label === 'INFO') return query.match(/[\p{L}\p{N}]+/gu)?.includes('INFO') ?? false;
    const name = phrase(label);
    return name.length > 0 && normalizedQuery.includes(` ${name} `);
  };
  return matches.map(passage => ({...passage, exact: named(passage)}))
    .filter(({score,exact}) => exact || score >= 0.18)
    .sort((a,b) => Number(b.exact) - Number(a.exact) || b.score - a.score)
    .slice(0,3)
    .map(({id,title,text}) => ({id,title,text}));
}

export function selectContext(matches, query) {
  const ranked = rankPassages(matches, query);
  if (ranked.length) return {retrieval:'ranked',sources:ranked};
  const sources = matches.filter(({score}) => Number.isFinite(score) && score > 0)
    .sort((a,b) => b.score-a.score)
    .slice(0,2)
    .map(({id,title,text}) => ({id,title,text}));
  return {retrieval:sources.length ? 'weak' : 'none',sources};
}
