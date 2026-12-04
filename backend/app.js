// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// 应用入口：Express + MySQL，RESTful + MVC 分层，端口 8118
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { ensureDatabase } = require('./config/db');

const app = express();

// 跨域全开
app.use(cors());

// JSON 请求体解析
app.use(express.json());

// 守卫中间件：屏蔽后端源码目录与 .env 等敏感文件
app.use((req, res, next) => {
  const p = (req.path || '').toLowerCase();
  if (p.startsWith('/backend') || p.includes('.env')) {
    return res.status(404).json({ code: 404, msg: '禁止访问', data: null });
  }
  next();
});

// 静态托管项目根目录（页面都在根目录）
app.use(express.static(path.join(__dirname, '..')));

// API 路由
app.use('/api', require('./routes/health'));
app.use('/api/user', require('./routes/user'));
app.use('/api/messages', require('./routes/message'));
app.use('/api/friends', require('./routes/friend'));
app.use('/api/dynamics', require('./routes/dynamic'));
app.use('/api/search', require('./routes/search'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/ai', require('./routes/ai'));

// /api 未匹配路由返回 404 JSON
app.use('/api', (req, res) => {
  res.json({ code: 404, msg: '接口不存在', data: null });
});

// 其余未匹配路径返回 404 JSON
app.use((req, res) => {
  res.json({ code: 404, msg: '页面不存在', data: null });
});

// 全局错误处理
app.use((err, req, res, next) => {
  console.error('[error]', err.message);
  res.json({ code: 500, msg: '服务器内部错误', data: null });
});

// 启动：先幂等建库建表种子，再监听端口
const PORT = process.env.PORT || 8118;
ensureDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log('========================================');
      console.log('QQ移动端仿做后端启动成功');
      console.log(`地址: http://localhost:${PORT}`);
      console.log(`健康检查: http://localhost:${PORT}/api/health`);
      console.log('========================================');
    });
  })
  .catch((err) => {
    console.error('[启动失败] 数据库初始化出错:', err.message);
    process.exit(1);
  });

module.exports = app;
