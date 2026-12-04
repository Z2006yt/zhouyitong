// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
// 全局搜索路由（免登录）
const router = require('express').Router();
const ctrl = require('../controllers/searchController');

router.get('/', ctrl.search);

module.exports = router;
