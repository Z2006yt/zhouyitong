// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// 好友路由：list/detail 均免登录
const router = require('express').Router();
const ctrl = require('../controllers/friendController');

router.get('/list', ctrl.list);
router.get('/detail', ctrl.detail);

module.exports = router;
