/**
 * ui/toast.js —— 轻提示
 *
 * 为什么不用 alert()：
 * alert 会阻塞主线程、抢焦点、无法自动消失，而且样式不可控；
 * 任务书 4.2 E 明确禁止把 alert/confirm 当主要交互。
 *
 * 用 aria-live="polite" 的区域，读屏会把提示念出来，同时不打断当前操作。
 */

const STACK_ID = 'toastStack';
let live = null;

function ensureStack() {
  if (live && document.body.contains(live)) return live;

  let stack = document.getElementById(STACK_ID);
  if (!stack) {
    stack = document.createElement('div');
    stack.id = STACK_ID;
    stack.className = 'toast-stack';
    // 读屏：polite = 等当前朗读结束再念，不打断
    stack.setAttribute('role', 'status');
    stack.setAttribute('aria-live', 'polite');
    stack.setAttribute('aria-atomic', 'false');
    document.body.appendChild(stack);
  }
  live = stack;
  return stack;
}

/**
 * 显示一条提示
 * @param {string} message 文案
 * @param {'info'|'ok'|'warn'|'error'} type 类型
 * @param {number} duration 毫秒；0 表示不自动消失
 */
export function showToast(message, type = 'info', duration = 3200) {
  const stack = ensureStack();

  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  // textContent 而不是 innerHTML：用户输入的姓名将来可能出现在提示里，
  // 拼进 HTML 就给了 XSS 的机会（T19）
  el.textContent = message;
  stack.appendChild(el);

  // 同屏最多 3 条，多了把最旧的挤掉，避免遮挡主要操作
  while (stack.children.length > 3) {
    stack.removeChild(stack.firstElementChild);
  }

  if (duration > 0) {
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 160ms ease';
      setTimeout(() => el.remove(), 180);
    }, duration);
  }

  return el;
}

export const toast = {
  info: (m, d) => showToast(m, 'info', d),
  ok: (m, d) => showToast(m, 'ok', d),
  warn: (m, d) => showToast(m, 'warn', d),
  error: (m, d) => showToast(m, 'error', d)
};