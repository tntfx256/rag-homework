# Portfolio RAG Chat

A local retrieval-augmented generation (RAG) demo for the optional Advanced Artificial Intelligence homework at Atlas University. Ask about Hossein Babaei’s public résumé and projects, watch retrieval run in chat, and inspect the stored passages and vectors. The corpus is a public portfolio snapshot, not the main course research project.

## Run locally

Requires **Node.js 24+**, **pnpm**, and an [OpenRouter API key](https://openrouter.ai/keys) for live answers.

```sh
pnpm install --frozen-lockfile
cp .env.example .env
# Open .env and fill in OPENROUTER_API_KEY with your own key.
pnpm dev
```

Open **http://127.0.0.1:5173**. Use `pnpm build` followed by `pnpm start` to run the production build locally. The server binds to loopback only.

`.env` contains the key, both model IDs and their display labels, and `PORT`. The defaults are **Nemotron 3.5 Super VL** (`nvidia/nemotron-3.5-super-vl:free`) and **DeepSeek V4.1 Flash** (`deepseek/deepseek-v4.1-flash`, paid). The free ID must end in `:free`; the paid slot expects a base model ID without a variant suffix. Restart the server after editing `.env`. Only `.env.example` belongs in Git. The browser gets model IDs and labels, not the API key. The app never switches to a paid model automatically.

## Demo

1. Ask **“How much did React Compiler improve performance at Zanders?”** with **RAG** and **Show pipeline** enabled in Settings. Open the ranked passages to see the entry reporting 42%.
2. Ask **“What did Nick do on Helical project?”** to see the low-confidence fallback include the Helical AI entry. When no passage qualifies normally, the app sends up to two passages with positive scores and asks the model to ignore irrelevant context.
3. Turn **RAG** off and repeat a question. The same selected model gets the question without local passages. With RAG on, zero positive scores or an unusable index also sends the question without local passages; the UI labels that outcome.
4. Open **Index → projects.md → Sparrow** to see the stored text and its strongest TF-IDF weights. These are term weights, not confidence or query similarity scores. The Index view works without an API key.

The **Settings** controls are independent: hiding the pipeline does not turn retrieval off. **Clear chat** preserves settings and the index. Each question is sent independently; earlier chat turns are not sent to the model. OpenRouter receives the question and any selected passages, so do not submit sensitive material.

## Data, method, and checks

- **Data:** [experience.md](data/sources/experience.md) and [projects.md](data/sources/projects.md), from [tntfx.io](https://tntfx.io/cv). The checked-in JSON index contains 20 chunks; `pnpm index` rebuilds it offline from Markdown (one chunk per level-two heading).
- **Method:** Convert the query into a sparse TF-IDF vector, search by cosine similarity, then rank. Exact names take precedence; otherwise the normal cutoff is `0.18`. Send at most three normal matches or two fallback matches to the selected model via OpenRouter. Keyword-based retrieval can miss paraphrases; citations are not independently verified.
- **Implementation:** React, TypeScript, Tailwind, shadcn/ui, AI Elements, and a Node/Express backend. The repository includes the app source, the example configuration, the reproducible corpus and index, and the [UI design board](docs/design/index.dc.html).
- **Verification:** `pnpm test` runs offline tests with mocked model requests; `pnpm build` checks TypeScript and builds the UI. Neither requires credentials or incurs model charges.

Background: [DataCamp’s introduction to RAG](https://www.datacamp.com/blog/what-is-retrieval-augmented-generation-rag).
