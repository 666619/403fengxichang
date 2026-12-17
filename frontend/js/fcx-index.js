/**
 * 番茄音乐 · 首页（音乐频道）脚本
 * 姓名：冯玺成 | 学号：24001010403 | 时间：2026-12-07 | 大模型：DeepSeek-V3
 * 说明：按参考 App「音乐」频道的信息架构渲染：
 *       五宫格功能卡（每日推荐 / 听过的歌 / 分类找歌 / 喜欢的歌 / 排行榜）+ 分类 chips + 歌曲列表。
 *       数据来自 GET /api/home 与 GET /api/songs。
 */
(function () {
  'use strict';

  var F = window.FCX;
  var API = window.FCX_API;
  var PLAYER = window.FCX_PLAYER;

  var home = null;
  var currentCategory = '';

  /* ------------------------------------------------------ 功能卡 */
  function renderCards(data) {
    var daily = data.dailyRecommend || [];
    var first = daily[0];

    if (first) {
      F.$('[data-sub-daily]').textContent = first.title + ' - ' + first.artist;
      F.$('[data-cover-daily]').innerHTML =
        '<img src="' + F.asset(first.cover) + '" alt="' + F.esc(first.title) + '">';
      var big = F.$('.fcx-fcard--big');
      if (big) big.setAttribute('data-song', F.esc(JSON.stringify(first)));
    } else {
      F.$('[data-sub-daily]').textContent = '每天为你挑 6 首好歌';
    }

    var newest = (data.newest || [])[0];
    if (newest) F.$('[data-sub-history]').textContent = newest.title + ' - ' + newest.artist;

    F.$('[data-sub-category]').textContent = (data.categories || []).length + ' 种风格可筛选';

    var rank = (data.ranking || [])[0];
    if (rank) F.$('[data-sub-rank]').textContent = rank.title + ' - ' + rank.artist;

    F.$('[data-sub-fav]').textContent = '我的收藏';
  }

  /* ------------------------------------------------------ 分类 chips */
  function renderCategories(categories) {
    var host = F.$('[data-categories]');
    host.innerHTML = '<span class="fcx-chip' + (currentCategory ? '' : ' is-active') + '" data-category="">推荐</span>' +
      categories.map(function (cat) {
        return '<span class="fcx-chip' + (currentCategory === cat.name ? ' is-active' : '') +
          '" data-category="' + F.esc(cat.name) + '">' + F.esc(cat.name) +
          ' <em style="opacity:.6;font-size:11px">' + cat.count + '</em></span>';
      }).join('');
  }

  /* ------------------------------------------------------ 歌曲列表 */
  function renderSongs(list) {
    var host = F.$('[data-home-list]');
    if (!list.length) {
      host.innerHTML = '<div class="fcx-empty"><img src="images/empty.svg" alt="空"><span>该分类下暂无歌曲</span></div>';
      return;
    }
    host.innerHTML = list.map(function (song) {
      return '<a class="fcx-song fcx-song--lg" href="player.html?id=' + song.id + '" data-song-id="' + song.id + '" data-song=\'' +
        F.esc(JSON.stringify(song)) + '\'>' +
        '<span class="fcx-song__cover"><img src="' + F.asset(song.cover) + '" alt="' + F.esc(song.title) + '"></span>' +
        '<span class="fcx-song__body">' +
        '<span class="fcx-song__name fcx-ellipsis">' + F.esc(song.title) + '</span>' +
        '<span class="fcx-song__sub">' +
        '<span class="fcx-label">' + F.fmtCount(song.plays) + ' 次播放</span>' +
        '<span class="fcx-ellipsis">' + F.esc(song.artist) + '</span>' +
        '</span></span>' +
        '<span class="fcx-song__act" data-act="play">' + F.icon('play', 'fcx-icon--sm') + '</span>' +
        '</a>';
    }).join('');
  }

  function loadSongs(category) {
    var host = F.$('[data-home-list]');
    host.innerHTML = F.skeletonRows(4);
    API.get('/api/songs', { page: 1, size: 12, category: category || '', sort: 'hot' })
      .then(function (data) {
        renderSongs(data.list);
      })
      .catch(function (err) {
        host.innerHTML = '<div class="fcx-empty"><img src="images/empty.svg" alt="空"><span>' +
          F.esc(err.message) + '</span></div>';
      });
  }

  /* ------------------------------------------------------ 迷你播放条 */
  function showMiniWhenIdle() {
    var mini = F.$('[data-fcx-mini]');
    if (!mini || PLAYER.queue().length) return;
    var first = (home && home.dailyRecommend && home.dailyRecommend[0]) || (home && home.ranking && home.ranking[0]);
    if (!first) return;
    PLAYER.addToQueue(first);
    mini.classList.remove('is-hidden');
    var nameEl = mini.querySelector('[data-fcx-mini-name]');
    var subEl = mini.querySelector('[data-fcx-mini-sub]');
    var coverEl = mini.querySelector('[data-fcx-mini-cover]');
    if (nameEl) nameEl.textContent = first.title;
    if (subEl) subEl.textContent = first.artist;
    if (coverEl) coverEl.src = F.asset(first.cover);
  }

  /* ------------------------------------------------------ 绑定 */
  function bind() {
    // 分类 chips 筛选
    F.$('[data-categories]').addEventListener('click', function (event) {
      var chip = event.target.closest('[data-category]');
      if (!chip) return;
      currentCategory = chip.getAttribute('data-category');
      renderCategories((home && home.categories) || []);
      loadSongs(currentCategory);
    });

    // 点击歌曲行内播放按钮
    document.addEventListener('click', function (event) {
      var act = event.target.closest('[data-act="play"]');
      if (!act) return;
      event.preventDefault();
      event.stopPropagation();
      var holder = act.closest('[data-song]');
      if (holder) PLAYER.play(JSON.parse(holder.getAttribute('data-song')));
    });

    // 频道切换
    F.$('[data-channels]').addEventListener('click', function (event) {
      var locked = event.target.closest('[data-locked]');
      if (!locked) return;
      event.preventDefault();
      F.toast('「' + locked.getAttribute('data-locked') + '」频道为演示项目未开放内容');
    });

    // 识曲 / 分类
    var shazam = F.$('[data-act="shazam"]');
    if (shazam) shazam.addEventListener('click', function () {
      F.toast('识曲：演示项目未接入麦克风识别');
    });
    var category = F.$('[data-act="category"]');
    if (category) category.addEventListener('click', function () {
      location.href = 'discover.html';
    });

    // 每日推荐：播放热歌队列
    var dailyCard = F.$('[data-act="play-daily"]');
    if (dailyCard) dailyCard.addEventListener('click', function (event) {
      event.preventDefault();
      var daily = (home && home.dailyRecommend) || [];
      if (!daily.length) return F.toast('暂无推荐歌曲');
      PLAYER.playAt(daily, 0);
      F.toast('开始播放每日推荐：' + daily[0].title);
    });
  }

  /* ------------------------------------------------------ 启动 */
  document.addEventListener('DOMContentLoaded', function () {
    F.renderTabbar('home');
    PLAYER.init();
    bind();
    loadSongs('');

    API.get('/api/home').then(function (data) {
      home = data;
      renderCards(data);
      renderCategories(data.categories || []);
      showMiniWhenIdle();
      F.store('last_visit', { at: new Date().toISOString(), songs: data.stats.songs });
    }).catch(function (err) {
      F.toast(err.message);
    });
  });
})();
