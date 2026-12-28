import { indexQuestions, indexTopics } from './curriculum.js';
import type { Question, Subject } from './core.js';

export function chapterBrowser(
  subject: Subject,
  questions: Question[],
  open: (topic: string) => void,
) {
  const root = document.createElement('details');
  root.className = 'bank-tree';
  const label = document.createElement('summary');
  label.textContent = subject.name + ' 章節';
  root.append(label);
  root.ontoggle = () => {
    if (!root.open || root.childElementCount > 1) return;
    const { children } = indexTopics(subject.topics);
    const index = indexQuestions(subject, questions);
    function expand(parent: HTMLElement, id?: string) {
      for (const topic of children.get(id) ?? []) {
        const count = index.get(topic.id)?.length ?? 0;
        const start = document.createElement('button');
        start.disabled = count === 0;
        start.onclick = () => open(topic.id);
        const title = topic.name + ' · ' + count + ' 題';
        if (!children.has(topic.id)) {
          start.textContent = title;
          parent.append(start);
          continue;
        }
        const group = document.createElement('details');
        group.className = 'bank-tree';
        const heading = document.createElement('summary');
        heading.textContent = title;
        start.textContent = '練習整個單元';
        group.append(heading, start);
        group.ontoggle = () => {
          if (group.open && group.childElementCount === 2) expand(group, topic.id);
        };
        parent.append(group);
      }
    }
    expand(root);
    if (root.childElementCount === 1) root.append('尚未分類');
  };
  return root;
}
