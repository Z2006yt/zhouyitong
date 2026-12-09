# agents.md — 项目规则（QQ 移动端仿做 · 高级网页设计 I 三级项目）

> 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
> 本文件是 AI 编程约定：每次让 AI 参与开发前，AI 必须先读本文件再动手。

## 一、项目概况与结构

- 选题：QQ 移动端仿做（模仿 + 自有扩展），一人一题，与前期四级项目内容一致
- 前端页面在项目根目录（HTML5 + CSS3 内联样式 + 原生 JavaScript ES6+），资源子目录：`css/`、`js/`、`images/`、`font/`
- 后端 `backend/`：Node.js + Express，RESTful + MVC 分层（routes/controllers/middleware/config），端口 **8118**（学号后三位 118），`express.static` 托管根目录并屏蔽 `/backend` 与 `.env`
- 数据库：MySQL `zyt_qq`（utf8mb4），凭据在 `backend/.env`，禁止提交
- 前台页面 9 个（message/contact/dynamic/addPop/profile/settings/addfriend/manage/myprofile）+ 登录注册一体页 auth.html（一键登录/账密登录/手机号验证/注册四视图）+ AI 助手 ai.html + 后台 4 页（admin 及三个实体管理页），合计 15 个，满足"不少于 8 个前台页面"

## 二、命名与注释（评分项，严格执行）

- CSS 类名以 `zyt-` 开头；JS 变量/函数 `zyt` 驼峰；数据库表名 `zyt_` 开头；HTML id 同 `zyt` 开头
- 每个文件头部注释：`姓名：周怡彤 | 学号：24002120118 | 时间：<日期> | 大模型：GLM-5.3-Flash`
- 现有 9 个手写基础页面为前期成果，除缺陷修复外不做结构性改动

## 三、记录文件（一律追加，禁止覆盖）

- `24002120118-周怡彤-prompt.md`：每次 AI 开发指令后追加（时间|提示词全文|大模型|产出）
- `backend/24002120118-周怡彤-interface.md`：每次新增/修改接口后追加
- `backend/24002120118-周怡彤-database.md`：每次建表/插数据后按顺序追加 SQL，仅凭此文件可重建数据库

## 四、统一响应格式

`{ "code": 0, "msg": "ok", "data": { } }`；鉴权失败 `{ "code": 401, "msg": "未登录", "data": null }`

## 五、前端约定

- 所有新页面数据由接口 JSON 驱动渲染，禁止把业务数据写死；服务器返回与错误输出到控制台
- token 存 localStorage（key：`zyt_token`），请求带 `Authorization: Bearer`；401 统一清 token 跳 auth.html
- 后台 admin*.html 加载先校验 token，未登录拦截
- 密码 md5 加密存储（高阶功能）；登录注册为 auth.html 一体四视图（一键登录/账密/手机号验证/注册）
- 图片/图标/字体全部本地，禁止 CDN，禁止带文字截图充当页面图片；LLM 调用经后端代理，密钥只存 .env

## 六、功能底线

- JS 效果 ≥6（弹出菜单、tab 切换、添加/移除、表单校验、本地存储、canvas 动画、搜索分页等）；动画 ≥3（canvas、transition、animation 覆盖 2 种以上）
- 后台 ≥3 实体增删改查 + 搜索 + 分页 + 仪表盘（ECharts 由接口真实数据驱动）
- LLM 调用 ≥1 项（ai.html → /api/ai/chat 代理，无密钥时降级本地模拟回复）
- Git 管理：Gitee 公开仓库 https://gitee.com/neusoft_wangyao_jsj/zhouyitong.git，规范提交信息
