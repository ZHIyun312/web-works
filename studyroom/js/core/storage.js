/**
 * core/storage.js —— 唯一读写 localStorage 的地方
 *
 * 为什么只允许这一个模块碰 localStorage：
 *  - 存储键、版本号、JSON 解析、坏数据备份都在这一处，改一次全局生效；
 *  - 页面里直接 localStorage.setItem 会绕过版本校验，迟早写出半截数据。
 *
 * 版本化：
 *  - 键名带版本语义（jingyuan.state），数据体里带 version 字段
 *  - 读到 version 1 → 走 migrate
 *  - 读到 version 2 → 走 sanitize
 *  - 读到坏 JSON → 先把原文备份到另一个键，再降级启动（不白屏）
 */

import { migrateV1, sanitizeV2 } from './migrate.js';

export const STATE_KEY = 'jingyuan.state';
export const THEME_KEY = 'jingyuan.theme';
export const BACKUP_PREFIX = 'jingyuan.backup.';
export const CURRENT_VERSION = 2;

/** 空状态 */
export function emptyState() {
  return { version: CURRENT_VERSION, profile: { name: '', studentId: '' }, bookings: [] };
}

/**
 * 读取结果里带 status，方便页面决定要不要提示用户：
 *  - 'fresh'    没有数据（首次使用）
 *  - 'ok'       正常读到 v2
 *  - 'migrated' 从 v1 迁移过来
 *  - 'recovered' 数据损坏，已备份并降级
 */
export function loadState() {
  let rawText = null;
  try {
    rawText = localStorage.getItem(STATE_KEY);
  } catch (err) {
    // 隐私模式 / 禁用存储：不抛错，按全新用户处理
    return { status: 'fresh', state: emptyState(), note: '当前浏览器无法使用本地存储' };
  }

  if (!rawText) {
    return { status: 'fresh', state: emptyState() };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    const backupKey = backupRaw(rawText);
    return {
      status: 'recovered',
      state: emptyState(),
      note: `本地数据已损坏，原文已备份到 ${backupKey}`,
      backupKey
    };
  }

  if (Number(parsed?.version) === 1) {
    const res = migrateV1(parsed);
    if (res.ok) {
      saveState(res.state);
      return {
        status: 'migrated',
        state: res.state,
        note: res.dropped?.length
          ? `已从旧版迁移 ${res.state.bookings.length} 条记录，跳过 ${res.dropped.length} 条无法识别的记录`
          : `已从旧版迁移 ${res.state.bookings.length} 条记录`
      };
    }
    const backupKey = backupRaw(rawText);
    return {
      status: 'recovered',
      state: emptyState(),
      note: `旧版数据无法识别，原文已备份到 ${backupKey}`,
      backupKey
    };
  }

  const sanitized = sanitizeV2(parsed);
  if (!sanitized) {
    const backupKey = backupRaw(rawText);
    return {
      status: 'recovered',
      state: emptyState(),
      note: `数据结构不认识，原文已备份到 ${backupKey}`,
      backupKey
    };
  }

  if (sanitized.droppedCount > 0) {
    return {
      status: 'ok',
      state: sanitized.state,
      note: `已跳过 ${sanitized.droppedCount} 条损坏记录`
    };
  }

  return { status: 'ok', state: sanitized.state };
}

/** 保存（整份覆盖，宁可慢也不要半截写入） */
export function saveState(state) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify({ ...state, version: CURRENT_VERSION }));
    return true;
  } catch (err) {
    // 容量满 / 隐私模式：交给调用方提示，不抛
    return false;
  }
}

/** 备份坏数据：键里带时间戳，方便事后人工捞回来 */
export function backupRaw(rawText) {
  const key = `${BACKUP_PREFIX}${Date.now()}`;
  try {
    localStorage.setItem(key, rawText);
  } catch (err) {
    return '（备份失败：存储不可用）';
  }
  return key;
}

/** 列出所有备份键（调试入口用） */
export function listBackups() {
  const out = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(BACKUP_PREFIX)) out.push(k);
    }
  } catch (err) {
    /* 存储不可用时返回空数组 */
  }
  return out.sort();
}

/** 清空（调试入口 __JY__.reset() 用） */
export function resetState() {
  try {
    localStorage.removeItem(STATE_KEY);
    return true;
  } catch (err) {
    return false;
  }
}

/**
 * 跨标签页同步（任务书 4.3 P1）。
 *
 * storage 事件只在**其他**标签页改动时触发，本页不会收到自己写的通知——
 * 这正是我们想要的：本页的数据在内存里已经是新的了，不需要再刷一次。
 */
export function subscribe(callback) {
  const handler = (event) => {
    if (event.key === STATE_KEY) {
      callback(event.newValue);
    }
  };
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
}