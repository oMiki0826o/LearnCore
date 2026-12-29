import { relatedTitle } from './catalog.js';
import { readResource } from './resource.js';
import { safeId } from './identifiers.js';
import { reading } from './reading.js';
import { appendContent } from './materials.js';
import { loadQuestion } from './collection.js';
import type { Pack, Question } from './core.js';

export function knowledgePanel(
  pack: Pack,
  question: Question,
  typeset: (node: HTMLElement) => void,
  signal: AbortSignal,
) {
  const panel = document.createElement('details');
  panel.className = 'knowledge';
  const summary = document.createElement('summary');
  summary.textContent = '顯示相關知識';
  panel.append(summary);
  let loaded = false;
  panel.ontoggle = () => {
    if (!panel.open || loaded) return;
    loaded = true;
    const chapters = question.concepts ?? [];
    for (const key of chapters.filter(safeId)) {
      const section = document.createElement('section');
      section.className = 'knowledge-body';
      panel.append(section);
      async function load() {
        section.textContent = '載入考點中…';
        try {
          const article = JSON.parse(
            await readResource(
              './packs/content/' + pack.id + '/knowledge-' + key + '.json',
              signal,
            ),
          );
          if (signal.aborted) return;
          if (
            article.bank !== pack.id ||
            article.id !== key ||
            typeof article.body !== 'string' ||
            !Array.isArray(article.related) ||
            !article.related.includes(question.id)
          )
            throw Error(key);
          section.replaceChildren(reading(article.body));
          const related = new Set(article.related);
          const links = document.createElement('details');
          const label = document.createElement('summary');
          const list = pack.questions.filter((q) => q.id !== question.id && related.has(q.id));
          label.textContent = '同考點歷屆試題（' + list.length + '）';
          links.append(label);
          for (const other of list.reverse()) {
            const item = document.createElement('details');
            const title = document.createElement('summary');
            title.textContent = relatedTitle(other);
            item.append(title);
            const preview = document.createElement('div');
            item.append(preview);
            let ready = false;
            item.ontoggle = async () => {
              if (!item.open || ready) return;
              ready = true;
              preview.textContent = '載入中…';
              try {
                const q = await loadQuestion(pack, other, signal);
                if (signal.aborted) return;
                preview.replaceChildren();
                appendContent(preview, pack, q);
                for (const option of ('options' in q.response ? q.response.options : []) ?? []) {
                  const line = document.createElement('p');
                  line.textContent = option.id + ' · ' + option.text;
                  preview.append(line);
                }
                typeset(preview);
              } catch {
                ready = false;
                preview.textContent = '無法載入，請收合再展開重試。';
              }
            };
            links.append(item);
          }
          if (list.length) section.append(links);
          typeset(section);
        } catch {
          const retry = document.createElement('button');
          retry.type = 'button';
          retry.textContent = '重新載入考點';
          retry.onclick = load;
          section.replaceChildren('考點暫時無法載入。', retry);
        }
      }
      void load();
    }
  };
  return panel;
}
