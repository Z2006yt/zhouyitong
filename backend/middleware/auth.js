// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// 登录鉴权中间件：校验自实现 token（userId.expireTs.hmacSHA256 签名）
const { verifyToken } = require('../utils/helper');

module.exports = function auth(req, res, next) {
  let token = '';
  const header = req.headers['authorization'] || '';
  if (header.startsWith('Bearer ')) {
    token = header.slice(7).trim();
  } else if (header) {
    token = header.trim();
  }
  if (!token && req.headers['x-token']) token = String(req.headers['x-token']).trim();
  if (!token && req.query && req.query.token) token = String(req.query.token).trim();

  const userId = verifyToken(token);
  if (!userId) {
    return res.json({ code: 401, msg: '未登录', data: null });
  }
  req.userId = userId;
  next();
};
