import { writeFile } from 'node:fs/promises';
import { readCorpus } from './corpus.mjs';
import { buildIndex } from '../server/retrieval.mjs';
const passages = await readCorpus();
for (const [name, data] of [['passages', passages], ['index', buildIndex(passages)]]) {
  await writeFile(new URL(`../data/${name}.json`,import.meta.url), JSON.stringify(data,null,2)+'\n');
}
console.log(`Indexed ${passages.length} passages from two Markdown files offline.`);
