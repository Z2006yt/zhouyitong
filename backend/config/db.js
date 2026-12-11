// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-11 | 大模型：GLM-5.3-Flash
// 数据库配置：连接池 + 幂等建库建表种子（ensureDatabase），含 AI 会话/消息两张新表
const mysql = require('mysql2/promise');

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = Number(process.env.DB_PORT || 3306);
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '1111';
const DB_NAME = process.env.DB_NAME || 'zyt_qq';

// 连接池（MySQL8 必需 allowPublicKeyRetrieval）
const pool = mysql.createPool({
  host: DB_HOST,
  port: DB_PORT,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  allowPublicKeyRetrieval: true,
  dateStrings: true // DATETIME 以 'YYYY-MM-DD HH:mm:ss' 字符串返回，前端友好
});

// 建库专用临时连接（MySQL8 必需 allowPublicKeyRetrieval）
async function createDatabase() {
  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    charset: 'utf8mb4',
    allowPublicKeyRetrieval: true
  });
  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await conn.end();
}

const TABLE_SQL = [
  `CREATE TABLE IF NOT EXISTS zyt_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(20) NOT NULL UNIQUE,
    password CHAR(32) NOT NULL,
    nickname VARCHAR(30) NOT NULL,
    avatar_color TINYINT NOT NULL DEFAULT 0,
    status VARCHAR(10) NOT NULL DEFAULT '在线',
    sign VARCHAR(100) NOT NULL DEFAULT '',
    role VARCHAR(10) NOT NULL DEFAULT 'user',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS zyt_friends (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL DEFAULT 1,
    name VARCHAR(30) NOT NULL,
    avatar_color TINYINT NOT NULL DEFAULT 0,
    group_name VARCHAR(20) NOT NULL DEFAULT '我的好友',
    remark VARCHAR(50) NOT NULL DEFAULT '',
    online TINYINT NOT NULL DEFAULT 0,
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS zyt_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    friend_id INT NOT NULL,
    content VARCHAR(500) NOT NULL,
    is_me TINYINT NOT NULL DEFAULT 0,
    send_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS zyt_dynamics (
    id INT AUTO_INCREMENT PRIMARY KEY,
    author VARCHAR(30) NOT NULL,
    avatar_color TINYINT NOT NULL DEFAULT 0,
    content VARCHAR(500) NOT NULL,
    likes INT NOT NULL DEFAULT 0,
    comments INT NOT NULL DEFAULT 0,
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS zyt_ai_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL DEFAULT 1,
    title VARCHAR(60) NOT NULL DEFAULT '新会话',
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS zyt_ai_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    session_id INT NOT NULL,
    role VARCHAR(12) NOT NULL DEFAULT 'user',
    content TEXT NOT NULL,
    tokens_in INT NOT NULL DEFAULT 0,
    tokens_out INT NOT NULL DEFAULT 0,
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
];

// 种子数据：仅在对应表为空时插入（幂等，重启不重复）
const SEED_SQL = {
  zyt_users: `INSERT INTO zyt_users
    (id, username, password, nickname, avatar_color, status, sign, role, create_time) VALUES
    (1, '13612345678', 'e10adc3949ba59abbe56e057f20f883e', '晚叙',   0, '在线', '编辑个签，展示我的独特态度。', 'admin', '2026-11-06 10:00:00'),
    (2, '13612345679', 'e10adc3949ba59abbe56e057f20f883e', '苏晚晴', 1, '在线', '慢慢来，比较快。', 'user', '2026-11-08 14:20:00'),
    (3, '13612345680', 'e10adc3949ba59abbe56e057f20f883e', '洗白',   2, '在线', '篮球和快乐都要抓紧。', 'user', '2026-11-10 09:15:00'),
    (4, '13612345681', 'e10adc3949ba59abbe56e057f20f883e', '帅哥',   3, '离开', '球场见真章。', 'user', '2026-11-15 18:40:00'),
    (5, '13612345682', 'e10adc3949ba59abbe56e057f20f883e', '繁花二', 4, '忙碌', '排位冲分中，勿扰。', 'user', '2026-11-20 22:05:00'),
    (6, '13612345683', 'e10adc3949ba59abbe56e057f20f883e', '花落.',  5, '在线', '上岸第一步：早起。', 'user', '2026-11-28 08:30:00'),
    (7, '13612345684', 'e10adc3949ba59abbe56e057f20f883e', '汖',     6, '隐身', '镜头后面看世界。', 'user', '2026-12-01 12:00:00'),
    (8, '13612345685', 'e10adc3949ba59abbe56e057f20f883e', 'mirror', 7, '在线', 'Mirror mirror~', 'user', '2026-12-03 19:45:00')`,
  zyt_friends: `INSERT INTO zyt_friends
    (id, user_id, name, avatar_color, group_name, remark, online, create_time) VALUES
    (1,  1, '苏晚晴',       1, '特别关心', '班长·文学社',     1, '2026-11-08 15:00:00'),
    (2,  1, '洗白',         2, '特别关心', '高中同桌',       1, '2026-11-08 15:01:00'),
    (3,  1, '帅哥',         3, '我的好友', '球场老搭档',     0, '2026-11-10 10:00:00'),
    (4,  1, '繁花二',       4, '我的好友', '固定开黑队友',   1, '2026-11-12 20:30:00'),
    (5,  1, '花落.',        5, '我的好友', '图书馆研友',     1, '2026-11-14 09:20:00'),
    (6,  1, '汖',           6, '我的好友', '摄影社搭子',     0, '2026-11-16 14:10:00'),
    (7,  1, 'mirror',       7, '我的好友', '英语角伙伴',     1, '2026-11-18 16:40:00'),
    (8,  1, '蛙菲',         0, '我的好友', '隔壁班课代表',   0, '2026-11-20 11:00:00'),
    (9,  1, '林夏栀',       1, '女的',     '兼职认识的小姐姐', 1, '2026-11-22 13:30:00'),
    (10, 1, '顾一苇',       3, '女的',     '社团学妹',       0, '2026-11-23 17:00:00'),
    (11, 1, '北上',         2, '男的',     '宿舍老三',       1, '2026-11-24 21:00:00'),
    (12, 1, '陈默',         4, '男的',     '球队队长',       0, '2026-11-25 19:30:00'),
    (13, 1, '前端摸鱼群',   5, '群聊',     '127人',          1, '2026-11-26 12:00:00'),
    (14, 1, '网页设计交流', 6, '群聊',     '86人',           1, '2026-11-27 12:00:00'),
    (15, 1, '大学生兼职分享', 7, '群聊',   '233人',          0, '2026-11-28 12:00:00')`,
  zyt_messages: `INSERT INTO zyt_messages
    (id, friend_id, content, is_me, send_time) VALUES
    (1,  1, '晚晴，晚上一起去图书馆吗？',             1, '2026-12-01 19:02:11'),
    (2,  1, '好啊，我正好要赶读书笔记',               0, '2026-12-01 19:05:26'),
    (3,  1, '那老地方见，七点整',                     1, '2026-12-01 19:06:02'),
    (4,  1, '等等，我先洗个头，可能要晚十分钟',       0, '2026-12-01 19:08:40'),
    (5,  1, '不着急，我帮你占座',                     1, '2026-12-01 19:09:15'),
    (6,  1, '你人还怪好嘞，比心~',                    0, '2026-12-01 19:10:00'),
    (7,  1, '顺便把你上次借的那本《我与地坛》带过去了', 1, '2026-12-02 08:30:00'),
    (8,  1, '天呐太感谢了！中午请你喝奶茶',           0, '2026-12-03 12:21:05'),
    (9,  2, '在吗，问你个事',                         1, '2026-11-30 21:00:00'),
    (10, 2, '说，是不是又要我带饭',                   0, '2026-11-30 21:01:12'),
    (11, 2, '不是！周六篮球赛你来不来',               1, '2026-11-30 21:02:00'),
    (12, 2, '来啊，我最近练了三分，稳了',             0, '2026-12-01 10:20:33'),
    (13, 2, '就你？上回十投一中',                     1, '2026-12-01 10:22:05'),
    (14, 2, '这次真不一样，信我！！',                 0, '2026-12-03 18:45:30'),
    (15, 3, '兄弟，今晚球场见？',                     0, '2026-11-28 16:00:00'),
    (16, 3, '来，带上你那颗新球',                     1, '2026-11-28 16:03:10'),
    (17, 3, '没问题，输了的人请喝水',                 0, '2026-11-28 16:05:00'),
    (18, 3, '行啊，我先去自习，七点见',               1, '2026-11-28 16:06:24'),
    (19, 3, '今天状态神了，连进三个',                 0, '2026-12-01 20:11:02'),
    (20, 3, '可以可以，明天继续？',                   1, '2026-12-01 20:15:44'),
    (21, 3, '必须的，老时间',                         0, '2026-12-02 09:30:18'),
    (22, 4, '上号上号，今晚冲一把排位',               1, '2026-11-29 20:00:00'),
    (23, 4, '来了来了，等我两分钟',                   0, '2026-11-29 20:01:30'),
    (24, 4, '你昨晚那个操作给我笑死',                 1, '2026-11-29 20:02:10'),
    (25, 4, '那是战术性送人头，懂不懂',               0, '2026-11-29 20:02:58'),
    (26, 4, '行行行，战术大师',                       1, '2026-11-29 20:03:20'),
    (27, 4, '今晚玩新出的那个模式不',                 0, '2026-11-29 20:04:01'),
    (28, 4, '玩，输赢无所谓，开心就好',               1, '2026-11-29 20:04:45'),
    (29, 4, '开麦了，快点快点',                       0, '2026-11-29 20:05:02'),
    (30, 4, '来了来了，我在选英雄了',                 1, '2026-11-29 20:05:30'),
    (31, 4, '昨晚打到两点，今天课上差点睡着',         0, '2026-12-03 14:02:11'),
    (32, 5, '同学，这个座位有人吗？',                 0, '2026-11-27 09:10:00'),
    (33, 5, '没有没有，你坐~',                        1, '2026-11-27 09:11:00'),
    (34, 5, '谢谢！我备考考研，天天都来',             0, '2026-11-27 09:12:30'),
    (35, 5, '我也是，互相监督呀',                     1, '2026-11-27 09:13:15'),
    (36, 5, '好呀，明天八点，不见不散',               0, '2026-12-01 21:30:00'),
    (37, 5, '不见不散，我先回去复习了',               1, '2026-12-02 21:05:09')`,
  zyt_dynamics: `INSERT INTO zyt_dynamics
    (id, author, avatar_color, content, likes, comments, create_time) VALUES
    (1,  '晚叙',   0, '今天也是元气满满的一天~',            128, 23, '2026-12-04 08:15:00'),
    (2,  '苏晚晴', 1, '读书笔记打卡Day30，快夸我',          86,  12, '2026-12-03 21:40:00'),
    (3,  '帅哥',   3, '今日三分命中率75%，谁不服来球场',    45,  8,  '2026-12-03 18:05:00'),
    (4,  '繁花二', 4, '新英雄练成了，求排位搭子',           67,  15, '2026-12-02 23:10:00'),
    (5,  '花落.',  5, '考研倒计时30天，冲鸭！',             152, 27, '2026-12-02 07:30:00'),
    (6,  '汖',     6, '傍晚的晚霞，随手一拍',               199, 30, '2026-12-01 19:20:00'),
    (7,  'mirror', 7, '英语角今天来了好多新生，热闹！',     34,  6,  '2026-11-30 20:45:00'),
    (8,  '蛙菲',   0, '兼职第一天下班，奶茶奖励自己',       58,  9,  '2026-11-29 21:15:00'),
    (9,  '北上',   2, '宿舍夜谈会，话题从学习聊到宇宙',     41,  11, '2026-11-28 23:55:00'),
    (10, '林夏栀', 1, '周末去看了展，人不多刚刚好',         22,  4,  '2026-11-28 15:30:00')`
};

// AI 会话/消息种子：仅当两表皆空时插入（幂等，重启不重复）；token 用量按实验要求计入 assistant 行
async function seedAiTables() {
  const [sc] = await pool.query('SELECT COUNT(*) AS c FROM zyt_ai_sessions');
  const [mc] = await pool.query('SELECT COUNT(*) AS c FROM zyt_ai_messages');
  if (sc[0].c > 0 || mc[0].c > 0) return;
  const [s1] = await pool.query(
    "INSERT INTO zyt_ai_sessions (user_id, title, create_time) VALUES (1, 'QQ使用咨询', '2026-12-06 14:30:00')"
  );
  const [s2] = await pool.query(
    "INSERT INTO zyt_ai_sessions (user_id, title, create_time) VALUES (1, '闲聊助手', '2026-12-09 20:10:00')"
  );
  const msgs = [
    [s1.insertId, 'user',      '怎么改个性签名？', 0, 0, '2026-12-06 14:30:05'],
    [s1.insertId, 'assistant', '进入个人资料页就能改啦：点底部「我的」→ 头像进入编辑资料 → 点击「个性签名」一栏，输入新内容保存即可，最多100字哦～', 132, 76, '2026-12-06 14:30:06'],
    [s1.insertId, 'user',      '那消息撤回有时间限制吗？', 0, 0, '2026-12-06 14:32:10'],
    [s1.insertId, 'assistant', '有的，普通消息在发出2分钟内长按即可撤回；撤回后5分钟内还能点「重新编辑」快速改完重发～', 145, 68, '2026-12-06 14:32:11'],
    [s1.insertId, 'user',      '好友分组怎么新建？', 0, 0, '2026-12-06 14:35:20'],
    [s1.insertId, 'assistant', '在好友列表页长按任意分组名，选「添加分组」并输入名称即可；之后在好友资料页点「分组」就能把TA移进去～', 158, 92, '2026-12-06 14:35:21'],
    [s2.insertId, 'user',      '今天好累，聊点开心的吧', 0, 0, '2026-12-10 21:05:12'],
    [s2.insertId, 'assistant', '辛苦啦～讲个冷笑话给你充电：为什么手机越来越瘦？因为它一直在「减屏」！笑完记得早点休息哦～', 118, 85, '2026-12-10 21:05:13'],
    [s2.insertId, 'user',      '哈哈，再来一个', 0, 0, '2026-12-11 09:15:30'],
    [s2.insertId, 'assistant', '好嘞！小明的猫为什么总盯着电脑？因为它也想当「鼠标」，顺便帮主人戳屏幕～新的一天要元气满满呀！', 96, 64, '2026-12-11 09:15:31']
  ];
  for (const m of msgs) {
    await pool.query(
      'INSERT INTO zyt_ai_messages (session_id, role, content, tokens_in, tokens_out, create_time) VALUES (?, ?, ?, ?, ?, ?)',
      m
    );
  }
  console.log('[db] 表 zyt_ai_sessions/zyt_ai_messages 已完成种子数据初始化');
}

async function ensureDatabase() {
  await createDatabase();
  for (const sql of TABLE_SQL) {
    await pool.query(sql);
  }
  for (const [table, sql] of Object.entries(SEED_SQL)) {
    const [rows] = await pool.query(`SELECT COUNT(*) AS c FROM \`${table}\``);
    if (rows[0].c === 0) {
      await pool.query(sql);
      console.log(`[db] 表 ${table} 已完成种子数据初始化`);
    }
  }
  await seedAiTables();
  console.log(`[db] 数据库 ${DB_NAME} 就绪`);
}

module.exports = { pool, ensureDatabase };
