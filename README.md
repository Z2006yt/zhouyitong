# QQ 移动端仿做 — 高级网页设计 I 三级项目

姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash

## 项目概况

以移动端 QQ 为模仿对象，HTML5 + CSS3 + 原生 JavaScript（ES6+）完成的高保真仿做网站。
后端采用路径 A：Node.js（Express）+ MySQL 真实数据库，前后端分离，端口 8118（学号后三位 118）。

- 前台页面 9 个：消息（message）、联系人（contact）、动态（dynamic）、加号菜单（addPop）、
  个人资料（profile）、设置（settings）、加好友/群（addfriend）、动态页管理（manage）、个人主页（myprofile）
- 补充页面 8 个：登录（login，canvas 图形验证码）、注册（register）、AI 助手（ai，LLM 调用）、
  后台仪表盘（admin，ECharts 真实数据）、用户/好友/动态管理（admin_users / admin_friends / admin_dynamics）
- 高阶功能：密码 md5 加密存储、图形验证码、token 登录态保持与统一 401 拦截、LLM 代理调用

## 本地运行步骤

1. 安装 Node.js 24+；确保本机 MySQL 已启动
2. 编辑 `backend/.env` 填入 DB_PASSWORD（默认已按本机配置填写）
3. 建库建表：执行 `backend/24002120118-周怡彤-database.md` 中的 SQL，或导入 `24002120118-周怡彤.sql`
4. 双击根目录 `start.bat`，或在 backend 目录执行 `npm i` 后 `node app.js`
5. 浏览器访问 `http://localhost:8118/message.html`（F12 切换手机视口）
6. 测试账号：13612345678 / 123456（管理员，登录后可访问 admin.html 后台）

## 目录结构

```
├── agents.md                    # AI 编程规则
├── README.md
├── start.bat                    # 一键启动
├── 24002120118-周怡彤-prompt.md  # AI 提示词记录
├── *.html                       # 前台页面（根目录）+ css/ js/ images/ font/ iconfont
├── 24002120118-周怡彤.sql        # 数据库导出
└── backend/                     # Express + MySQL（含接口/数据库记录文档）
```
