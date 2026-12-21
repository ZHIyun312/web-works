/**
 * ui/shell.js —— 三个页面共用的外壳：页头、角标、主题、资料按钮
 *
 * 为什么抽出来：
 * 页头在三个 HTML 里是三份重复的标记，但「当前页高亮」「待使用角标」
 * 这些**行为**只应该有一份实现。标记可以重复，逻辑不能重复。
 */

import { bindThemeToggle } from './theme.js';
import { statusOf, STATUS } from '../core/booking.js';
import { profileLabel } from './profile.js';

/** 高亮当前页：靠 body 上的 data-page 判断，不依赖 URL 解析 */
export function markCurrentPage(page) {
  document.querySelectorAll('.nav__link').forEach((link) => {
    const isCurrent = link.dataset.page === page;
    if (isCurrent) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

/** 待使用数量角标 */
export function renderBadge(bookings, now = new Date()) {
  const badge = document.querySelector('[data-badge]');
  if (!badge) return;
  const count = bookings.filter((b) => statusOf(b, now) === STATUS.PENDING).length;
  badge.textContent = String(count);
  badge.hidden = count === 0;
}

/** 页头的资料按钮文案 */
export function renderProfileEntry(profile) {
  const btn = document.getElementById('profileBtn');
  const label = document.getElementById('profileLabel');
  if (label) label.textContent = profileLabel(profile);
  if (btn) {
    btn.setAttribute(
      'aria-label',
      profile?.name ? `个人资料：${profile.name}` : '填写个人资料'
    );
  }
}

/**
 * 初始化外壳。
 * 返回一个 refresh(state) 供页面在数据变化后调用。
 */
export function initShell({ page }) {
  markCurrentPage(page);

  const themeBtn = document.getElementById('themeToggle');
  bindThemeToggle(themeBtn);

  const profileBtn = document.getElementById('profileBtn');
  const profileDialog = document.getElementById('profileDialog');
  if (profileBtn && profileDialog) {
    profileBtn.addEventListener('click', () => {
      // 打开逻辑由各页注入（要预填表单），这里只做「事件挂载」
      profileBtn.dispatchEvent(new CustomEvent('shell:openprofile', { bubbles: true }));
    });
  }

  return {
    refresh(state, now = new Date()) {
      renderBadge(state?.bookings || [], now);
      renderProfileEntry(state?.profile);
    }
  };
}