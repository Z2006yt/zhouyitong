// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// 通用工具：md5、自实现 token、统一响应、分页参数解析
const crypto = require('crypto');

const TOKEN_SECRET = process.env.TOKEN_SECRET || 'zyt_qq_token_secret_24002120118';
const TOKEN_TTL = 7 * 24 * 60 * 60 * 1000; // 7 天

// 密码 md5，32 位小写
function md5(text) {
  return crypto.createHash('md5').update(String(text)).digest('hex');
}

// 生成 token：userId.expireTs.hmacSHA256(userId.expireTs, SECRET) 的 hex
function generateToken(userId) {
  const expireTs = Date.now() + TOKEN_TTL;
  const payload = `${userId}.${expireTs}`;
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

// 校验 token，通过返回 userId，否则返回 null
function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [userId, expireTs, sig] = parts;
  if (!/^\d+$/.test(userId) || !/^\d+$/.test(expireTs) || !/^[0-9a-f]{64}$/.test(sig)) return null;
  const expect = crypto.createHmac('sha256', TOKEN_SECRET).update(`${userId}.${expireTs}`).digest('hex');
  const a = Buffer.from(sig, 'hex');
  const b = Buffer.from(expect, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  if (Number(expireTs) <= Date.now()) return null;
  const id = parseInt(userId, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// 统一成功响应 { code:0, msg, data }
function ok(res, data = null, msg = 'success') {
  res.json({ code: 0, msg, data });
}

// 统一失败响应 { code, msg, data:null }
function fail(res, msg = '操作失败', code = 1) {
  res.json({ code, msg, data: null });
}

// 分页参数解析：page 从 1 开始，size 限制 1-100
function parsePage(query, defaultSize = 20) {
  let page = parseInt(query.page, 10);
  let size = parseInt(query.size, 10);
  if (!Number.isInteger(page) || page < 1) page = 1;
  if (!Number.isInteger(size) || size < 1) size = defaultSize;
  if (size > 100) size = 100;
  return { page, size, offset: (page - 1) * size };
}

// Date -> 'MM-DD'
function toMMDD(date) {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${m}-${d}`;
}

module.exports = { md5, generateToken, verifyToken, ok, fail, parsePage, toMMDD };
