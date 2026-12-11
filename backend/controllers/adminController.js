// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-11 | 大模型：GLM-5.3-Flash
// 后台管理：统计总览 + AI 用量统计 + users/friends/dynamics 通用 CRUD
const { pool } = require('../config/db');
const { ok, fail, parsePage, md5, toMMDD } = require('../utils/helper');

// 各资源的表名、可写字段、必填校验、关键词搜索字段
const RESOURCES = {
  users: {
    table: 'zyt_users',
    searchFields: ['username', 'nickname'],
    order: 'id DESC',
    addRequired: ['username', 'nickname', 'password'],
    writable: {
      username: (v) => String(v).trim(),
      nickname: (v) => String(v).trim(),
      password: (v) => md5(v), // 密码 md5 后入库
      avatar_color: (v) => Number(v) | 0,
      status: (v) => String(v).trim(),
      sign: (v) => String(v),
      role: (v) => String(v).trim()
    }
  },
  friends: {
    table: 'zyt_friends',
    searchFields: ['name', 'remark', 'group_name'],
    order: 'id ASC',
    addRequired: ['name'],
    writable: {
      user_id: (v) => Number(v) | 0,
      name: (v) => String(v).trim(),
      avatar_color: (v) => Number(v) | 0,
      group_name: (v) => String(v).trim(),
      remark: (v) => String(v),
      online: (v) => (Number(v) ? 1 : 0)
    }
  },
  dynamics: {
    table: 'zyt_dynamics',
    searchFields: ['content', 'author'],
    order: 'create_time DESC, id DESC',
    addRequired: ['author', 'content'],
    writable: {
      author: (v) => String(v).trim(),
      avatar_color: (v) => Number(v) | 0,
      content: (v) => String(v).trim(),
      likes: (v) => Number(v) | 0,
      comments: (v) => Number(v) | 0
    }
  }
};

function getResource(name) {
  return RESOURCES[name] || null;
}

// GET /api/admin/stat/overview（需 token）
exports.overview = async (req, res) => {
  try {
    const countOf = async (table) => {
      const [rows] = await pool.query(`SELECT COUNT(*) AS c FROM ${table}`);
      return rows[0].c;
    };
    const [user_count, friend_count, dynamic_count, message_count] = await Promise.all([
      countOf('zyt_users'),
      countOf('zyt_friends'),
      countOf('zyt_dynamics'),
      countOf('zyt_messages')
    ]);
    const [groups] = await pool.query(
      'SELECT group_name AS name, COUNT(*) AS count FROM zyt_friends GROUP BY group_name ORDER BY MIN(id) ASC'
    );

    // 近 7 天（含今天）逐日新增统计，缺数据的日期补 0
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(toMMDD(d));
    }
    const fill7 = async (table) => {
      const [rows] = await pool.query(
        `SELECT DATE(create_time) AS d, COUNT(*) AS c FROM ${table}
         WHERE create_time >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
         GROUP BY DATE(create_time)`
      );
      const map = {};
      rows.forEach((r) => {
        const dt = new Date(r.d);
        map[toMMDD(dt)] = r.c;
      });
      return days.map((date) => ({ date, count: map[date] || 0 }));
    };
    const [new_users_7d, new_dynamics_7d] = await Promise.all([fill7('zyt_users'), fill7('zyt_dynamics')]);

    ok(res, { user_count, friend_count, dynamic_count, message_count, group_stats: groups, new_users_7d, new_dynamics_7d });
  } catch (e) {
    fail(res, '获取统计数据失败');
  }
};

// GET /api/admin/stat/ai（需 token）：AI 会话数/消息数/Token 用量/费用估算 + 近 7 天逐日用量（零补齐）
exports.aiStat = async (req, res) => {
  try {
    const [s] = await pool.query('SELECT COUNT(*) AS c FROM zyt_ai_sessions');
    const [m] = await pool.query(
      'SELECT COUNT(*) AS c, COALESCE(SUM(tokens_in), 0) AS tin, COALESCE(SUM(tokens_out), 0) AS tout FROM zyt_ai_messages'
    );
    // 费用估算：输入/1e6*LLM_PRICE_IN + 输出/1e6*LLM_PRICE_OUT（元/百万 token，读 .env，缺省 2/8）
    const priceIn = Number(process.env.LLM_PRICE_IN) || 2;
    const priceOut = Number(process.env.LLM_PRICE_OUT) || 8;
    const cost = (Number(m[0].tin) / 1e6) * priceIn + (Number(m[0].tout) / 1e6) * priceOut;

    // 近 7 天（含今天）逐日 AI 消息数与 token 总量，缺数据日期补 0
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(toMMDD(d));
    }
    const [daily] = await pool.query(
      `SELECT DATE(create_time) AS d, COUNT(*) AS messages, COALESCE(SUM(tokens_in + tokens_out), 0) AS tokens
       FROM zyt_ai_messages
       WHERE create_time >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
       GROUP BY DATE(create_time)`
    );
    const map = {};
    daily.forEach((r) => {
      map[toMMDD(new Date(r.d))] = { messages: r.messages, tokens: Number(r.tokens) };
    });

    ok(res, {
      session_count: s[0].c,
      ai_message_count: m[0].c,
      tokens_in_total: Number(m[0].tin),
      tokens_out_total: Number(m[0].tout),
      cost_estimate: Number(cost.toFixed(2)),
      model: (process.env.LLM_MODEL || process.env.AI_MODEL || 'qwen-turbo').trim(),
      daily_usage: days.map((date) => ({
        date,
        messages: (map[date] && map[date].messages) || 0,
        tokens: (map[date] && map[date].tokens) || 0
      }))
    });
  } catch (e) {
    fail(res, '获取AI统计失败');
  }
};

// GET /api/admin/:x/list?kw=&page=1&size=8（需 token）x = users|friends|dynamics
exports.list = async (req, res) => {
  const r = getResource(req.params.x);
  if (!r) return fail(res, '资源不存在', 404);
  const { page, size, offset } = parsePage(req.query, 8);
  const kw = req.query.kw === undefined ? '' : String(req.query.kw).trim();
  try {
    const where = kw ? `WHERE ${r.searchFields.map((f) => `\`${f}\` LIKE ?`).join(' OR ')}` : '';
    const params = kw ? r.searchFields.map(() => `%${kw}%`) : [];
    const [cnt] = await pool.query(`SELECT COUNT(*) AS c FROM ${r.table} ${where}`, params);
    const [rows] = await pool.query(
      `SELECT * FROM ${r.table} ${where} ORDER BY ${r.order} LIMIT ? OFFSET ?`,
      [...params, size, offset]
    );
    ok(res, { total: cnt[0].c, list: rows });
  } catch (e) {
    fail(res, '获取列表失败');
  }
};

// POST /api/admin/:x/add（需 token）users 的 password 自动 md5 后入库
exports.add = async (req, res) => {
  const r = getResource(req.params.x);
  if (!r) return fail(res, '资源不存在', 404);
  const body = req.body || {};
  for (const field of r.addRequired) {
    if (body[field] === undefined || body[field] === null || String(body[field]) === '') {
      return fail(res, `参数不完整，缺少 ${field}`);
    }
  }
  try {
    if (r.table === 'zyt_users') {
      const [dup] = await pool.query('SELECT id FROM zyt_users WHERE username = ?', [String(body.username).trim()]);
      if (dup.length > 0) return fail(res, '用户名已存在');
    }
    const cols = [];
    const holders = [];
    const params = [];
    for (const [field, norm] of Object.entries(r.writable)) {
      if (body[field] !== undefined && body[field] !== null) {
        cols.push(field);
        holders.push('?');
        params.push(norm(body[field]));
      }
    }
    cols.push('create_time');
    holders.push('NOW()');
    const [ret] = await pool.query(
      `INSERT INTO ${r.table} (${cols.join(', ')}) VALUES (${holders.join(', ')})`,
      params
    );
    const [rows] = await pool.query(`SELECT * FROM ${r.table} WHERE id = ?`, [ret.insertId]);
    ok(res, rows[0]);
  } catch (e) {
    fail(res, '新增失败');
  }
};

// PUT /api/admin/:x/update（需 token）body 含 id，动态更新提交的字段
exports.update = async (req, res) => {
  const r = getResource(req.params.x);
  if (!r) return fail(res, '资源不存在', 404);
  const body = req.body || {};
  const id = parseInt(body.id, 10);
  if (!Number.isInteger(id) || id < 1) return fail(res, '参数不完整，缺少 id');
  try {
    const sets = [];
    const params = [];
    for (const [field, norm] of Object.entries(r.writable)) {
      if (body[field] !== undefined && body[field] !== null) {
        sets.push(`\`${field}\` = ?`);
        params.push(norm(body[field]));
      }
    }
    if (sets.length === 0) return fail(res, '无可更新字段');
    if (r.table === 'zyt_users' && body.username !== undefined) {
      const [dup] = await pool.query('SELECT id FROM zyt_users WHERE username = ? AND id <> ?', [
        String(body.username).trim(),
        id
      ]);
      if (dup.length > 0) return fail(res, '用户名已存在');
    }
    params.push(id);
    const [ret] = await pool.query(`UPDATE ${r.table} SET ${sets.join(', ')} WHERE id = ?`, params);
    if (ret.affectedRows === 0) return fail(res, '记录不存在');
    const [rows] = await pool.query(`SELECT * FROM ${r.table} WHERE id = ?`, [id]);
    ok(res, rows[0]);
  } catch (e) {
    fail(res, '更新失败');
  }
};

// DELETE /api/admin/:x/delete?id=1（需 token）
exports.remove = async (req, res) => {
  const r = getResource(req.params.x);
  if (!r) return fail(res, '资源不存在', 404);
  const id = parseInt(req.query.id !== undefined ? req.query.id : (req.body && req.body.id), 10);
  if (!Number.isInteger(id) || id < 1) return fail(res, '参数不完整，缺少 id');
  try {
    const [ret] = await pool.query(`DELETE FROM ${r.table} WHERE id = ?`, [id]);
    if (ret.affectedRows === 0) return fail(res, '记录不存在');
    ok(res, { id });
  } catch (e) {
    fail(res, '删除失败');
  }
};
