/**
 * data/seed.js —— 演示数据（不自动写入！）
 *
 * 为什么不做「首次自动灌数据」：
 * 自动灌数据会让「清空 localStorage 后首次运行」和「清空后仍看到记录」两种情况
 * 都变得难以解释；验收用例 T20 要求清空后三页都是空状态。
 * 所以这里只导出一个函数，由 __JY__.seedDemo() 手动调用，
 * 用来截图和演示，绝不自动执行。
 */

import { SEATS } from './seats.js';
import { STATUS, makeBookingCode } from '../core/booking.js';
import { toLocalISO, addDays } from '../core/date.js';

function pickSeat(no) {
  return SEATS.find((s) => s.no === no);
}

function make({ seatNo, date, start, end, status, profile, tag }) {
  const seat = pickSeat(seatNo);
  if (!seat) return null;
  return {
    id: `demo_${seatNo}_${date}_${start}`,
    code: makeBookingCode(date, () => 0.42),
    seatId: seat.id,
    seatNo: seat.no,
    area: seat.area,
    features: seat.features,
    date,
    start,
    end,
    name: profile.name,
    studentId: profile.studentId,
    createdAt: new Date().toISOString(),
    status,
    demo: tag || true
  };
}

/**
 * 生成一批演示预约：覆盖「待使用 / 使用中 / 已结束 / 已取消」四种状态，
 * 并且横跨最近 7 天，保证统计页的柱状图不是空的。
 */
export function seedDemo(profile, now = new Date()) {
  const today = toLocalISO(now);
  const p = {
    name: profile?.name || '赵同学',
    studentId: profile?.studentId || '2404489'
  };

  const list = [
    // 已结束：最近几天，撑起柱状图
    make({ seatNo: 'A-02', date: addDays(today, -6), start: '09:00', end: '11:00', status: STATUS.DONE, profile: p }),
    make({ seatNo: 'B-08', date: addDays(today, -5), start: '14:00', end: '17:00', status: STATUS.DONE, profile: p }),
    make({ seatNo: 'A-15', date: addDays(today, -4), start: '08:30', end: '10:30', status: STATUS.DONE, profile: p }),
    make({ seatNo: 'C-02', date: addDays(today, -3), start: '19:00', end: '21:00', status: STATUS.DONE, profile: p }),
    make({ seatNo: 'B-05', date: addDays(today, -2), start: '13:00', end: '17:00', status: STATUS.DONE, profile: p }),
    make({ seatNo: 'A-09', date: addDays(today, -1), start: '10:00', end: '12:00', status: STATUS.DONE, profile: p }),
    // 已取消：不计入统计
    make({ seatNo: 'B-14', date: addDays(today, -1), start: '15:00', end: '17:00', status: STATUS.CANCELLED, profile: p }),
    // 待使用：明天、后天
    make({ seatNo: 'A-06', date: addDays(today, 1), start: '09:00', end: '12:00', status: STATUS.PENDING, profile: p }),
    make({ seatNo: 'B-03', date: addDays(today, 2), start: '14:00', end: '16:00', status: STATUS.PENDING, profile: p })
  ].filter(Boolean);

  return list;
}

export const demoProfile = { name: '赵同学', studentId: '2404489' };