export const $ = (selector, scope = document) => scope.querySelector(selector);
export const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

export const on = (target, event, handler, options) => {
  if (!target) return () => {};
  target.addEventListener(event, handler, options);
  return () => target.removeEventListener(event, handler, options);
};

export const setTextTemporarily = (element, text, delay = 1300) => {
  if (!element) return;
  const originalText = element.textContent;
  element.textContent = text;
  window.setTimeout(() => {
    element.textContent = originalText;
  }, delay);
};
