// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-11 | 大模型：GLM-5.3-Flash
/* zyt_admin_ai.js —— AI会话管理：搜索(标题kw)/分页（前端完成）/查看消息弹窗/删除确认
 * 会话列表数据来自 GET /api/ai/sessions（当前登录管理员自己的会话；后端后续提供管理端全量接口再切换）
 * 所有动态文本 zytEscape 转义防注入
 */

if (!zytCheckAuth()) {
  // 无 token 已由 zytCheckAuth 跳转 auth.html
} else {
  (function () {
    const el = function (id) { return document.getElementById(id); };
    const PAGE_SIZE = 8;
    let zytAll = [];           // 全量会话缓存
    let zytKw = '';
    let zytPage = 1;
    let zytPendingDelete = null;   // 待删除会话id

    /* ---------- 列表加载与渲染（搜索/分页均在前端完成） ---------- */
    async function zytLoadList() {
      const tbody = el('zyt-tbody');
      tbody.innerHTML = '<tr><td colspan="6" class="zyt-empty">加载中…</td></tr>';
      try {
        const res = await zytRequest('/api/ai/sessions');
        console.log('AI会话列表返回', res);
        if (res.code !== 0 || !res.data) {
          tbody.innerHTML = '<tr><td colspan="6" class="zyt-empty">' + zytEscape(res.msg || '加载失败') + '</td></tr>';
          return;
        }
        zytAll = res.data.list || [];
        zytRenderTable();
      } catch (e) {
        tbody.innerHTML = '<tr><td colspan="6" class="zyt-empty">网络错误，加载失败</td></tr>';
      }
    }

    function zytRenderTable() {
      const tbody = el('zyt-tbody');
      const kw = zytKw.toLowerCase();
      const filtered = zytAll.filter(function (s) {
        return !kw || String(s.title || '').toLowerCase().indexOf(kw) >= 0;
      });
      const total = filtered.length;
      const totalPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
      if (zytPage > totalPage) zytPage = totalPage;
      el('zyt-page-info').textContent = '第 ' + zytPage + ' / ' + totalPage + ' 页 · 共 ' + total + ' 条';
      el('zyt-prev').disabled = zytPage <= 1;
      el('zyt-next').disabled = zytPage >= totalPage;
      const rows = filtered.slice((zytPage - 1) * PAGE_SIZE, zytPage * PAGE_SIZE);
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="zyt-empty">' + (zytKw ? '未找到匹配的会话' : '暂无数据') + '</td></tr>';
        return;
      }
      tbody.innerHTML = rows.map(function (s) {
        const title = s.title || '未命名会话';
        const uid = s.user_id !== undefined && s.user_id !== null ? s.user_id : '-';
        const cnt = s.message_count !== undefined && s.message_count !== null ? s.message_count : '-';
        return '<tr>' +
          '<td>' + zytEscape(s.id) + '</td>' +
          '<td class="zyt-td-title" title="' + zytEscape(title) + '">' + zytEscape(title) + '</td>' +
          '<td>' + zytEscape(uid) + '</td>' +
          '<td>' + zytEscape(cnt) + '</td>' +
          '<td>' + zytEscape(zytFormatTime(s.last_time)) + '</td>' +
          '<td>' +
            '<button class="zyt-op-btn zyt-op-view" data-view="' + zytEscape(s.id) + '" data-title="' + zytEscape(title) + '">查看</button>' +
            '<button class="zyt-op-btn zyt-op-del" data-del="' + zytEscape(s.id) + '" data-name="' + zytEscape(title) + '">删除</button>' +
          '</td>' +
        '</tr>';
      }).join('');
    }

    /* ---------- 搜索 / 分页 ---------- */
    function zytDoSearch() {
      zytKw = el('zyt-kw').value.trim();
      zytPage = 1;
      zytRenderTable();
    }
    el('zyt-search-btn').addEventListener('click', zytDoSearch);
    el('zyt-kw').addEventListener('keydown', function (e) { if (e.key === 'Enter') zytDoSearch(); });
    el('zyt-prev').addEventListener('click', function () { if (zytPage > 1) { zytPage--; zytRenderTable(); } });
    el('zyt-next').addEventListener('click', function () {
      const totalPage = Math.max(1, Math.ceil(zytAll.filter(function (s) {
        return !zytKw || String(s.title || '').toLowerCase().indexOf(zytKw.toLowerCase()) >= 0;
      }).length / PAGE_SIZE));
      if (zytPage < totalPage) { zytPage++; zytRenderTable(); }
    });

    /* ---------- 查看：会话消息弹窗 ---------- */
    async function zytOpenView(id, title) {
      el('zyt-view-title').textContent = '会话消息（ID:' + id + '）' + (title ? '：' + title : '');
      const listBox = el('zyt-view-list');
      listBox.innerHTML = '<div class="zyt-empty">加载中…</div>';
      listBox.scrollTop = 0;
      el('zyt-view-mask').classList.add('show');
      try {
        const res = await zytRequest('/api/ai/sessions/' + id + '/messages');
        console.log('AI会话消息返回', res);
        if (res.code === 1) {
          // 无权限查看该会话消息
          listBox.innerHTML = '<div class="zyt-empty">无权查看该会话消息</div>';
          return;
        }
        if (res.code !== 0 || !res.data) {
          listBox.innerHTML = '<div class="zyt-empty">' + zytEscape(res.msg || '加载失败') + '</div>';
          return;
        }
        const msgs = res.data.list || [];
        if (!msgs.length) {
          listBox.innerHTML = '<div class="zyt-empty">该会话暂无消息</div>';
          return;
        }
        listBox.innerHTML = msgs.map(function (m) {
          const isUser = m.role === 'user';
          const tin = m.tokens_in !== undefined && m.tokens_in !== null ? m.tokens_in : 0;
          const tout = m.tokens_out !== undefined && m.tokens_out !== null ? m.tokens_out : 0;
          return '<div class="zyt-view-item">' +
            '<div class="zyt-view-head">' +
              '<span class="zyt-role-tag ' + (isUser ? 'zyt-role-user' : 'zyt-role-assistant') + '">' + (isUser ? '用户' : '助手') + '</span>' +
              '<span>' + zytEscape(zytFormatTime(m.create_time)) + '</span>' +
            '</div>' +
            '<div class="zyt-view-content">' + zytEscape(m.content) + '</div>' +
            '<div class="zyt-view-tokens">tokens ' + zytEscape(tin) + '/' + zytEscape(tout) + '</div>' +
          '</div>';
        }).join('');
        listBox.scrollTop = 0;
      } catch (e) {
        listBox.innerHTML = '<div class="zyt-empty">网络错误，加载失败</div>';
      }
    }
    el('zyt-view-close').addEventListener('click', function () {
      el('zyt-view-mask').classList.remove('show');
      el('zyt-view-list').innerHTML = '';
    });

    /* ---------- 表格事件委托：查看 / 删除 ---------- */
    el('zyt-tbody').addEventListener('click', function (e) {
      const viewBtn = e.target.closest('[data-view]');
      const delBtn = e.target.closest('[data-del]');
      if (viewBtn) {
        zytOpenView(viewBtn.getAttribute('data-view'), viewBtn.getAttribute('data-title'));
      } else if (delBtn) {
        zytPendingDelete = delBtn.getAttribute('data-del');
        el('zyt-confirm-text').textContent = '确定删除会话「' + delBtn.getAttribute('data-name') + '」（ID:' + zytPendingDelete + '）吗？该会话内的所有消息也会一并删除。';
        el('zyt-confirm-mask').classList.add('show');
      }
    });

    /* ---------- 删除二次确认 ---------- */
    el('zyt-confirm-no').addEventListener('click', function () {
      zytPendingDelete = null;
      el('zyt-confirm-mask').classList.remove('show');
    });
    el('zyt-confirm-yes').addEventListener('click', async function () {
      if (!zytPendingDelete) return;
      const id = zytPendingDelete;
      zytPendingDelete = null;
      el('zyt-confirm-mask').classList.remove('show');
      const btn = el('zyt-confirm-yes');
      btn.disabled = true;
      try {
        const res = await zytRequest('/api/ai/sessions/' + id, { method: 'DELETE' });
        console.log('AI会话删除返回', res);
        if (res.code === 0) {
          zytToast('删除成功', 'ok');
          zytLoadList();
        } else {
          zytToast(res.msg || '删除失败', 'err');
        }
      } catch (e) { /* 已统一提示 */ } finally {
        btn.disabled = false;
      }
    });

    zytLoadList();
  })();
}
