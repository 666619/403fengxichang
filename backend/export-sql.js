/**
 * 番茄音乐 · 数据库导出脚本
 * 文件：backend/export-sql.js    作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：把当前 SQLite 数据库导出为「可重建数据库」的 .sql 文件（建表 + 测试数据），
 *       同时把每张表导出为 data/*.json，便于查看数据结构。
 * 用法：node backend/export-sql.js
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { db } = require('./db');

const ROOT = path.join(__dirname, '..');
const SQL_FILE = path.join(ROOT, '24001010403-冯玺成.sql');
const DATA_DIR = path.join(ROOT, 'data');

const ORDER = [
  'fcx_user',
  'fcx_song',
  'fcx_playlist',
  'fcx_playlist_song',
  'fcx_favorite',
  'fcx_history',
  'fcx_comment',
  'fcx_session'
];

/** SQLite 值转 SQL 字面量 */
function literal(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
}

function dumpSql() {
  const tables = db.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name LIKE 'fcx_%'").all();
  const byName = new Map(tables.map((t) => [t.name, t.sql]));

  const lines = [];
  lines.push('-- =============================================================');
  lines.push('-- 番茄音乐 · 数据库导出（SQLite）');
  lines.push('-- 作者：冯玺成    学号：24001010403    时间：2026-12-07　大模型：DeepSeek-V3');
  lines.push('-- 课程：《高级网页设计I》三级项目      后端路径：A（真实数据库）');
  lines.push('-- 用法：sqlite3 tomato.db < 24001010403-冯玺成.sql');
  lines.push('-- 说明：按执行顺序先建表后插入测试数据，可据此完整重建数据库。');
  lines.push('-- =============================================================');
  lines.push('');
  lines.push('PRAGMA foreign_keys = ON;');
  lines.push('BEGIN TRANSACTION;');
  lines.push('');

  ORDER.forEach((name) => {
    if (!byName.has(name)) return;
    lines.push(`-- ---------------------------------------------------------- ${name}`);
    lines.push('DROP TABLE IF EXISTS ' + name + ';');
    lines.push(byName.get(name).trim() + ';');
    lines.push('');

    const rows = db.prepare(`SELECT * FROM ${name}`).all();
    if (!rows.length) {
      lines.push(`-- （${name} 暂无数据）`);
      lines.push('');
      return;
    }
    const columns = Object.keys(rows[0]);
    rows.forEach((row) => {
      lines.push(`INSERT INTO ${name} (${columns.join(', ')}) VALUES (${columns.map((c) => literal(row[c])).join(', ')});`);
    });
    lines.push('');
  });

  lines.push('COMMIT;');
  lines.push('');
  return lines.join('\n');
}

function dumpJson() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  ORDER.forEach((name) => {
    if (name === 'fcx_session') return; // 会话数据不导出
    const rows = db.prepare(`SELECT * FROM ${name}`).all();
    // 用户表不导出密码哈希，改用说明字段
    const safe = rows.map((row) => {
      if (name !== 'fcx_user') return row;
      const copy = Object.assign({}, row);
      delete copy.password_hash;
      delete copy.salt;
      copy.passwordHint = '统一初始密码 123456，数据库以 scrypt 加盐哈希存储';
      return copy;
    });
    fs.writeFileSync(
      path.join(DATA_DIR, name.replace('fcx_', '') + '.json'),
      JSON.stringify(safe, null, 2),
      'utf8'
    );
  });
}

function main() {
  const sql = dumpSql();
  fs.writeFileSync(SQL_FILE, sql, 'utf8');
  dumpJson();

  ORDER.forEach((name) => {
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name)) return;
    const n = db.prepare(`SELECT COUNT(*) AS n FROM ${name}`).get().n;
    console.log('  %s  %d 行', name.padEnd(20, ' '), n);
  });
  console.log('\n导出完成：');
  console.log('  SQL :', SQL_FILE);
  console.log('  JSON:', DATA_DIR);
}

main();
