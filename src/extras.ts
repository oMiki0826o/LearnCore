import { updateDiagnostic } from './update.js';
import { announcements } from './announcements.js';
import { backupPanel } from './backup.js';
import { warning } from './learning.js';
type InstallEvent = Event & { prompt: () => Promise<void> };
let promptEvent: InstallEvent | undefined;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  promptEvent = event as InstallEvent;
});
window.addEventListener('appinstalled', () => {
  promptEvent = undefined;
  document.querySelector('.install-guide')?.remove();
});
function section(label: string, text: string) {
  const item = document.createElement('details');
  item.className = 'info-row';
  const summary = document.createElement('summary');
  summary.textContent = label;
  const body = document.createElement('p');
  body.textContent = text;
  item.append(summary, body);
  return item;
}
function action(label: string, fn: () => void) {
  const button = document.createElement('button');
  button.textContent = label;
  button.onclick = fn;
  return button;
}
export function installGuide(root: HTMLElement, home = false) {
  if (
    matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone
  )
    return;
  try {
    if (home && localStorage.getItem('learncore:hide-install')) return;
  } catch {}
  const guide = section(
    '將 LearnCore 加入主畫面',
    'iPhone 或 iPad：用 Safari 開啟，點「分享」→「加入主畫面」，若有「以 Web App 打開」請啟用，再點「加入」。\nAndroid：在 Chrome 點右上角 ⋮，選「加到主畫面」或「安裝應用程式」。\n電腦：使用網址列的安裝圖示。離線題庫請另至設定下載。',
  );
  guide.classList.add('install-guide');
  guide.ontoggle = () => {
    if (promptEvent && guide.open && !guide.querySelector('.native-install')) {
      const install = action('安裝 LearnCore', async () => {
        const event = promptEvent;
        promptEvent = undefined;
        install.remove();
        await event?.prompt().catch(() => warning('請使用瀏覽器選單安裝。'));
      });
      install.className = 'native-install';
      guide.append(install);
    }
  };
  if (home)
    guide.append(
      action('首頁不再提示', () => {
        try {
          localStorage.setItem('learncore:hide-install', '1');
        } catch {}
        guide.remove();
      }),
    );
  root.append(guide);
}
export function information(root: HTMLElement, viewAll: () => void, expanded: boolean) {
  const version =
    document.querySelector<HTMLMetaElement>('meta[name=learncore-version]')?.content ?? '開發版';
  const group = (name: string) => {
    const title = document.createElement('h2');
    title.className = 'section-label';
    title.textContent = name;
    return title;
  };
  root.append(group('資訊'), announcements(viewAll, expanded), group('一般'));
  installGuide(root);
  const feedback = reportPanel();
  const commit =
    document.querySelector<HTMLMetaElement>('meta[name=learncore-commit]')?.content ?? '本機版';
  const about = section(
    '關於 LearnCore',
    '免費、無廣告、免登入。學習紀錄只保存在本機。程式採 MIT 授權，試題及素材依原來源條件使用。\n版本 ' +
      version +
      ' · ' +
      commit,
  );
  const check = action('檢查更新', async () => {
    check.disabled = true;
    try {
      const registration =
        (await navigator.serviceWorker?.getRegistration()) ??
        (await navigator.serviceWorker?.register('./sw.js', { updateViaCache: 'none' }));
      if (!registration) throw Error();
      await registration.update();
      window.dispatchEvent(new Event('learncore-update'));
      check.textContent =
        registration.waiting || registration.installing ? '已偵測更新' : '已是最新版本';
    } catch {
      check.textContent = '無法檢查，請重試';
    } finally {
      check.disabled = false;
    }
  });
  const diagnostic = document.createElement('p');
  diagnostic.id = 'update-diagnostic';
  diagnostic.setAttribute('role', 'status');
  diagnostic.textContent = updateDiagnostic();
  about.append(check, diagnostic);
  const backup = section(
    '本機備份與還原',
    '點一下就能把紀錄、進度、設定、手寫草稿和自訂題庫存成一個檔案。請妥善保管，檔案沒有加密。原卷與離線題庫需另行下載。',
  );
  backupPanel(backup);
  const storage = section(
    '儲存空間',
    '空間不足時，到「題庫管理」點選科目，清除離線內容即可保留學習紀錄。若直接清除瀏覽器的網站資料，紀錄也會被刪除。',
  );
  const space = document.createElement('p');
  storage.append(space);
  storage.ontoggle = async () => {
    if (!storage.open) return;
    try {
      const { usage, quota } = await navigator.storage.estimate();
      const size = (bytes: number) =>
        bytes >= 1e9 ? (bytes / 1e9).toFixed(1) + ' GB' : (bytes / 1e6).toFixed(1) + ' MB';
      space.textContent =
        usage === undefined ? '無法估算已用空間。' : '本站已使用約 ' + size(usage);
      if (quota)
        space.textContent +=
          '\n瀏覽器允許本站使用的上限約為 ' + size(quota) + '，實際可用空間依裝置狀況而定。';
    } catch {
      space.textContent = '此瀏覽器無法提供容量估計。';
    }
  };
  if (navigator.storage?.persist) {
    const hint = document.createElement('p');
    hint.textContent =
      '可請瀏覽器優先保留本站資料，降低空間不足時被自動清除的機會。仍建議定期備份。';
    const keep = action('申請保留本站資料', async () => {
      keep.disabled = true;
      try {
        keep.disabled = await navigator.storage.persist();
        hint.textContent = keep.disabled
          ? '瀏覽器已同意保留資料。手動清除網站資料仍會刪除紀錄。'
          : '瀏覽器未同意保留資料，請定期下載備份。';
      } catch {
        keep.disabled = false;
        hint.textContent = '無法申請，請定期下載備份。';
      }
    });
    storage.append(hint, keep);
  }
  for (const [text, url] of [
    ['GitHub 專案', ''],
    ['開源授權', '/blob/main/LICENSE'],
    ['已知問題', '/issues'],
  ]) {
    const link = document.createElement('a');
    link.href = 'https://github.com/oMiki0826o/LearnCore' + url;
    link.textContent = text;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    about.append(link);
  }
  return { data: group('資料管理'), backup, storage, other: group('其他'), feedback, about };
}

export function reportPanel(context?: { bank: string; version: string; question: string }) {
  const panel = section(
    context ? '回報題目或詳解問題' : '意見回饋',
    '複製、下載或前往 GitHub 時，會自動附上網站和瀏覽器版本。' +
      (context ? '也會附上題庫版本和題號。' : '') +
      '前往 GitHub 後，由你確認是否公開送出。',
  );
  const type = document.createElement('select');
  type.setAttribute('aria-label', '回報類型');
  for (const name of ['程式', '答案', '題幹', '分類', '解析', '效能', '相容性', '建議'])
    type.add(new Option(name, name));
  if (context) type.value = '解析';
  const preview = document.createElement('textarea');
  preview.setAttribute('aria-label', '回報內容預覽');
  preview.rows = 4;
  preview.placeholder = '請描述遇到的問題，例如「點選數學 A 後，畫面跳回最上方」。';
  const ua = navigator.userAgent;
  const match = ua.match(/(EdgiOS|EdgA|Edg|Firefox|FxiOS|CriOS|Chrome|Version)\/(\d+)/);
  const names: Record<string, string> = {
    EdgiOS: 'Edge',
    EdgA: 'Edge',
    Edg: 'Edge',
    FxiOS: 'Firefox',
    CriOS: 'Chrome',
    Version: 'Safari',
  };
  const browser = ua.match(/Edg(?:iOS|A)?\/(\d+)/)?.[1];
  const diagnostic = [
    ...(context
      ? ['題庫 ' + context.bank + ' · ' + context.version, '題目 ' + context.question]
      : []),
    'LearnCore ' +
      (
        document.querySelector<HTMLMetaElement>('meta[name=learncore-version]')?.content ?? '開發版'
      ).replace(/^learncore-/, ''),
    '瀏覽器 ' +
      (browser
        ? 'Edge ' + browser
        : match
          ? (names[match[1]] ?? match[1]) + ' ' + match[2]
          : '未辨識'),
  ];
  const body = () => [preview.value.trim(), ...diagnostic].join('\n\n').trim();
  const text = () => type.value + '\n' + body();
  const copy = action('複製', async () => {
    try {
      await navigator.clipboard.writeText(text());
      copy.textContent = '已複製';
    } catch {
      copy.textContent = '複製失敗，請下載 TXT';
    }
  });
  const message = document.createElement('span');
  message.setAttribute('role', 'status');
  const save = action('下載 TXT', async () => {
    const file = new File([text()], 'LearnCore-report.txt', { type: 'text/plain' });
    message.textContent = '';
    save.disabled = true;
    try {
      // A native file sheet can be dismissed without navigating the installed app.
      if (navigator.maxTouchPoints && navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        message.textContent = '無法儲存檔案，請改用複製。';
    } finally {
      save.disabled = false;
    }
  });
  const link = document.createElement('a');
  link.textContent = '前往 GitHub 預覽';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const update = () => {
    link.href =
      'https://github.com/oMiki0826o/LearnCore/issues/new?' +
      new URLSearchParams({ title: '[' + type.value + '] LearnCore', body: body() });
    copy.textContent = '複製';
  };
  type.onchange = preview.oninput = update;
  update();
  panel.append(type, preview, copy, save, link, message);
  return panel;
}
