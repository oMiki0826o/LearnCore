// Keep only page state in this document. Never serialize packs or answers into browser history.
export function pageHistory(
  root: HTMLElement,
  restore: () => void,
  capture: () => undefined | (() => void),
) {
  const scope = Math.random().toString(36).slice(2);
  const pages = new Map<number, () => void>();
  let index = 0;
  let leaving = false;
  const state = () => ({ learncore: scope, index });
  history.replaceState(state(), '');
  history.scrollRestoration = 'manual';
  function push(previous: () => void) {
    for (const key of pages.keys()) if (key > index) pages.delete(key);
    pages.set(index, previous);
    pages.delete(index - 40);
    index++;
    history.pushState(state(), '');
  }
  function back() {
    if (leaving) return true;
    if (!pages.has(index - 1)) return false;
    leaving = true;
    history.back();
    return true;
  }
  window.addEventListener('popstate', (event) => {
    leaving = false;
    if (event.state?.learncore !== scope) return;
    const target = event.state.index;
    if (root.inert || root.querySelector('.back-button:disabled')) {
      history.go(index - target);
      return;
    }
    const current = capture();
    if (current) pages.set(index, current);
    const page = pages.get(target);
    index = target;
    if (page) page();
    else restore();
  });
  return { push, back, invalidate: () => pages.clear() };
}

export function swipeBack(root: HTMLElement, back: () => void) {
  let start: { x: number; y: number; time: number } | undefined;
  root.addEventListener(
    'touchstart',
    (event) => {
      start = undefined;
      if (event.touches.length !== 1 || !(event.target instanceof Element)) return;
      if (
        event.target.closest(
          'input,textarea,select,canvas,math-field,.scratch,.math-input,mjx-container,table,[contenteditable]',
        )
      )
        return;
      for (let el: Element | null = event.target; el && el !== root; el = el.parentElement) {
        if (
          el.scrollWidth > el.clientWidth + 2 &&
          /auto|scroll/.test(getComputedStyle(el).overflowX)
        )
          return;
      }
      const touch = event.touches[0];
      if (touch.clientX < 24 || touch.clientX > innerWidth - 24) return;
      start = { x: touch.clientX, y: touch.clientY, time: event.timeStamp };
    },
    { passive: true },
  );
  root.addEventListener('touchcancel', () => {
    start = undefined;
  });
  root.addEventListener(
    'touchend',
    (event) => {
      const origin = start;
      start = undefined;
      if (
        !origin ||
        event.touches.length ||
        event.timeStamp - origin.time > 750 ||
        window.getSelection()?.toString()
      )
        return;
      const touch = event.changedTouches[0];
      const dx = Math.abs(touch.clientX - origin.x);
      if (dx < 75 || dx < 2.5 * Math.abs(touch.clientY - origin.y)) return;
      if (event.cancelable) event.preventDefault();
      back();
    },
    { passive: false },
  );
}
