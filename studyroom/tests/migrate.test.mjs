/**
 * tests/migrate.test.mjs —— v1 → v2 迁移
 * 这些用例对着 data/legacy-v1.json 里的真实脏数据写（T17）
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { migrateV1, normalizeSeatNo, normalizeTime, normalizeDate, sanitizeV2 } from '../js/core/migrate.js';
import { STATUS } from '../js/core/booking.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function loadLegacy() {
  const raw = await readFile(join(__dirname, '..', 'data', 'legacy-v1.json'), 'utf8');
  return JSON.parse(raw);
}

/* ---------------- 归一化 ---------------- */

test('座位号归一化：A3 / a 3 / A-03 都变成 A-03', () => {
  assert.equal(normalizeSeatNo('A3'), 'A-03');
  assert.equal(normalizeSeatNo('a 3'), 'A-03');
  assert.equal(normalizeSeatNo('A-03'), 'A-03');
  assert.equal(normalizeSeatNo('B-17'), 'B-17');
});

test('座位号归一化：不存在的位置返回 null', () => {
  assert.equal(normalizeSeatNo('Z9'), null);
  assert.equal(normalizeSeatNo('A-99'), null);
  assert.equal(normalizeSeatNo(''), null);
  assert.equal(normalizeSeatNo(null), null);
});

test('时间归一化：9:30 / 1830 / 14:00', () => {
  assert.equal(normalizeTime('9:30'), '09:30');
  assert.equal(normalizeTime('1830'), '18:30');
  assert.equal(normalizeTime('14:00'), '14:00');
  assert.equal(normalizeTime('25:00'), null);
});

test('日期归一化：2026/11/17、20261118', () => {
  assert.equal(normalizeDate('2026/11/17'), '2026-11-17');
  assert.equal(normalizeDate('20261118'), '2026-11-18');
  assert.equal(normalizeDate('2026-13-40'), null);
});

/* ---------------- 迁移 ---------------- */

test('非 v1 数据不迁移', () => {
  assert.equal(migrateV1(null).ok, false);
  assert.equal(migrateV1({ version: 9 }).ok, false);
  assert.equal(migrateV1({ version: 2 }).ok, false);
});

test('整份 legacy 样例：好记录救回来，坏记录被跳过', async () => {
  const legacy = await loadLegacy();
  const res = migrateV1(legacy);

  assert.equal(res.ok, true);
  assert.equal(res.state.version, 2);

  // 个人资料保留
  assert.equal(res.state.profile.name, '赵同学');
  assert.equal(res.state.profile.studentId, '2024030101');

  // 10 条里：Z9、A-99、2026-13-40、16:00→15:00 这 4 条应该被跳过
  assert.equal(res.dropped.length, 4, `实际跳过 ${res.dropped.length} 条`);
  assert.equal(res.state.bookings.length, 6);

  const reasons = res.dropped.map((d) => d.reason).sort();
  assert.deepEqual(reasons, ['BAD_RANGE', 'BAD_SEAT', 'BAD_SEAT', 'BAD_TIME']);
});

test('迁移后的座位号都是规范格式', async () => {
  const legacy = await loadLegacy();
  const res = migrateV1(legacy);
  for (const b of res.state.bookings) {
    assert.match(b.seatNo, /^[ABC]-\d{2}$/, `${b.seatNo} 格式不对`);
  }
});

test('迁移后的状态词被翻译成 v2 的四态', async () => {
  const legacy = await loadLegacy();
  const res = migrateV1(legacy);
  const allowed = Object.values(STATUS);
  for (const b of res.state.bookings) {
    assert.ok(allowed.includes(b.status), `${b.status} 不是合法状态`);
  }
  // 对齐样例：booked→pending、done→done、using→ongoing、cancelled→cancelled
  const bySeat = Object.fromEntries(res.state.bookings.map((b) => [b.seatNo, b.status]));
  assert.equal(bySeat['A-03'], STATUS.PENDING);
  assert.equal(bySeat['B-06'], STATUS.DONE);
  assert.equal(bySeat['A-12'], STATUS.ONGOING);
  assert.equal(bySeat['C-04'], STATUS.CANCELLED);
});

test('迁移后每条都有预约码', async () => {
  const legacy = await loadLegacy();
  const res = migrateV1(legacy);
  for (const b of res.state.bookings) {
    assert.ok(b.code && b.code.length >= 6);
  }
});

/* ---------------- v2 结构校验 ---------------- */

test('sanitizeV2 丢掉坏记录，保留好记录', () => {
  const state = {
    version: 2,
    profile: { name: 'A', studentId: '1' },
    bookings: [
      { seatNo: 'A-01', date: '2026-11-17', start: '09:00', end: '10:00' },
      { seatNo: 'Z-99', date: '2026-11-17', start: '09:00', end: '10:00' },
      { seatNo: 'A-02', date: '2026-13-40', start: '09:00', end: '10:00' },
      { seatNo: 'A-03', date: '2026-11-17', start: '11:00', end: '10:00' }
    ]
  };
  const res = sanitizeV2(state);
  assert.equal(res.state.bookings.length, 1);
  assert.equal(res.droppedCount, 3);
});

test('sanitizeV2 拒绝版本不对的数据', () => {
  assert.equal(sanitizeV2({ version: 1 }), null);
  assert.equal(sanitizeV2(null), null);
});