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
  const aliases = new Map([
    ['question', '題目'],
    ['options', '選項'],
    ['hint', '提示'],
    ['explanation', '解析'],
    ['solution', '解析'],
  ]);
  let fence = '';
  for (const line of body.split('\n')) {
    const marker = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
    const inside = !!fence;
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1].startsWith(fence) && !marker[2].trim()) fence = '';
    }
    const heading =
      !inside &&
      line.match(/^#{1,6}\s+(題目|選項|提示|解析|question|options|hint|explanation|solution)\s*$/i);
    if (heading) {
      const name = aliases.get(heading[1].toLowerCase()) ?? heading[1];
      if (sections.has(name)) throw Error('重複區段：' + path);
      current = [];
      sections.set(name, current);
    } else if (current) current.push(line);
    else if (line.trim()) throw Error('缺少題目標題：' + path);
  }
  if (fence) throw Error('程式碼區塊未結束：' + path);
  const section = (key: string) => sections.get(key)?.join('\n').trim();
  const content = section('題目'),
    solution = section('解析') ?? '';
  if (!content) throw Error('題目空白：' + path);
  if (!solution) meta.solutionStatus = 'answer-key';
  if (sections.has('選項')) {
    const options: { id: string; text: string }[] = [];
    for (const line of sections.get('選項')!) {
      const match = line.match(/^\s*[-*]\s+([\w-]+)\.\s+(.+)$/);
      if (match) options.push({ id: match[1], text: match[2].trim() });
      else if (options.length && (!line.trim() || /^\s/.test(line)))
        options[options.length - 1].text += '\n' + line.trimEnd();
      else if (line.trim()) throw Error('選項格式錯誤：' + path);
    }
    for (const option of options) option.text = option.text.trimEnd();
    if (meta.response && typeof meta.response === 'object')
      meta.response = { ...meta.response, options };
    else meta.options = options;
  }
  return { ...meta, content, solution, ...(sections.has('提示') ? { hint: section('提示') } : {}) };
}
