// Deliberately small Markdown subset. Never interpret HTML or arbitrary URLs.
export function reading(text: string, imageURL?: (name: string) => string | undefined) {
  const fragment = document.createDocumentFragment();
  const lines = text.replace(/\r/g, '').split('\n');
  const cells = (s: string) =>
    s
      .trim()
      .replace(/^\||\|$/g, '')
      .split('|')
      .map((cell) => cell.trim());
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const heading = /^#{1,6}\s+(.+)/.exec(line);
    const image = /^!\[([^\]]*)\]\(([\w-]+\.(?:png|jpg|webp))\)$/.exec(line);
    if (image && imageURL?.(image[2])) {
      const img = document.createElement('img');
      img.src = imageURL(image[2])!;
      img.alt = image[1];
      img.loading = 'lazy';
      img.className = 'exam-illustration';
      fragment.append(img);
    } else if (
      line.includes('|') &&
      lines[i + 1]?.includes('|') &&
      cells(lines[i + 1]).every((c) => /^:?-{3,}:?$/.test(c))
    ) {
      const wrap = document.createElement('div');
      wrap.className = 'table-scroll';
      const table = document.createElement('table');
      const header = table.createTHead().insertRow();
      for (const label of cells(line)) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = label;
        header.append(th);
      }
      const body = table.createTBody();
      i++;
      while (lines[i + 1]?.includes('|')) {
        const tr = body.insertRow();
        for (const value of cells(lines[++i])) tr.insertCell().textContent = value;
      }
      wrap.append(table);
      fragment.append(wrap);
    } else if (/^[-*] /.test(line)) {
      const list = document.createElement('ul');
      do {
        const li = document.createElement('li');
        li.textContent = lines[i].trim().slice(2);
        list.append(li);
        i++;
      } while (/^[-*] /.test(lines[i]?.trim() ?? ''));
      i--;
      fragment.append(list);
    } else {
      const node = document.createElement(heading ? 'h4' : 'p');
      let body = heading?.[1] ?? lines[i];
      if (!heading)
        while (lines[i + 1]?.trim() && !/^(?:#{1,6} |[-*] |!\[|\|)/.test(lines[i + 1].trim()))
          body += '\n' + lines[++i];
      node.textContent = body;
      fragment.append(node);
    }
  }
  return fragment;
}
