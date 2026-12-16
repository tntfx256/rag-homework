# RAG Chat · design revision 1

Open `index.dc.html` directly. Rebuild with `python3 -I build.py` from this folder. Static boards only; app behavior and API calls are not implemented.

The student demos a single question to an instructor. The main risk is that hiding the visual looks like disabling retrieval, or that “local index” sounds like the entire app is offline. The header shows the two settings separately; the graph identifies local search and the answer can show retrieved passages. The model requires OpenRouter; the prompt and retrieved context leave the local app. The example prompt, answer, passages and counts are illustrative, not actual outputs.

Validation task: Ask the example question, hide the graph and ask again, then disable RAG and repeat. Identify which turns used the index and find their sources. Next, recover from the free model reaching its limit without accidentally making a paid request. This is a proposed demo walkthrough, not a participant test.

| Interaction | Reference (checked 12 Dec 2026) | Decision |
|---|---|---|
| Compose and choose a model | [shadcn AI Elements](https://ui.shadcn.com/docs/ai-elements), [Model Selector](https://ui.shadcn.com/docs/ai-elements/base/model-selector) · component docs | Reuse Chat, Message, Prompt Input, Model Selector and Sources in the build; show Free and Paid next to the model. Only two choices, no custom model management. The former standalone AI Elements site now points to shadcn. |
| See what supported an answer | [ChatGPT Search](https://help.openai.com/en/articles/9237897-chatgpt-search), [GitHub Copilot](https://docs.github.com/en/copilot/concepts/chat) · product docs | Adopt per-answer expandable sources; unlike web search and repository-aware assistants, keep the scope to one prebuilt local index. |
| See progress while waiting | [NN/g system status](https://www.nngroup.com/articles/visibility-system-status/) · guidance | Show named stages and statuses rather than an invented percentage or model reasoning. Condense to two stages when RAG is off. |
| Separate offline and live work | [DataCamp RAG article](https://www.datacamp.com/blog/what-is-retrieval-augmented-generation-rag) · user reference, HTTP 403 from this session | Use the specified prebuilt index; no indexing/upload UI. Only question embedding and lookup happen live on the retrieval side. |

Walkthrough and critique: the top status badges make the two switches distinguishable (major ambiguity addressed); completed, waiting, active and failed steps have text as well as colour; recovery preserves input and paid retry is explicit; desktop horizontal flow stacks vertically on phone. Settings and reset stay in the chat; confirm reset before discarding messages, but preserve both switches and the index. No history, account UI or document manager.

Chrome: checked that each board rendered in both themes, no JS errors or component overflow in the inspected regions, Fit/100%, scroll, menu via mouse and keyboard, focus return and theme persistence. JAI Browser pane: direct file URL not supported; localhost loaded the board and advanced to the next screen. WebKit automation did not complete; Safari visual and full contrast checks remain unverified. No product behavior has been tested.

Revision 2: approved read-only **Local index** dialog (Index boards). The demo task is to open the index, choose a document and inspect a chunk and a few actual vector weights. The diagram represents `Markdown document → chunk → sparse TF-IDF vector`; it is not a SQL schema or a plot of semantic proximity. The main risk is mistaking embedding weights for search scores, so the chunk detail labels them separately. Closing the viewer does not change chat or settings. The existing chat states now illustrate the public portfolio corpus rather than the retired fictional corpus.

- [DB Browser for SQLite](https://sqlitebrowser.org/) (checked 15 Dec 2026, project documentation): adopts separate structure and records views conceptually; rejects editing operations for this homework.
- [Mermaid ER diagrams](https://mermaid.js.org/syntax/entityRelationshipDiagram.html) (checked 15 Dec 2026, documentation): relationships are useful; skip full ER notation because the actual store is a JSON index, not tables.
- The existing dialog and disclosure patterns keep the inspector out of the single-chat workflow. The static board uses two actual sample weights rounded to three decimals; it shows no query ranking or provider calls.
