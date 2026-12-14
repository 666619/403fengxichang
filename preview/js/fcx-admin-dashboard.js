/**
 * 番茄音乐 · 后台仪表盘脚本
 * 文件：js/fcx-admin-dashboard.js   作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：拉取统计接口 → 渲染指标卡 + 4 张 canvas 图表 + 最新上架表格。
 *       所有图表数据均来自接口，不使用任何写死数据或截图。
 */
(function () {
  'use strict';

  var API = window.FCX_API;
  var AD = window.FCX_ADMIN;
  var CHART = window.FCX_CHART;

  function renderCards(cards) {
    var mapping = {
      songs: [cards.songs, ' 首'],
      playlists: [cards.playlists, ' 个'],
      users: [cards.users, ' 人'],
      plays: [cards.plays, ' 次']
    };
    Object.keys(mapping).forEach(function (key) {
      var el = document.querySelector('[data-card="' + key + '"]');
      if (!el) return;
      el.innerHTML = '<span data-count="' + mapping[key][0] + '">0</span>' +
        '<span class="fcx-ad-stat__unit">' + mapping[key][1] + '</span>';
    });
    // 数字滚动动画（并带定时兜底，保证任何环境下都显示最终数字）
    AD.$$('[data-count]').forEach(function (el) {
      var target = Number(el.getAttribute('data-count')) || 0;
      var isBig = target > 100000;
      var start = null;
      var finished = false;
      function paint(value) {
        el.textContent = isBig ? CHART.formatNum(value) : String(value);
      }
      function step(timestamp) {
        if (finished) return;
        if (start === null) start = timestamp;
        var p = Math.min(1, (timestamp - start) / 800);
        paint(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
      setTimeout(function () {
        if (finished) return;
        finished = true;
        paint(target);
      }, 900);
    });
  }

  function renderCharts(data) {
    CHART.bar(document.querySelector('[data-chart="category"]'), data.categoryDist, { color: '#ff6a4d' });
    CHART.line(document.querySelector('[data-chart="trend"]'), data.trend7d, { color: '#ff3c4e' });
    CHART.hbar(document.querySelector('[data-chart="top"]'), data.topSongs, { color: '#ff7a4d' });
    CHART.donut(document.querySelector('[data-chart="roles"]'), data.userRoles, { centerLabel: '用户' });
  }

  function renderLatest(list) {
    var host = document.querySelector('[data-latest]');
    if (!list.length) {
      host.innerHTML = '<div class="fcx-ad-empty">暂无数据</div>';
      return;
    }
    host.innerHTML = '<div class="fcx-ad-table-wrap"><table class="fcx-ad-table"><thead><tr>' +
      '<th>歌曲</th><th>分类</th><th>上架时间</th><th>播放量</th><th>收藏</th></tr></thead><tbody>' +
      list.map(function (song) {
        return '<tr>' +
          '<td><div class="fcx-ad-cell-cover">' +
          '<img src="' + AD.asset(song.cover) + '" alt="">' +
          '<div class="fcx-ad-cell-title"><b>' + AD.esc(song.title) + '</b>' +
          '<span>' + AD.esc(song.artist) + ' · ' + AD.esc(song.album) + '</span></div></div></td>' +
          '<td><span class="fcx-ad-tag">' + AD.esc(song.category) + '</span></td>' +
          '<td class="fcx-ad-num">' + AD.esc(song.createdAt) + '</td>' +
          '<td class="fcx-ad-num">' + CHART.formatNum(song.plays) + '</td>' +
          '<td class="fcx-ad-num">' + CHART.formatNum(song.likes) + '</td>' +
          '</tr>';
      }).join('') + '</tbody></table></div>';
  }

  document.addEventListener('DOMContentLoaded', function () {
    AD.guard().then(function (user) {
      if (!user) return;
      AD.renderShell('dashboard');

      API.get('/api/admin/stat/overview')
        .then(function (data) {
          renderCards(data.cards);
          renderCharts(data);
          renderLatest(data.latestSongs);
        })
        .catch(function (err) {
          AD.toast(err.message);
          document.querySelector('[data-cards]').innerHTML =
            '<div class="fcx-ad-empty">' + AD.esc(err.message) + '</div>';
        });

      // 窗口尺寸变化时重绘图表（canvas 需要按新尺寸重新计算）
      var resizeTimer = null;
      window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
          API.get('/api/admin/stat/overview').then(renderCharts).catch(function () {});
        }, 260);
      });
    });
  });
})();

