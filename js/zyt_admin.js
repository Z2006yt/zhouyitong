// 姓名：周怡彤 | 学号：24002120118 | 时间：2026-12-11 | 大模型：GLM-5.3-Flash
/* zyt_admin.js —— 后台仪表盘逻辑：统计卡 / ECharts柱状图+折线图+AI双系列折线图 / AI统计信息条 / 退出登录 / resize自适应 */

if (!zytCheckAuth()) {
  // 无 token 已由 zytCheckAuth 跳转 login.html
} else {
  (function () {
    const el = function (id) { return document.getElementById(id); };
    let zytBarChart = null;
    let zytLineChart = null;
    let zytAiChart = null;

    /* 数字滚动动画 */
    function zytCountUp(elNode, target) {
      let cur = 0;
      const step = Math.max(1, Math.ceil(target / 40));
      const timer = setInterval(function () {
        cur += step;
        if (cur >= target) { cur = target; clearInterval(timer); }
        elNode.textContent = cur;
      }, 24);
    }

    /* 柱状图：各分组好友数量 */
    function zytRenderBar(groupStats) {
      const dom = document.getElementById('zyt-chart-bar');
      zytBarChart = echarts.init(dom);
      zytBarChart.setOption({
        tooltip: { trigger: 'axis' },
        grid: { left: 40, right: 16, top: 24, bottom: 28 },
        xAxis: {
          type: 'category',
          data: groupStats.map(function (g) { return g.name; }),
          axisLine: { lineStyle: { color: '#444' } },
          axisLabel: { color: '#999' }
        },
        yAxis: { type: 'value', splitLine: { lineStyle: { color: '#26282c' } }, axisLabel: { color: '#999' } },
        series: [{
          type: 'bar',
          data: groupStats.map(function (g) { return g.count; }),
          barWidth: '42%',
          itemStyle: {
            borderRadius: [6, 6, 0, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#4096ff' },
              { offset: 1, color: '#1e4fd6' }
            ])
          },
          animationDelay: function (i) { return i * 90; }
        }]
      });
    }

    /* 折线图：近7天新增用户/动态 两线 */
    function zytRenderLine(users7d, dynamics7d) {
      const dom = document.getElementById('zyt-chart-line');
      zytLineChart = echarts.init(dom);
      zytLineChart.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: ['新增用户', '新增动态'], textStyle: { color: '#999' }, top: 0 },
        grid: { left: 40, right: 16, top: 32, bottom: 28 },
        xAxis: {
          type: 'category',
          data: users7d.map(function (u) { return u.date; }),
          boundaryGap: false,
          axisLine: { lineStyle: { color: '#444' } },
          axisLabel: { color: '#999' }
        },
        yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#26282c' } }, axisLabel: { color: '#999' } },
        series: [
          {
            name: '新增用户',
            type: 'line',
            smooth: true,
            data: users7d.map(function (u) { return u.count; }),
            symbolSize: 7,
            lineStyle: { color: '#4096ff', width: 2.5 },
            itemStyle: { color: '#4096ff' },
            areaStyle: { color: 'rgba(64,150,255,.14)' }
          },
          {
            name: '新增动态',
            type: 'line',
            smooth: true,
            data: dynamics7d.map(function (d) { return d.count; }),
            symbolSize: 7,
            lineStyle: { color: '#9254de', width: 2.5 },
            itemStyle: { color: '#9254de' },
            areaStyle: { color: 'rgba(146,84,222,.14)' }
          }
        ]
      });
    }

    /* AI 折线图：近7天 AI 消息量与Token用量 双系列 */
    function zytRenderAiLine(dailyUsage) {
      const dom = el('zyt-chart-ai');
      zytAiChart = echarts.init(dom);
      zytAiChart.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: ['AI消息数', 'Token用量'], textStyle: { color: '#999' }, top: 0 },
        grid: { left: 48, right: 20, top: 32, bottom: 28 },
        xAxis: {
          type: 'category',
          data: dailyUsage.map(function (x) { return x.date; }),
          boundaryGap: false,
          axisLine: { lineStyle: { color: '#444' } },
          axisLabel: { color: '#999' }
        },
        yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#26282c' } }, axisLabel: { color: '#999' } },
        series: [
          {
            name: 'AI消息数',
            type: 'line',
            smooth: true,
            data: dailyUsage.map(function (x) { return x.messages || 0; }),
            symbolSize: 7,
            lineStyle: { color: '#4096ff', width: 2.5 },
            itemStyle: { color: '#4096ff' },
            areaStyle: { color: 'rgba(64,150,255,.14)' }
          },
          {
            name: 'Token用量',
            type: 'line',
            smooth: true,
            data: dailyUsage.map(function (x) { return x.tokens || 0; }),
            symbolSize: 7,
            lineStyle: { color: '#faad14', width: 2.5 },
            itemStyle: { color: '#faad14' },
            areaStyle: { color: 'rgba(250,173,20,.14)' }
          }
        ]
      });
    }

    /* AI 统计信息条：无数据显示 0 / ¥0.00 */
    function zytFillAiInfo(d) {
      let cost = d && d.cost_estimate !== undefined && d.cost_estimate !== null ? Number(d.cost_estimate) : 0;
      if (isNaN(cost)) cost = 0;
      const model = d && d.model ? d.model : '-';
      el('zyt-ai-info').textContent =
        '当前模型：' + model +
        ' · 累计输入 tokens ' + (d ? (d.tokens_in_total || 0) : 0) +
        ' · 输出 tokens ' + (d ? (d.tokens_out_total || 0) : 0) +
        ' · 预估费用 ¥' + cost.toFixed(2);
    }

    /* 拉取 AI 统计（/api/admin/stat/ai） */
    async function zytLoadAiStat() {
      try {
        const res = await zytRequest('/api/admin/stat/ai');
        console.log('AI统计接口返回', res);
        if (res.code !== 0 || !res.data) {
          zytToast(res.msg || '获取AI统计失败', 'err');
          zytFillAiInfo(null);
          return;
        }
        const d = res.data;
        zytCountUp(el('zyt-num-ai-sessions'), d.session_count || 0);
        zytCountUp(el('zyt-num-ai-messages'), d.ai_message_count || 0);
        zytCountUp(el('zyt-num-ai-tokens'), (d.tokens_in_total || 0) + (d.tokens_out_total || 0));
        zytRenderAiLine(d.daily_usage || []);
        zytFillAiInfo(d);
      } catch (e) {
        // 网络错误已在 zytRequest 中统一提示，信息条兜底为 0
        zytFillAiInfo(null);
      }
    }

    /* 拉取统计数据 */
    async function zytLoadOverview() {
      try {
        const res = await zytRequest('/api/admin/stat/overview');
        console.log('统计接口返回', res);
        if (res.code !== 0 || !res.data) {
          zytToast(res.msg || '获取统计数据失败', 'err');
          return;
        }
        const d = res.data;
        zytCountUp(document.getElementById('zyt-num-users'), d.user_count || 0);
        zytCountUp(document.getElementById('zyt-num-friends'), d.friend_count || 0);
        zytCountUp(document.getElementById('zyt-num-dynamics'), d.dynamic_count || 0);
        zytCountUp(document.getElementById('zyt-num-messages'), d.message_count || 0);
        const user = zytGetUser();
        if (user && user.nickname) document.getElementById('zyt-admin-name').textContent = '管理员：' + user.nickname;
        zytRenderBar(d.group_stats || []);
        zytRenderLine(d.new_users_7d || [], d.new_dynamics_7d || []);
      } catch (e) {
        // 网络错误已在 zytRequest 中统一提示
      }
    }

    /* 窗口 resize 时图表自适应 */
    window.addEventListener('resize', function () {
      if (zytBarChart) zytBarChart.resize();
      if (zytLineChart) zytLineChart.resize();
      if (zytAiChart) zytAiChart.resize();
    });

    /* 退出登录：清 token 回登录页 */
    document.getElementById('zyt-logout').addEventListener('click', function () {
      zytClearToken();
      zytToast('已退出登录', 'ok');
      setTimeout(function () { location.href = 'auth.html'; }, 600);
    });

    zytLoadOverview();
    zytLoadAiStat();
  })();
}
