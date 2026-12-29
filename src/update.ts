import { t } from './i18n.js';
const versionPattern = /^learncore-[a-f0-9]{16}$/;
export function validVersion(value: unknown): value is string {
  return typeof value === 'string' && versionPattern.test(value);
}
export function needsUpdate(current: unknown, remote: unknown) {
  return validVersion(current) && validVersion(remote) && current !== remote;
}
async function remoteVersion(): Promise<string | null> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);
  try {
    const url = new URL('./version.json', location.href);
    url.searchParams.set('_', String(Date.now()));
    const res = await fetch(url, {
      cache: 'no-store',
      credentials: 'same-origin',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return validVersion(data?.version) ? data.version : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}
let diagnostic = '';
export const updateDiagnostic = () => diagnostic;
function report(message: string) {
  diagnostic = message;
  const label = document.getElementById('update-diagnostic');
  if (label) label.textContent = message;
}
let manualSequence = 0;
let manual: Promise<void> | undefined;
let attach: ((reg: ServiceWorkerRegistration) => void) | undefined;
export function checkForUpdate() {
  if (manual) return manual;
  manualSequence++;
  report('正在連線檢查版本…');
  let timer: number;
  const lookup = async () => {
    const service = navigator.serviceWorker;
    if (!service) return '此瀏覽器不支援離線更新，請重新整理網頁。';
    const reg =
      (await service.getRegistration()) ??
      (await service.register('./sw.js', { updateViaCache: 'none' }));
    if (!reg.waiting && !reg.installing) {
      const [latest] = await Promise.all([remoteVersion(), reg.update()]);
      if (!reg.waiting && !reg.installing) {
        const current = document.querySelector<HTMLMetaElement>(
          'meta[name=learncore-version]',
        )?.content;
        if (!latest || !validVersion(current)) return '暫時無法確認網站版本，請連線後重試。';
        if (current === latest) return '已是最新版本';
        return '網站已有新版，尚未完成安裝。請關閉其他 LearnCore 分頁後再試。';
      }
    }
    return reg;
  };
  const deadline = new Promise<string>((resolve) => {
    timer = window.setTimeout(
      () => resolve('檢查逾時。請確認網路後再試，背景更新可能仍在進行。'),
      15000,
    );
  });
  manual = Promise.race([lookup(), deadline])
    .then((result) => {
      if (typeof result === 'string') return report(result);
      attach?.(result);
      window.dispatchEvent(new Event('learncore-update'));
      report(
        result.waiting
          ? '新版已準備好，請按「更新」。'
          : '正在下載新版與已選用的離線內容，完成後會顯示更新提示。',
      );
    })
    .catch(() => report('無法檢查更新，請確認網路連線後重試。'))
    .finally(() => {
      window.clearTimeout(timer);
      manual = undefined;
    });
  return manual;
}
export function setupUpdates() {
  if (!('serviceWorker' in navigator)) return;
  const service = navigator.serviceWorker;
  let controlled = !!service.controller,
    reloading = false,
    checking = false,
    dismissed = false;
  let registration: ServiceWorkerRegistration | undefined;
  const current = document.querySelector<HTMLMetaElement>(
    'meta[name="learncore-version"]',
  )?.content;
  service.addEventListener('controllerchange', () => {
    if (controlled && !reloading) {
      reloading = true;
      const wait = () => {
        if (document.querySelector('.practice-screen')) {
          window.setTimeout(wait, 1000);
          return;
        }
        location.reload();
      };
      wait();
    }
    controlled = true;
  });
  function offer() {
    const worker = registration?.waiting;
    if (!worker || !service.controller || dismissed || document.querySelector('.update-banner'))
      return;
    const bar = document.createElement('aside');
    bar.className = 'update-banner';
    bar.setAttribute('role', 'status');
    const label = document.createElement('span');
    label.textContent = t('有新版本可以使用');
    const update = document.createElement('button');
    update.type = 'button';
    update.className = 'primary';
    update.textContent = t('更新');
    const later = document.createElement('button');
    later.type = 'button';
    later.textContent = t('稍後');
    later.onclick = () => {
      dismissed = true;
      bar.remove();
    };
    update.onclick = () => {
      if (document.querySelector('.practice-screen')) {
        label.textContent = '請先離開練習頁，再按更新';
        return;
      }
      const waiting = registration?.waiting;
      if (!waiting) {
        bar.remove();
        void check();
        return;
      }
      update.disabled = true;
      later.disabled = true;
      label.textContent = t('正在更新…');
      const channel = new MessageChannel();
      const retry = (message: string) => {
        channel.port1.close();
        if (!bar.isConnected || reloading) return;
        label.textContent = message;
        update.disabled = false;
        later.disabled = false;
      };
      const timeout = window.setTimeout(() => retry(t('更新未完成，請稍後再試')), 15000);
      channel.port1.onmessage = () => {
        window.clearTimeout(timeout);
        retry(t('請先關閉其他 LearnCore 分頁，再按更新'));
      };
      waiting.postMessage('ACTIVATE_UPDATE', [channel.port2]);
    };
    bar.append(label, update, later);
    document.body.append(bar);
  }
  const watched = new WeakSet<ServiceWorker>();
  function watch(worker: ServiceWorker | null) {
    if (!worker || watched.has(worker)) return;
    watched.add(worker);
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') {
        report('');
        offer();
      }
      if (worker.state === 'redundant' && worker !== service.controller && !registration?.waiting)
        report('更新安裝未完成，請檢查儲存空間或網路，再手動檢查更新。');
    });
  }
  let nextCheck = 0;
  async function check() {
    if (manual || checking || !registration || Date.now() < nextCheck) return;
    nextCheck = Date.now() + 15 * 60_000;
    checking = true;
    const sequence = manualSequence;
    try {
      // Network-only release check. Even if the manifest is unavailable, ask the browser
      // to check the service-worker script without HTTP cache.
      const latest = await remoteVersion();
      if (sequence !== manualSequence) return;
      if (
        needsUpdate(current, latest) ||
        latest === null ||
        !validVersion(current) ||
        !service.controller
      ) {
        if (!registration.waiting && !registration.installing) await registration.update();
      }
      watch(registration.installing);
      if (sequence === manualSequence)
        report(latest === null ? '暫時無法確認網站版本，請連線後重試。' : '');
      if (latest === null) nextCheck = Date.now() + 60_000;
      offer();
    } catch {
      nextCheck = Date.now() + 60_000;
      if (sequence === manualSequence) report('無法檢查更新，請確認網路連線後重試。');
    } finally {
      checking = false;
    }
  }
  attach = (reg) => {
    if (registration !== reg) reg.addEventListener('updatefound', () => watch(reg.installing));
    registration = reg;
    watch(reg.installing);
  };
  void service
    .register('./sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      attach?.(reg);
      offer();
      void check();
    })
    .catch(() => report('無法啟動離線服務，請再檢查更新。'));
  window.addEventListener('learncore-update', () => {
    dismissed = false;
    report('');
    offer();
  });
  window.addEventListener('pageshow', () => void check());
  window.addEventListener('online', () => void check());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void check();
  });
}
