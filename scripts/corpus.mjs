import { readFile } from 'node:fs/promises';

// This curated Markdown format uses one level-two heading per retrievable chunk.
// The document title and source notes before the first heading are not indexed.
export async function readCorpus() {
  const passages = [];
  const ids = new Set();
  for (const document of ['experience', 'projects']) {
    const markdown = await readFile(new URL(`../data/sources/${document}.md`, import.meta.url), 'utf8');
    const sections = markdown.replaceAll('\r\n', '\n').split(/^## /m).slice(1);
    if (!sections.length) throw Error(`No sections in ${document}.md`);
    for (const section of sections) {
      const end = section.indexOf('\n');
      const title = end < 0 ? '' : section.slice(0, end).trim();
      const body = end < 0 ? '' : section.slice(end + 1).trim();
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const id = `${document}-${slug}`;
      if (!slug || !body || ids.has(id)) throw Error(`Invalid or duplicate chunk in ${document}.md: ${title}`);
      ids.add(id);
      passages.push({id, title, text: body});
    }
  }
  return passages;
}
