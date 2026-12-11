// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-11 | 大模型：GLM-5.3-Flash
/* zyt_ai.js —— AI助手页逻辑（多轮会话式）：
 * 左侧会话栏（新建/切换/重命名/删除）+ 右侧聊天区（历史回放/发送/中止）
 * 助手气泡轻量 Markdown 渲染 zytMd（先转义防XSS）/ usage tokens 展示
 * 聊天记录一律来自接口，localStorage 仅存最近选中会话id（zyt_ai_last_session）
 */
(function () {
  const el = function (id) { return document.getElementById(id); };
  const chatEl = el('zyt-chat');
  const inputEl = el('zyt-input');
  const sendBtn = el('zyt-send');
  const mockBar = el('zyt-mock-bar');
  const listEl = el('zyt-session-list');
  const SESSION_KEY = 'zyt_ai_last_session';
  const WELCOME = '你好呀！我是QQ AI助手 🤖\n可以问我聊天、写文案、算数学、查知识，随时待命～';
  let zytSessions = [];        // 会话列表缓存 [{id,title,last_time}]
  let zytCurrentId = null;     // 当前选中会话id
  let zytSending = false;      // 防连续快速发送
  let zytAbort = null;         // AbortController
  let zytLoadSeq = 0;          // 会话切换序号，防止快速切换时旧响应覆盖新会话
  let zytRenameId = null;      // 正在重命名的会话id
  let zytDeleteId = null;      // 待删除的会话id

  /* ---------- 轻量 Markdown 渲染：先整体 HTML 转义防XSS，再转换语法 ---------- */
  function zytMd(text) {
    let s = zytEscape(text === null || text === undefined ? '' : String(text));
    const zytBlocks = []; // 代码块占位，避免块内内容被后续替换污染
    s = s.replace(/```([\s\S]*?)```/g, function (m, code) {
      zytBlocks.push('<pre class="zyt-code">' + code.replace(/^\n+/, '').replace(/\n+$/, '') + '</pre>');
      return '\u0001ZYTB' + (zytBlocks.length - 1) + 'END\u0001';
    });
    s = s.replace(/`([^`\n]+)`/g, '<code class="zyt-inline">$1</code>');
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>');
    s = s.replace(/\n/g, '<br>');
    s = s.replace(/\u0001ZYTB(\d+)END\u0001/g, function (m, i) { return zytBlocks[Number(i)] || ''; });
    return s;
  }

  /* ---------- 气泡渲染 ---------- */
  function zytAppendBubble(role, content, usage) {
    const row = document.createElement('div');
    row.className = 'zyt-row' + (role === 'user' ? ' zyt-row-me' : '');
    const body = role === 'user' ? zytEscape(content) : zytMd(content);
    let meta = '';
    if (role !== 'user' && usage && (usage.tokens_in !== undefined || usage.tokens_out !== undefined)) {
      meta = '<div class="zyt-msg-meta">tokens ' + (usage.tokens_in || 0) + '/' + (usage.tokens_out || 0) + '</div>';
    }
    row.innerHTML =
      '<div class="zyt-msg-avatar" style="background:' + (role === 'user' ? '#4096ff' : 'linear-gradient(135deg,#4096ff,#722ed1)') + '">' +
      (role === 'user' ? '🙂' : '🤖') + '</div>' +
      '<div class="zyt-msg-bubble">' + body + meta + '</div>';
    chatEl.appendChild(row);
    chatEl.scrollTop = chatEl.scrollHeight;
    return row;
  }

  /* 思考中 loading 气泡（三点跳动动画） */
  function zytAppendLoading() {
    const row = document.createElement('div');
    row.className = 'zyt-row';
    row.innerHTML =
      '<div class="zyt-msg-avatar" style="background:linear-gradient(135deg,#4096ff,#722ed1)">🤖</div>' +
      '<div class="zyt-msg-bubble"><span style="color:#888888;font-size:12px;margin-right:8px">思考中…</span>' +
      '<span class="zyt-loading-dots"><span></span><span></span><span></span></span></div>';
    chatEl.appendChild(row);
    chatEl.scrollTop = chatEl.scrollHeight;
    return row;
  }

  /* ---------- 会话栏 ---------- */
  function zytCloseMenus() {
    listEl.querySelectorAll('.zyt-session-menu.show').forEach(function (m) { m.classList.remove('show'); });
  }

  function zytRenderSessions() {
    if (!zytSessions.length) {
      listEl.innerHTML = '<div class="zyt-empty-side">暂无会话<br>点击「＋新建」开始</div>';
      return;
    }
    listEl.innerHTML = zytSessions.map(function (s) {
      const title = s.title || '未命名会话';
      return '<div class="zyt-session-item' + (String(s.id) === String(zytCurrentId) ? ' active' : '') + '" data-id="' + zytEscape(s.id) + '">' +
        '<button class="zyt-session-more" data-more="' + zytEscape(s.id) + '">⋯</button>' +
        '<div class="zyt-session-title">' + zytEscape(title) + '</div>' +
        '<div class="zyt-session-time">' + zytEscape(zytFormatTime(s.last_time)) + '</div>' +
        '<div class="zyt-session-menu">' +
          '<button class="zyt-menu-item" data-rename="' + zytEscape(s.id) + '">✏️ 重命名</button>' +
          '<button class="zyt-menu-item danger" data-del="' + zytEscape(s.id) + '">🗑 删除</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  async function zytLoadSessions() {
    try {
      const res = await zytRequest('/api/ai/sessions');
      console.log('AI会话列表返回', res);
      if (res.code === 0 && res.data) {
        zytSessions = res.data.list || [];
        zytRenderSessions();
      } else {
        zytToast(res.msg || '获取会话列表失败', 'err');
      }
    } catch (e) { /* 网络错误已在 zytRequest 中统一提示 */ }
  }

  /* 回到最近会话：重命名/删除操作后调用 */
  function zytGoLatest() {
    if (zytSessions.length) zytOpenSession(zytSessions[0].id);
    else zytNewChat();
  }

  /* ---------- 会话切换与历史回放 ---------- */
  async function zytOpenSession(id) {
    zytCurrentId = String(id);
    localStorage.setItem(SESSION_KEY, zytCurrentId);
    zytRenderSessions(); // 更新选中态
    mockBar.classList.remove('show');
    const seq = ++zytLoadSeq;
    chatEl.innerHTML = '<div class="zyt-chat-tip">加载中…</div>';
    try {
      const res = await zytRequest('/api/ai/sessions/' + id + '/messages');
      console.log('AI历史消息返回', res);
      if (seq !== zytLoadSeq) return; // 期间已切换其他会话，丢弃旧响应
      chatEl.innerHTML = '';
      if (res.code === 0 && res.data) {
        const msgs = res.data.list || [];
        if (!msgs.length) {
          zytAppendBubble('assistant', WELCOME);
        } else {
          msgs.forEach(function (m) {
            zytAppendBubble(m.role === 'user' ? 'user' : 'assistant', m.content, { tokens_in: m.tokens_in, tokens_out: m.tokens_out });
          });
        }
      } else {
        zytToast(res.msg || '加载历史消息失败', 'err');
      }
    } catch (e) {
      if (seq !== zytLoadSeq) return;
      chatEl.innerHTML = '';
      zytAppendBubble('assistant', '历史消息加载失败，请稍后重试');
    }
  }

  /* 新建会话：清空当前选择，等首条消息发出后由后端创建 */
  function zytNewChat() {
    zytCurrentId = null;
    zytLoadSeq++; // 使进行中的历史加载失效
    localStorage.removeItem(SESSION_KEY);
    zytRenderSessions();
    mockBar.classList.remove('show');
    chatEl.innerHTML = '';
    zytAppendBubble('assistant', WELCOME);
    inputEl.focus();
  }

  /* ---------- 发送（带 AbortController 中止） ---------- */
  function zytSetStopState(on) {
    if (on) {
      sendBtn.textContent = '停止';
      sendBtn.classList.add('stop');
    } else {
      sendBtn.textContent = '发送';
      sendBtn.classList.remove('stop');
    }
  }

  async function zytSend() {
    const text = inputEl.value.trim();
    if (!text || zytSending) return;
    if (!zytGetToken()) {
      zytToast('请先登录后再使用AI助手', 'err');
      setTimeout(function () { location.href = 'auth.html?from=ai.html'; }, 800);
      return;
    }
    inputEl.value = '';
    inputEl.style.height = 'auto';
    zytAppendBubble('user', text);
    zytSending = true;
    zytSetStopState(true);
    const loadingRow = zytAppendLoading();
    zytAbort = new AbortController();
    const body = { message: text };
    if (zytCurrentId) body.session_id = zytCurrentId;
    try {
      console.log('[zyt-ai] 请求', 'POST', zytApiBase + '/api/ai/chat', body);
      const res = await fetch(zytApiBase + '/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + zytGetToken() },
        body: JSON.stringify(body),
        signal: zytAbort.signal
      });
      const json = await res.json();
      console.log('[zyt-ai] 响应', zytApiBase + '/api/ai/chat', json);
      loadingRow.remove();
      if (json.code === 0 && json.data) {
        const d = json.data;
        // 首条消息后端创建会话：记住id并刷新列表；否则也刷新列表更新排序/标题
        if (d.session_id !== undefined && d.session_id !== null && String(d.session_id) !== String(zytCurrentId)) {
          zytCurrentId = String(d.session_id);
          localStorage.setItem(SESSION_KEY, zytCurrentId);
        }
        zytLoadSessions();
        if (d.mode === 'mock') mockBar.classList.add('show'); // 本地模拟提示条
        else mockBar.classList.remove('show');
        zytAppendBubble('assistant', d.reply || '（空回复）', d.usage);
      } else {
        if (json.code === 401) {
          zytClearToken();
          zytToast('登录已过期，请重新登录', 'err');
          setTimeout(function () { location.href = 'auth.html?from=ai.html'; }, 800);
        }
        zytAppendBubble('assistant', '出错了：' + (json.msg || '未知错误'));
      }
    } catch (e) {
      loadingRow.remove();
      if (e && e.name === 'AbortError') {
        zytAppendBubble('assistant', '已停止生成');
      } else {
        console.error('[zyt-ai] 发送异常', e);
        zytAppendBubble('assistant', '网络异常，请稍后重试');
      }
    } finally {
      zytSending = false;
      zytAbort = null;
      zytSetStopState(false);
      inputEl.focus();
    }
  }

  /* ---------- 重命名（自定义输入弹层） ---------- */
  function zytOpenRename(id) {
    const s = zytSessions.find(function (x) { return String(x.id) === String(id); });
    zytRenameId = String(id);
    el('zyt-rename-input').value = s ? (s.title || '') : '';
    el('zyt-rename-tip').textContent = '';
    el('zyt-rename-mask').classList.add('show');
    setTimeout(function () { el('zyt-rename-input').focus(); el('zyt-rename-input').select(); }, 60);
  }

  el('zyt-rename-cancel').addEventListener('click', function () {
    zytRenameId = null;
    el('zyt-rename-mask').classList.remove('show');
  });
  el('zyt-rename-input').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') el('zyt-rename-ok').click();
  });
  el('zyt-rename-ok').addEventListener('click', async function () {
    if (!zytRenameId) return;
    const title = el('zyt-rename-input').value.trim();
    if (!title) { el('zyt-rename-tip').textContent = '标题不能为空'; return; }
    const btn = el('zyt-rename-ok');
    btn.disabled = true;
    btn.textContent = '保存中…';
    try {
      const res = await zytRequest('/api/ai/sessions/' + zytRenameId, { method: 'PUT', body: { title: title } });
      console.log('AI会话重命名返回', res);
      if (res.code === 0) {
        zytToast('重命名成功', 'ok');
        zytRenameId = null;
        el('zyt-rename-mask').classList.remove('show');
        await zytLoadSessions();
        zytGoLatest(); // 刷新列表并回到最近会话
      } else {
        el('zyt-rename-tip').textContent = res.msg || '重命名失败';
      }
    } catch (e) {
      el('zyt-rename-tip').textContent = '网络错误，请稍后重试';
    } finally {
      btn.disabled = false;
      btn.textContent = '保存';
    }
  });

  /* ---------- 删除（确认弹层） ---------- */
  function zytOpenDelete(id) {
    const s = zytSessions.find(function (x) { return String(x.id) === String(id); });
    zytDeleteId = String(id);
    el('zyt-del-text').textContent = '确定删除会话「' + (s ? (s.title || '未命名会话') : id) + '」吗？该会话内的所有消息也会一并删除。';
    el('zyt-del-mask').classList.add('show');
  }

  el('zyt-del-cancel').addEventListener('click', function () {
    zytDeleteId = null;
    el('zyt-del-mask').classList.remove('show');
  });
  el('zyt-del-ok').addEventListener('click', async function () {
    if (!zytDeleteId) return;
    const btn = el('zyt-del-ok');
    btn.disabled = true;
    btn.textContent = '删除中…';
    try {
      const res = await zytRequest('/api/ai/sessions/' + zytDeleteId, { method: 'DELETE' });
      console.log('AI会话删除返回', res);
      if (res.code === 0) {
        zytToast('删除成功', 'ok');
        zytDeleteId = null;
        el('zyt-del-mask').classList.remove('show');
        await zytLoadSessions();
        zytGoLatest(); // 刷新列表并回到最近会话
      } else {
        zytToast(res.msg || '删除失败', 'err');
      }
    } catch (e) {
      zytToast('网络错误，请稍后重试', 'err');
    } finally {
      btn.disabled = false;
      btn.textContent = '删除';
    }
  });

  /* ---------- 会话栏事件委托 ---------- */
  listEl.addEventListener('click', function (e) {
    const moreBtn = e.target.closest('[data-more]');
    if (moreBtn) {
      e.stopPropagation();
      const menu = moreBtn.parentElement.querySelector('.zyt-session-menu');
      const wasOpen = menu.classList.contains('show');
      zytCloseMenus();
      if (!wasOpen) menu.classList.add('show');
      return;
    }
    const renameBtn = e.target.closest('[data-rename]');
    if (renameBtn) { zytCloseMenus(); zytOpenRename(renameBtn.getAttribute('data-rename')); return; }
    const delBtn = e.target.closest('[data-del]');
    if (delBtn) { zytCloseMenus(); zytOpenDelete(delBtn.getAttribute('data-del')); return; }
    const item = e.target.closest('.zyt-session-item');
    if (item) { zytCloseMenus(); zytOpenSession(item.getAttribute('data-id')); }
  });
  // 点击页面其他区域关闭小菜单
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.zyt-session-menu') && !e.target.closest('[data-more]')) zytCloseMenus();
  });

  /* ---------- 发送按钮：发送 / 停止 ---------- */
  sendBtn.addEventListener('click', function () {
    if (zytSending) {
      if (zytAbort) zytAbort.abort(); // 中断生成
      return;
    }
    zytSend();
  });
  // Enter 发送 / Shift+Enter 换行
  inputEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      zytSend();
    }
  });
  // 输入框自适应高度
  inputEl.addEventListener('input', function () {
    inputEl.style.height = 'auto';
    inputEl.style.height = Math.min(inputEl.scrollHeight, 120) + 'px';
  });
  el('zyt-new-btn').addEventListener('click', zytNewChat);

  /* ---------- 进入页面 ---------- */
  if (!zytGetToken()) {
    // 未登录检查：提示后跳登录页并回跳
    zytToast('请先登录后再使用AI助手', 'err');
    setTimeout(function () { location.href = 'auth.html?from=ai.html'; }, 800);
    return;
  }
  localStorage.removeItem('zyt_ai_history'); // 旧版本地历史已废弃，清理
  zytAppendBubble('assistant', WELCOME);
  (async function () {
    await zytLoadSessions();
    // 优先恢复上次选中会话，否则取最近会话
    const saved = localStorage.getItem(SESSION_KEY);
    let target = null;
    if (saved) target = zytSessions.find(function (s) { return String(s.id) === String(saved); });
    if (!target && zytSessions.length) target = zytSessions[0];
    if (target) zytOpenSession(target.id);
  })();
})();
