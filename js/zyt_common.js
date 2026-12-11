// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
/* =====================================================
 * zyt_common.js —— QQ仿做项目 公共脚本（新页面通用）
 * 包含：API基址 / Token与用户信息 / 鉴权 / 统一请求封装 / Toast轻提示 / 工具函数
 * 所有新页面均引用本文件
 * ===================================================== */

// 后端 API 基址
const zytApiBase = 'http://localhost:8118';

/* ---------- Token / 用户信息 ---------- */
function zytGetToken() {
  return localStorage.getItem('zyt_token') || '';
}
function zytSetToken(token) {
  localStorage.setItem('zyt_token', token);
}
function zytClearToken() {
  localStorage.removeItem('zyt_token');
  localStorage.removeItem('zyt_user');
}
function zytGetUser() {
  try {
    return JSON.parse(localStorage.getItem('zyt_user') || 'null');
  } catch (e) {
    return null;
  }
}

/* ---------- 鉴权检查：无 token 跳转登录页 ---------- */
function zytCheckAuth() {
  if (!zytGetToken()) {
    // 登录成功后回到当前页（如 admin.html），避免一律跳 message.html
    location.href = 'auth.html?from=' + encodeURIComponent(location.pathname.split('/').pop() || 'message.html');
    return false;
  }
  return true;
}

/* ---------- 统一请求封装 ----------
 * zytRequest(path, { method, body })
 * 自动携带 Authorization: Bearer <token>
 * 返回 code===401 时清 token 跳 auth.html（页面可设 window.zytNoAuth=true 豁免）
 */
async function zytRequest(path, opts) {
  opts = opts || {};
  const method = (opts.method || 'GET').toUpperCase();
  const headers = { 'Content-Type': 'application/json' };
  const token = zytGetToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const init = { method: method, headers: headers };
  if (opts.body !== undefined && opts.body !== null) init.body = JSON.stringify(opts.body);
  const url = path.indexOf('http') === 0 ? path : zytApiBase + path;
  console.log('[zyt] 请求', method, url, opts.body || '');
  let res, json;
  try {
    res = await fetch(url, init);
  } catch (e) {
    console.error('[zyt] 网络错误', e);
    zytToast('网络错误，请确认后端服务已启动(' + zytApiBase + ')', 'err');
    throw e;
  }
  try {
    json = await res.json();
  } catch (e) {
    console.error('[zyt] 返回非JSON', e);
    zytToast('接口返回格式异常', 'err');
    throw e;
  }
  console.log('[zyt] 响应', url, json);
  if (json && json.code === 401 && !window.zytNoAuth) {
    zytClearToken();
    zytToast('登录已过期，请重新登录', 'err');
    setTimeout(function () { location.href = 'auth.html?from=' + encodeURIComponent(location.pathname.split('/').pop() || 'message.html'); }, 800);
    throw new Error('401 未授权');
  }
  return json;
}

/* ---------- Toast 轻提示 ---------- */
function zytToast(msg, type) {
  type = type || 'info';
  let box = document.getElementById('zyt-toast-box');
  if (!box) {
    box = document.createElement('div');
    box.id = 'zyt-toast-box';
    box.setAttribute('style', 'position:fixed;top:20px;left:50%;transform:translateX(-50%);z-index:99999;display:flex;flex-direction:column;align-items:center;gap:10px;pointer-events:none;');
    document.body.appendChild(box);
  }
  const colorMap = { ok: '#52c41a', err: '#f5222d', info: '#4096ff' };
  const color = colorMap[type] || colorMap.info;
  const item = document.createElement('div');
  item.setAttribute('style', 'background:#1b1c1e;color:#fff;border:1px solid ' + color + ';border-left:4px solid ' + color + ';padding:10px 18px;border-radius:8px;font-size:14px;box-shadow:0 6px 20px rgba(0,0,0,.5);max-width:80vw;animation:zytToastIn .25s ease;');
  item.textContent = msg;
  box.appendChild(item);
  setTimeout(function () {
    item.style.transition = 'opacity .3s';
    item.style.opacity = '0';
    setTimeout(function () { item.remove(); }, 300);
  }, 2000);
}
// 注入 Toast 入场动画 keyframes
(function () {
  const st = document.createElement('style');
  st.textContent = '@keyframes zytToastIn{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}';
  document.head.appendChild(st);
})();

/* ---------- 工具函数 ---------- */
// HTML 转义，防注入，所有文本渲染前必须调用
function zytEscape(s) {
  if (s === null || s === undefined) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
// 获取 URL 查询参数
function zytQuery(name) {
  return new URLSearchParams(location.search).get(name) || '';
}
// 时间格式化：兼容 秒/毫秒时间戳 与 '2026-12-04 12:00:00' 字符串
function zytFormatTime(t) {
  if (t === null || t === undefined || t === '') return '';
  let d;
  if (typeof t === 'number') {
    d = new Date(t < 1e12 ? t * 1000 : t);
  } else if (/^\d+$/.test(String(t))) {
    const n = Number(t);
    d = new Date(n < 1e12 ? n * 1000 : n);
  } else {
    d = new Date(String(t).replace(/-/g, '/'));
  }
  if (isNaN(d.getTime())) return String(t);
  const p = function (n) { return String(n).padStart(2, '0'); };
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

/* ---------- 头像色板（avatar_color 0-7） ---------- */
const zytAvatarPalette = ['#4096ff', '#52c41a', '#faad14', '#f5222d', '#eb2f96', '#13c2c2', '#722ed1', '#fa8c16'];
function zytAvatarBg(color) {
  const i = Number(color);
  if (isNaN(i)) return zytAvatarPalette[0];
  return zytAvatarPalette[((i % 8) + 8) % 8];
}
