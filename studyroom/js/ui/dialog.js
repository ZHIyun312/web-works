/**
 * ui/dialog.js —— 原生 <dialog> 的封装
 *
 * 它解决三个真问题：
 *  1. 打开弹窗时背景还能滚（移动端尤其明显）→ 锁 html 滚动；
 *  2. 锁滚动会让页面「跳一下」（滚动条消失，宽度多出 15px）→ 补偿 padding；
 *  3. 关闭后焦点不知道去哪（键盘用户直接迷路）→ 记住触发元素，关闭时还回去。
 *
 * 用原生 showModal() 而不是自己造遮罩：
 * 它自带焦点陷阱、Esc 关闭、::backdrop、以及惰性化背景内容（inert）。
 */

let lockCount = 0;

/** 锁滚动 + 补偿宽度 */
function lockScroll() {
  if (lockCount === 0) {
    const gap = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.setProperty('--scrollbar-gap', `${gap}px`);
    document.documentElement.style.paddingRight = gap > 0 ? `${gap}px` : '';
    document.documentElement.classList.add('is-locked');
  }
  lockCount += 1;
}

function unlockScroll() {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) {
    document.documentElement.classList.remove('is-locked');
    document.documentElement.style.paddingRight = '';
    document.documentElement.style.removeProperty('--scrollbar-gap');
  }
}

/**
 * 打开弹窗
 * @param {HTMLDialogElement} dialog
 * @param {HTMLElement} trigger 触发按钮，关闭后焦点回到它
 */
export function openDialog(dialog, trigger = null) {
  if (!dialog || dialog.open) return;

  // 记住触发者：优先级是「显式传入 > document.activeElement」
  const opener = trigger || document.activeElement;

  lockScroll();
  dialog.showModal();

  // 让焦点落到第一个可聚焦控件上（原生会聚焦 dialog 本身，读屏体验差）
  const focusables = dialog.querySelectorAll(
    'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  if (focusables.length) {
    // 优先聚焦「主要操作」，避免一进来就停在关闭按钮上
    const primary = dialog.querySelector('[data-autofocus], .btn--primary, .field__input');
    (primary || focusables[0]).focus();
  }

  const onClose = () => {
    unlockScroll();
    dialog.removeEventListener('close', onClose);
    // 回到触发者；如果它已经不在文档里（列表被重渲染），退到 body
    if (opener && typeof opener.focus === 'function' && document.body.contains(opener)) {
      opener.focus();
    }
  };
  dialog.addEventListener('close', onClose);
}

/** 关闭（统一走 close()，触发上面的 restore） */
export function closeDialog(dialog) {
  if (dialog && dialog.open) dialog.close();
}

/**
 * 给弹窗接上「点遮罩关闭」。
 * 注意：原生 dialog 的遮罩是 ::backdrop，点它是点不到 dialog 的；
 * 能点到的「遮罩」其实是 dialog 元素自身的 padding 区域（内容之外）。
 * 所以这里用 target === dialog 判断，只在点到内容区之外时关闭。
 */
export function bindBackdropClose(dialog) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      // 有些对话框（确认中）不该被误关，用 data-dismissible="false" 标记
      if (dialog.dataset.dismissible === 'false') return;
      dialog.close();
    }
  });
}

/** 一次性绑定：所有 dialog 都支持点遮罩与 Esc（Esc 是原生行为，无需处理） */
export function setupDialogs(dialogs) {
  dialogs.forEach((d) => {
    if (d) bindBackdropClose(d);
  });
}