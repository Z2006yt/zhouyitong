// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// AI 聊天路由（需 token）
const router = require('express').Router();
const ctrl = require('../controllers/aiController');
const auth = require('../middleware/auth');

router.post('/chat', auth, ctrl.chat);

module.exports = router;
