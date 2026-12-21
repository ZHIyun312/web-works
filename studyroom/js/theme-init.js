/**
 * theme-init.js —— 主题预置（非模块，必须在首帧前执行）
 *
 * 为什么单独一个文件、并且在 <head> 里同步加载：
 * 如果等模块加载完再切主题，用户会先看到一帧白色的亮色页面再变暗，
 * 这叫 FOUC（样式闪烁）。同步脚本在 <body> 渲染前把 data-theme 写上，
 * 浏览器第一次绘制就是正确的主题。
 *
 * 它读的键必须和 css/tokens.css 里 [data-theme="dark"] 对应。
 */
(function initTheme() {
  var THEME_KEY = 'jingyuan.theme';
  var root = document.documentElement;
  var saved = null;

  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch (err) {
    saved = null;
  }

  var prefersDark = window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false;

  var theme = saved === 'light' || saved === 'dark'
    ? saved
    : (prefersDark ? 'dark' : 'light');

  root.setAttribute('data-theme', theme);
  root.style.colorScheme = theme;
})();