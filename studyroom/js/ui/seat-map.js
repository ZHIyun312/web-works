/**
 * ui/seat-map.js —— 座位图组件
 *
 * 三个设计决定，每个都有代价，写在下面：
 *
 * 1) 只创建一次 DOM，之后只改 class / aria。
 *    64 个按钮重建一次 DOM 会产生 64 次布局，切换时段时肉眼可见地卡。
 *    代价：状态更新要自己算（见 applyStates）。
 *
 * 2) 漫游焦点（roving tabindex）：整个座位图只有 1 个 tabindex="0"。
 *    如果给 64 个座位都加 tabindex="0"，键盘用户要按 64 次 Tab 才能离开座位图
 *    （任务书 10.4 第 2 条点名了这个坑）。
 *    方向键在座位之间移动，Home/End 跳到行首/行尾。
 *
 * 3) 筛选不重建 DOM，只隐藏。
 *    编号和键盘顺序必须保持不变（任务书 4.2 A），所以隐藏而不是删除；
 *    方向键移动时要跳过隐藏的座位（T08）。
 */

import { SEATS, AREAS } from '../data/seats.js';

const SEAT_STATE = {
  FREE: 'free',
  PICKED: 'picked',
  TAKEN: 'taken',
  REPAIR: 'repair'
};

export function createSeatMap(root, { onPick, onBlocked }) {
  if (!root) throw new Error('createSeatMap 需要一个容器元素');

  const buttons = new Map(); // seatNo -> button
  let activeSeatNo = null;   // 漫游焦点落在哪个座位
  let cols = 6;              // 当前视觉列数（响应式会变）

  /** 建一次 DOM：按区域分组，组内按编号顺序 */
  function build() {
    root.textContent = '';
    for (const area of AREAS) {
      const seats = SEATS.filter((s) => s.area === area.id);

      const group = document.createElement('section');
      group.className = 'seat-group';
      group.setAttribute('aria-label', `${area.name}（${seats.length} 个座位）`);

      const head = document.createElement('h3');
      head.className = 'seat-group__head';
      // 带上区域字母（A/B/C），与记录页的「B-01 · B 区」叫法保持一致；
      // 否则两页各说各的，老师一眼就看出对不上
      head.textContent = `${area.id} 区 · ${area.name} · ${area.desc}`;

      const grid = document.createElement('div');
      grid.className = 'seat-map';
      grid.setAttribute('role', 'grid');
      grid.setAttribute('aria-label', `${area.name}座位图`);
      grid.dataset.area = area.id;

      for (const seat of seats) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'seat';
        btn.dataset.seatNo = seat.no;
        btn.dataset.area = seat.area;
        btn.setAttribute('role', 'gridcell');
        btn.setAttribute('tabindex', '-1');
        // aria-label 让读屏念出「A-01，静音区，可预约」，而不是只念一个编号
        btn.setAttribute('aria-label', `${seat.no}，${area.id} 区 ${area.name}`);

        const no = document.createElement('span');
        no.className = 'seat__no';
        no.textContent = seat.no.split('-')[1];

        const tag = document.createElement('span');
        tag.className = 'seat__tag';
        tag.textContent = seat.features[0] || '';

        btn.append(no, tag);
        btn.addEventListener('click', () => handleClick(seat));
        grid.appendChild(btn);
        buttons.set(seat.no, btn);
      }

      group.append(head, grid);
      root.appendChild(group);
    }

    /* 键盘导航：整张图监听一次，而不是给 64 个按钮各绑一套 */
    root.addEventListener('keydown', onKeyDown);
    /* 焦点进入时记住它，离开时清掉 */
    root.addEventListener('focusin', (e) => {
      const no = e.target?.dataset?.seatNo;
      if (no) {
        activeSeatNo = no;
        syncTabIndex();
      }
    });

    syncTabIndex();
  }

  /** 计算当前可点的座位（隐藏的不算） */
  function visibleSeats() {
    return SEATS.filter((s) => buttons.get(s.no)?.closest('.seat-group')?.hidden !== true);
  }

  /** 当前列数：从实际布局里量，而不是猜断点 */
  function measureCols() {
    const grid = root.querySelector('.seat-map:not([hidden])');
    if (!grid) return cols;
    const style = getComputedStyle(grid);
    const count = style.gridTemplateColumns.split(' ').filter(Boolean).length;
    if (count > 0) cols = count;
    return cols;
  }

  /** 只留一个 tabindex="0" */
  function syncTabIndex() {
    const vis = visibleSeats();
    if (!vis.length) return;
    if (!activeSeatNo || !vis.some((s) => s.no === activeSeatNo)) {
      activeSeatNo = vis[0].no;
    }
    vis.forEach((s) => {
      buttons.get(s.no)?.setAttribute('tabindex', s.no === activeSeatNo ? '0' : '-1');
    });
  }

  /** 方向键 / Home / End */
  function onKeyDown(event) {
    const key = event.key;
    const no = event.target?.dataset?.seatNo;
    if (!no) return;

    const vis = visibleSeats();
    const index = vis.findIndex((s) => s.no === no);
    if (index < 0) return;

    const step = measureCols();
    let next = -1;

    switch (key) {
      case 'ArrowRight': next = index + 1; break;
      case 'ArrowLeft': next = index - 1; break;
      case 'ArrowDown': next = index + step; break;
      case 'ArrowUp': next = index - step; break;
      case 'Home': next = index - ((index) % step); break;   // 行首
      case 'End': next = index + (step - 1 - (index % step)); // 行尾
      case 'Enter':
      case ' ':
        // 原生 button 会自己触发 click，这里不用处理
        return;
      case 'Escape': {
        // 从座位图整体退出：焦点回到座位图前一个可聚焦元素
        const grid = buttons.get(no)?.closest('.seat-map');
        if (grid) {
          const first = grid.querySelector('.filter');
          (first || document.getElementById('regionFilters'))?.focus();
        }
        return;
      }
      default:
        return;
    }

    if (next < 0) next = 0;
    if (next >= vis.length) next = vis.length - 1;

    event.preventDefault();
    const target = buttons.get(vis[next].no);
    if (target) {
      activeSeatNo = vis[next].no;
      syncTabIndex();
      target.focus();
    }
  }

  function handleClick(seat) {
    const btn = buttons.get(seat.no);
    const state = btn.dataset.state;
    if (state === SEAT_STATE.TAKEN) {
      onBlocked?.('这个座位在该时段已被预约，换一个吧', seat);
      return;
    }
    if (state === SEAT_STATE.REPAIR) {
      onBlocked?.('这个座位在维修，暂不可约', seat);
      return;
    }
    onPick?.(seat);
  }

  /**
   * 应用状态。
   * @param {Map<string,string>} stateMap seatNo -> state
   */
  function applyStates(stateMap) {
    for (const seat of SEATS) {
      const btn = buttons.get(seat.no);
      if (!btn) continue;
      const state = stateMap.get(seat.no) || SEAT_STATE.FREE;
      btn.dataset.state = state;

      btn.classList.toggle('seat--free', state === SEAT_STATE.FREE);
      btn.classList.toggle('seat--picked', state === SEAT_STATE.PICKED);
      btn.classList.toggle('seat--taken', state === SEAT_STATE.TAKEN);
      btn.classList.toggle('seat--repair', state === SEAT_STATE.REPAIR);

      // 已约 / 维修：用 aria-disabled 而不是 disabled，
      // 因为 disabled 的按钮无法聚焦，键盘用户会「跳过」它，
      // 也就听不到「为什么不能点」——而任务书要求「点击要给原因」。
      const blocked = state === SEAT_STATE.TAKEN || state === SEAT_STATE.REPAIR;
      btn.setAttribute('aria-disabled', String(blocked));
      btn.setAttribute('aria-pressed', String(state === SEAT_STATE.PICKED));

      const label = state === SEAT_STATE.TAKEN ? '已预约'
        : state === SEAT_STATE.REPAIR ? '维修中'
          : state === SEAT_STATE.PICKED ? '已选中'
            : '可预约';
      btn.setAttribute('aria-label', `${seat.no}，${seat.areaName}，${label}`);
    }
  }

  /** 区域筛选：只隐藏，不重建（保持编号与键盘顺序） */
  function applyFilter(areaId) {
    const groups = root.querySelectorAll('.seat-group');
    groups.forEach((group) => {
      const grid = group.querySelector('.seat-map');
      const id = grid?.dataset.area;
      group.hidden = !(areaId === 'all' || id === areaId);
    });
    // 筛选后焦点可能落在被隐藏的座位上，重新分配 tabindex
    activeSeatNo = null;
    syncTabIndex();
  }

  /** 定位到某个座位（用于「我选的座位」回跳） */
  function focusSeat(seatNo) {
    const btn = buttons.get(seatNo);
    if (!btn) return;
    const group = btn.closest('.seat-group');
    if (group?.hidden) applyFilter('all');
    activeSeatNo = seatNo;
    syncTabIndex();
    btn.focus();
  }

  build();

  return {
    applyStates,
    applyFilter,
    focusSeat,
    refreshTabIndex: () => {
      measureCols();
      syncTabIndex();
    },
    getButtons: () => buttons
  };
}

export { SEAT_STATE };