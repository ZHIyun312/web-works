/**
 * boot-check.js —— 启动兜底提示（普通脚本，不是模块）
 *
 * 为什么需要它：
 * 本项目用 ES Modules，浏览器在 file:// 协议下会因 CORS 拒载模块脚本，
 * 结果是 HTML 正常显示、但所有交互都没了——页面看起来"渲染了一半"，
 * 不懂的人会以为代码坏了。
 *
 * 这个脚本用普通 <script> 加载（file:// 下能跑），
 * 等一会儿检查 window.__JY__ 是否出现：
 *   - 出现了 → 一切正常，什么都不做；
 *   - 没出现 → 说明模块没跑起来，在顶部插一条提示，告诉用户怎么启动本地服务器。
 *
 * 它不修问题，只负责"让问题自己说出来"。
 */
(function bootCheck() {
  var TIMEOUT = 2000;

  function banner() {
    if (document.getElementById('bootError')) return;

    var wrap = document.createElement('div');
    wrap.id = 'bootError';
    wrap.setAttribute('role', 'alert');
    wrap.style.cssText = [
      'position:fixed', 'left:50%', 'top:12px', 'transform:translateX(-50%)',
      'z-index:9999', 'max-width:min(92vw,720px)', 'padding:14px 18px',
      'border-radius:10px', 'background:#a8483d', 'color:#fff',
      'font:14px/1.7 "Microsoft YaHei",system-ui,sans-serif',
      'box-shadow:0 12px 32px rgba(0,0,0,.35)'
    ].join(';');

    var isFile = location.protocol === 'file:';
    wrap.innerHTML = isFile
      ? '<b>页面脚本没有加载起来</b><br>' +
        '你正在用 <code>file://</code> 直接打开文件，浏览器出于安全策略会拒绝加载 ES Modules。<br>' +
        '请在工程目录执行 <code>python -m http.server 8080</code>，' +
        '再访问 <code>http://127.0.0.1:8080/index.html</code>。'
      : '<b>页面脚本没有加载起来</b><br>' +
        '请打开控制台（F12）查看具体报错；' +
        '确认是从工程根目录启动的服务器，且 js/ 目录完整。';

    document.body.appendChild(wrap);
  }

  window.setTimeout(function () {
    if (!window.__JY__) banner();
  }, TIMEOUT);
})();