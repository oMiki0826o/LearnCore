export function frontMatter(raw: string, path: string) {
  const match = raw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)([\s\S]*)$/);
  if (!match) throw Error('Markdown 結構無效：' + path);
  let meta: unknown;
  try {
    meta = JSON.parse(match[1]);
  } catch {
    throw Error('Markdown 前置資料必須為 JSON 相容 YAML：' + path);
  }
  if (!meta || typeof meta !== 'object' || Array.isArray(meta))
    throw Error('Markdown 前置資料無效：' + path);
  return { meta: meta as Record<string, unknown>, body: match[2].trim() };
}

export function parseMarkdown(raw: string, path: string) {
  const { meta, body } = frontMatter(raw, path);
  const sections = new Map<string, string[]>();
  let current: string[] | undefined;
  for (const line of body.split('\n')) {
    const heading = line.match(/^#{1,6}\s+(題目|選項|提示|解析)\s*$/);
    if (heading) {
      if (sections.has(heading[1])) throw Error('重複區段：' + path);
      current = [];
      sections.set(heading[1], current);
    } else if (current) current.push(line);
    else if (line.trim()) throw Error('缺少題目標題：' + path);
  }
  const section = (key: string) => sections.get(key)?.join('\n').trim();
  const content = section('題目'),
    solution = section('解析');
  if (!content || !solution) throw Error('題目或解析空白：' + path);
  if (sections.has('選項')) {
    const options = sections
      .get('選項')!
      .filter((line) => line.trim())
      .map((line) => {
        const match = line.match(/^\s*[-*]\s+([\w-]+)\.\s+(.+)$/);
        if (!match) throw Error('選項格式錯誤：' + path);
        return { id: match[1], text: match[2].trim() };
      });
    if (meta.response && typeof meta.response === 'object')
      meta.response = { ...meta.response, options };
    else meta.options = options;
  }
  return { ...meta, content, solution, ...(sections.has('提示') ? { hint: section('提示') } : {}) };
}
