// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-04 | 大模型：GLM-5.3-Flash
/* zyt_admin_dynamics.js —— 动态管理：搜索/分页/新增/编辑/删除（自定义弹窗+确认条），全部文本 zytEscape */

if (!zytCheckAuth()) {
  // 无 token 已跳 login.html
} else {
  (function () {
    const el = function (id) { return document.getElementById(id); };
    const PAGE_SIZE = 8;
    let zytKw = '';
    let zytPage = 1;
    let zytTotal = 0;
    let zytTotalPage = 1;
    let zytEditingId = null;
    let zytPendingDelete = null;
    let zytLastList = []; // 当前页数据缓存，供编辑回填

    /* 内容超过20字截断加… */
    function zytTruncate(s, n) {
      s = String(s || '');
      return s.length > n ? s.slice(0, n) + '…' : s;
    }

    /* ---------- 列表渲染 ---------- */
    async function zytLoadList() {
      const tbody = el('zyt-tbody');
      tbody.innerHTML = '<tr><td colspan="7" class="zyt-empty">加载中…</td></tr>';
      try {
        const res = await zytRequest('/api/admin/dynamics/list?kw=' + encodeURIComponent(zytKw) + '&page=' + zytPage + '&size=' + PAGE_SIZE);
        console.log('动态列表返回', res);
        if (res.code !== 0 || !res.data) {
          tbody.innerHTML = '<tr><td colspan="7" class="zyt-empty">' + zytEscape(res.msg || '加载失败') + '</td></tr>';
          return;
        }
        zytTotal = res.data.total || 0;
        zytTotalPage = Math.max(1, Math.ceil(zytTotal / PAGE_SIZE));
        el('zyt-page-info').textContent = '第 ' + zytPage + ' / ' + zytTotalPage + ' 页 · 共 ' + zytTotal + ' 条';
        el('zyt-prev').disabled = zytPage <= 1;
        el('zyt-next').disabled = zytPage >= zytTotalPage;
        const list = res.data.list || [];
        zytLastList = list;
        if (!list.length) {
          tbody.innerHTML = '<tr><td colspan="7" class="zyt-empty">暂无数据</td></tr>';
          return;
        }
        tbody.innerHTML = list.map(function (d) {
          return '<tr>' +
            '<td>' + zytEscape(d.id) + '</td>' +
            '<td><span class="zyt-mini-ava" style="background:' + zytAvatarBg(d.avatar_color) + '">' + zytEscape((d.author || '?').slice(0, 1)) + '</span>' + zytEscape(d.author) + '</td>' +
            '<td><div class="zyt-content" title="' + zytEscape(d.content) + '">' + zytEscape(zytTruncate(d.content, 20)) + '</div></td>' +
            '<td><span class="zyt-num">👍 ' + zytEscape(d.likes) + '</span></td>' +
            '<td><span class="zyt-num">💬 ' + zytEscape(d.comments) + '</span></td>' +
            '<td>' + zytEscape(zytFormatTime(d.create_time)) + '</td>' +
            '<td>' +
              '<button class="zyt-op-btn zyt-op-edit" data-edit="' + zytEscape(d.id) + '">编辑</button>' +
              '<button class="zyt-op-btn zyt-op-del" data-del="' + zytEscape(d.id) + '" data-author="' + zytEscape(d.author) + '">删除</button>' +
            '</td>' +
          '</tr>';
        }).join('');
      } catch (e) {
        tbody.innerHTML = '<tr><td colspan="7" class="zyt-empty">网络错误，加载失败</td></tr>';
      }
    }

    /* ---------- 分页 / 搜索 ---------- */
    el('zyt-prev').addEventListener('click', function () { if (zytPage > 1) { zytPage--; zytLoadList(); } });
    el('zyt-next').addEventListener('click', function () { if (zytPage < zytTotalPage) { zytPage++; zytLoadList(); } });
    function zytDoSearch() {
      zytKw = el('zyt-kw').value.trim();
      zytPage = 1;
      zytLoadList();
    }
    el('zyt-search-btn').addEventListener('click', zytDoSearch);
    el('zyt-kw').addEventListener('keydown', function (e) { if (e.key === 'Enter') zytDoSearch(); });

    /* ---------- 弹窗：打开/关闭 ---------- */
    function zytSetErr(key, msg) {
      el('zyt-t-' + key).textContent = msg || '';
      el('zyt-i-' + key).classList.toggle('zyt-input-err', !!msg);
      return !msg;
    }
    function zytOpenModal(mode, row) {
      zytEditingId = mode === 'edit' ? row.id : null;
      el('zyt-modal-title').textContent = mode === 'edit' ? '编辑动态（ID:' + row.id + '）' : '新增动态';
      el('zyt-i-author').value = row ? (row.author || '') : '';
      el('zyt-i-content').value = row ? (row.content || '') : '';
      el('zyt-i-likes').value = row ? (row.likes || 0) : 0;
      el('zyt-i-comments').value = row ? (row.comments || 0) : 0;
      zytSetErr('author', '');
      zytSetErr('content', '');
      el('zyt-modal-mask').classList.add('show');
    }
    function zytCloseModal() { el('zyt-modal-mask').classList.remove('show'); }
    el('zyt-add-btn').addEventListener('click', function () { zytOpenModal('add', null); });
    el('zyt-cancel-btn').addEventListener('click', zytCloseModal);

    /* ---------- 表格事件委托：编辑 / 删除 ---------- */
    el('zyt-tbody').addEventListener('click', function (e) {
      const editBtn = e.target.closest('[data-edit]');
      const delBtn = e.target.closest('[data-del]');
      if (editBtn) {
        const id = Number(editBtn.getAttribute('data-edit'));
        const row = zytLastList.find(function (d) { return d.id === id; });
        if (row) zytOpenModal('edit', row);
      } else if (delBtn) {
        zytPendingDelete = Number(delBtn.getAttribute('data-del'));
        el('zyt-confirm-text').textContent = '确定删除「' + delBtn.getAttribute('data-author') + '」发布的动态（ID:' + zytPendingDelete + '）吗？该操作不可恢复。';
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
      try {
        const res = await zytRequest('/api/admin/dynamics/delete?id=' + id, { method: 'DELETE' });
        console.log('删除动态返回', res);
        if (res.code === 0) {
          zytToast('删除成功', 'ok');
          if (zytPage > 1 && (zytTotal - 1) <= (zytPage - 1) * PAGE_SIZE) zytPage--;
          zytLoadList();
        } else {
          zytToast(res.msg || '删除失败', 'err');
        }
      } catch (e) { /* 已统一提示 */ }
    });

    /* ---------- 保存（新增/编辑），必填校验 ---------- */
    async function zytSave() {
      const author = el('zyt-i-author').value.trim();
      const content = el('zyt-i-content').value.trim();
      const okA = zytSetErr('author', author ? '' : '作者不能为空');
      const okC = zytSetErr('content', (content && content.length <= 500) ? '' : '内容不能为空（1-500字）');
      if (!(okA && okC)) return;
      const likes = Math.max(0, parseInt(el('zyt-i-likes').value, 10) || 0);
      const comments = Math.max(0, parseInt(el('zyt-i-comments').value, 10) || 0);
      const body = { author: author, content: content, likes: likes, comments: comments };
      if (zytEditingId !== null) body.id = zytEditingId;
      const isEdit = zytEditingId !== null;
      const btn = el('zyt-save-btn');
      btn.disabled = true;
      btn.textContent = '保存中…';
      try {
        const res = await zytRequest(isEdit ? '/api/admin/dynamics/update' : '/api/admin/dynamics/add', {
          method: isEdit ? 'PUT' : 'POST',
          body: body
        });
        console.log((isEdit ? '更新' : '新增') + '动态返回', res);
        if (res.code === 0) {
          zytToast(isEdit ? '更新成功' : '新增成功', 'ok');
          zytCloseModal();
          zytLoadList();
        } else {
          zytToast(res.msg || '保存失败', 'err');
        }
      } catch (e) { /* 已统一提示 */ } finally {
        btn.disabled = false;
        btn.textContent = '保存';
      }
    }
    el('zyt-save-btn').addEventListener('click', zytSave);

    zytLoadList();
  })();
}
