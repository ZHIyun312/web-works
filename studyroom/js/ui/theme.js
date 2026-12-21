/**
 * ui/theme.js —— 主题切换
 *
 * theme-init.js 负责首帧前把初始主题写上（避免白闪），
 * 这个模块负责「切换 + 持久化 + 广播」。
 *
 * 广播一个自定义事件，是为了让 Canvas 图表知道「颜色变了，要重绘」——
 * Canvas 画的是像素，不会跟着 CSS 变量自动变色（T15）。
 */

export const THEME_KEY = 'jingyuan.theme';
export const THEME_EVENT = 'jingyuan:themechange';

export function currentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme, { persist = true, broadcast = true } = {}) {
  const next = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  document.documentElement.style.colorScheme = next;

  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (err) {
      /* 存储不可用时只影响记忆，不影响本次切换 */
    }
  }

  if (broadcast) {
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { theme: next } }));
  }
  return next;
}

export function toggleTheme() {
  return applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
}

/**
 * 绑定切换按钮。
 * aria-pressed 表示「暗色是否开启」，读屏会念「切换主题，已按下」。
 */
export function bindThemeToggle(button) {
  if (!button) return;
  const sync = () => {
    button.setAttribute('aria-pressed', String(currentTheme() === 'dark'));
    button.title = currentTheme() === 'dark' ? '切换到亮色主题' : '切换到暗色主题';
  };
  sync();
  button.addEventListener('click', () => {
    toggleTheme();
    sync();
  });
  window.addEventListener(THEME_EVENT, sync);
}