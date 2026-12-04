// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// 健康检查 + 数据库连通性测试
const mysql = require('mysql2/promise');
const { pool } = require('../config/db');
const { ok, fail } = require('../utils/helper');

// GET /api/health
exports.health = async (req, res) => {
  let db = 'disconnected';
  try {
    await pool.query('SELECT 1');
    db = 'connected';
  } catch (e) {
    db = 'disconnected';
  }
  ok(res, { status: 'ok', db, now: new Date().toISOString() });
};

// POST /api/db-test  body: { user, password }
exports.dbTest = async (req, res) => {
  const { user, password } = req.body || {};
  if (!user || password === undefined || password === null) {
    return fail(res, '参数不完整，需要 user 和 password');
  }
  let conn;
  try {
    conn = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 3306),
      user: String(user),
      password: String(password),
      allowPublicKeyRetrieval: true
    });
    const [rows] = await conn.query('SELECT VERSION() AS version');
    ok(res, { version: rows[0].version });
  } catch (e) {
    fail(res, '数据库连接失败');
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
};
