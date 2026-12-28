export type Topic = { id: string; name: string; parentId?: string; icon?: string };
export function indexTopics(topics: Topic[]) {
  const nodes = new Map(topics.map((t) => [t.id, t]));
  if (nodes.size !== topics.length) throw Error('重複章節');
  const children = new Map<string | undefined, Topic[]>();
  for (const node of topics) {
    if (node.parentId !== undefined && !nodes.has(node.parentId)) throw Error('章節上層不存在');
    const list = children.get(node.parentId) ?? [];
    list.push(node);
    children.set(node.parentId, list);
  }
  function descendants(parent?: string) {
    const ids: string[] = parent === undefined ? [] : [parent];
    const pending = [parent];
    while (pending.length) {
      for (const child of children.get(pending.pop()) ?? []) {
        ids.push(child.id);
        pending.push(child.id);
      }
    }
    return ids;
  }
  if (descendants().length !== nodes.size) throw Error('章節循環引用');
  return { nodes, children, descendants };
}

export function indexQuestions<T extends { topics: string[] }>(
  subject: { topics: Topic[] },
  questions: T[],
) {
  const { nodes } = indexTopics(subject.topics);
  const result = new Map<string, T[]>();
  for (const q of questions) {
    const seen = new Set<string>();
    for (const start of q.topics) {
      let id: string | undefined = start;
      while (id && !seen.has(id)) {
        seen.add(id);
        const list = result.get(id) ?? [];
        list.push(q);
        result.set(id, list);
        id = nodes.get(id)?.parentId;
      }
    }
  }
  return result;
}
