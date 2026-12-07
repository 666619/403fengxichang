/**
 * 番茄音乐 · 重置数据库脚本
 * 文件：backend/reset-db.js      作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：删除现有 SQLite 数据库文件并重新建表、写入种子数据，用于恢复到初始演示状态。
 * 用法：node backend/reset-db.js
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DATA_DIR = path.join(__dirname, 'data');
const FILES = ['tomato.db', 'tomato.db-wal', 'tomato.db-shm'];

let removed = 0;
FILES.forEach((name) => {
  const target = path.join(DATA_DIR, name);
  if (fs.existsSync(target)) {
    fs.rmSync(target, { force: true });
    removed++;
  }
});
console.log('[fcx-reset] 已清理旧数据库文件 %d 个', removed);

// 重新加载 db.js 会自动建表并写入种子数据
require('./db');
console.log('[fcx-reset] 数据库已重建：%s', path.join(DATA_DIR, 'tomato.db'));
