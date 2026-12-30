import { readResource } from './resource.js';
import { reading } from './reading.js';
type Announcement = {
  id: string;
  title: string;
  date: string;
  type: string;
  commit?: string;
  file: string;
  hash: string;
};
export function announcements(viewAll?: () => void, expanded = false) {
  const news = document.createElement(viewAll ? 'details' : 'section');
  news.className = 'info-row announcements';
  if (news instanceof HTMLDetailsElement) news.open = expanded;
  const label = document.createElement('summary');
  label.textContent = '公告';
  const list = document.createElement('div');
  if (viewAll) news.append(label, list);
  else news.append(list);
  async function load() {
    list.setAttribute('aria-busy', 'true');
    list.textContent = '讀取公告中…';
    try {
      const entries: Announcement[] = JSON.parse(await readResource('./announcements/index.json'));
      const unread = new Set(
        entries
          .filter((e) => {
            try {
              return localStorage.getItem('learncore:news:' + e.id) !== e.hash;
            } catch {
              return true;
            }
          })
          .map((e) => e.id),
      );
      const mark = () => {
        label.classList.toggle('unread', unread.size > 0);
        label.setAttribute('aria-label', unread.size ? '公告，' + unread.size + ' 則未讀' : '公告');
      };
      mark();
      list.textContent = entries.length ? '' : '目前沒有公告';
      // Keep an open article in place until the next visit to settings.
      const preview = unread.size
        ? entries.filter((entry) => unread.has(entry.id)).slice(0, 3)
        : entries.slice(0, 1);
      for (const entry of viewAll ? preview : entries) {
        const item = document.createElement('details');
        item.className = 'tree-row';
        const title = document.createElement('summary');
        title.classList.toggle('unread', unread.has(entry.id));
        const date = document.createElement('time');
        date.dateTime = entry.date;
        date.textContent = entry.date;
        const heading = document.createElement('span');
        heading.textContent = entry.title;
        title.append(date, heading);
        const body = document.createElement('div');
        item.append(title, body);
        if (entry.commit) {
          const version = document.createElement('small');
          version.textContent = '版本 ' + entry.commit;
          item.append(version);
        }
        let loaded = false;
        item.ontoggle = async () => {
          if (!item.open || loaded) return;
          loaded = true;
          body.textContent = '載入中…';
          try {
            body.replaceChildren(reading(await readResource('./announcements/' + entry.file)));
            try {
              localStorage.setItem('learncore:news:' + entry.id, entry.hash);
            } catch {
              const note = document.createElement('p');
              note.setAttribute('role', 'status');
              note.textContent = '無法儲存已讀狀態。請確認網站儲存權限，再收合並重新展開。';
              body.prepend(note);
              loaded = false;
              return;
            }
            unread.delete(entry.id);
            title.classList.remove('unread');
            mark();
          } catch {
            loaded = false;
            body.textContent = '公告尚未下載，請連線後重新展開。';
          }
        };
        list.append(item);
      }
      if (viewAll) {
        const link = document.createElement('a');
        link.href = '#announcements';
        link.textContent = '查看所有公告';
        link.onclick = (e) => {
          e.preventDefault();
          viewAll();
        };
        list.append(link);
      }
    } catch {
      const retry = document.createElement('button');
      retry.textContent = '無法讀取公告，重試';
      retry.onclick = load;
      list.replaceChildren(retry);
    } finally {
      list.removeAttribute('aria-busy');
    }
  }
  void load();
  return news;
}
