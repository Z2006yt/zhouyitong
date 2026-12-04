// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// 消息路由：list/detail 免登录，send 需 token
const router = require('express').Router();
const ctrl = require('../controllers/messageController');
const auth = require('../middleware/auth');

router.get('/list', ctrl.list);
router.get('/detail', ctrl.detail);
router.post('/send', auth, ctrl.send);

module.exports = router;
