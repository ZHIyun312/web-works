/**
 * data/seats.js —— 座位静态数据
 *
 * 为什么用数组而不是在 HTML 里写 64 个按钮：
 * 64 个按钮意味着 64 段重复 HTML、64 个事件绑定、改一个编号要改 64 处；
 * 用数组 + 一次渲染，编号规则写在数据里，筛选和键盘导航都只是在操作数据。
 */

/** 三个区域 */
export const AREAS = [
  { id: 'A', name: '静音区', desc: '全区禁言，适合长时间专注' },
  { id: 'B', name: '靠窗区', desc: '自然光，窗外是操场' },
  { id: 'C', name: '讨论区', desc: '可以小声讨论，配白板' }
];

/** 每个区域的行列（A/B/C 各 24 座，共 72 —— 取前 64，剩下 8 个位置留空不生成） */
const LAYOUT = {
  A: { rows: 4, cols: 6 },
  B: { rows: 4, cols: 6 },
  C: { rows: 4, cols: 4 }
};

/** 座位特征（会显示在摘要里） */
const FEATURES = {
  A: [['插座'], ['插座', '台灯'], ['台灯'], []],
  B: [['插座', '自然光'], ['自然光'], ['插座'], ['自然光', '台灯']],
  C: [['白板'], ['插座', '白板'], ['投影'], []]
};

/** 维修座位：至少 5 个（任务书 4.2 A），分散在三个区，别扎堆 */
const REPAIR = new Set(['A-04', 'B-11', 'B-18', 'C-03', 'C-14', 'A-20']);

/**
 * 生成座位数组。
 * 编号规则：区域字母 + 两位序号，如 A-01、B-17。
 * 序号在区域内连续，跨区域不连续——这样用户报座位号时不会有歧义。
 */
function buildSeats() {
  const seats = [];
  for (const area of AREAS) {
    const { rows, cols } = LAYOUT[area.id];
    const total = rows * cols;
    for (let i = 1; i <= total; i += 1) {
      const no = `${area.id}-${String(i).padStart(2, '0')}`;
      const featureList = FEATURES[area.id];
      seats.push({
        id: no,
        no,
        area: area.id,
        areaName: area.name,
        row: Math.ceil(i / cols),
        col: ((i - 1) % cols) + 1,
        features: featureList[(i - 1) % featureList.length],
        maintenance: REPAIR.has(no)
      });
    }
  }
  return seats;
}

export const SEATS = buildSeats();

/** 按 id 取座位 */
export function seatById(id) {
  return SEATS.find((s) => s.id === id) || null;
}

/** 区域名 */
export function areaName(id) {
  return AREAS.find((a) => a.id === id)?.name || id;
}

/** 各区域座位数（给页面显示用） */
export function areaStats() {
  return AREAS.map((a) => ({
    ...a,
    total: SEATS.filter((s) => s.area === a.id).length,
    repair: SEATS.filter((s) => s.area === a.id && s.maintenance).length
  }));
}