/**
 * 番茄音乐 · 首页脚本
 * 文件：js/fcx-index.js      作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：负责焦点轮播（自动播放 + 指示点 + 手势滑动）、分类快捷入口、
 *       每日推荐横滑、精选歌单、热歌榜与新歌首发的数据渲染。
 */
(function () {
  'use strict';

  var F = window.FCX;
  var API = window.FCX_API;
  var PLAYER = window.FCX_PLAYER;

  var carousel = {
    index: 0,
    count: 0,
    timer: null,
    banners: []
  };

  /* ----------------------------------------------------------- 轮播图 */
  function renderCarousel(banners) {
    var track = F.$('[data-carousel-track]');
    var dots = F.$('[data-carousel-dots]');
    if (!track || !banners.length) return;

    carousel.banners = banners;
    carousel.count = banners.length;
    track.innerHTML = banners.map(function (item) {
      return '<a class="fcx-carousel__slide" href="' + F.esc(item.link) + '">' +
        '<img src="' + F.asset(item.image) + '" alt="' + F.esc(item.title) + '">' +
        '<span class="fcx-carousel__cap">' +
        '<b>' + F.esc(item.title) + '</b>' +
        '<span>' + F.esc(item.subtitle) + '</span>' +
        '</span></a>';
    }).join('');
    dots.innerHTML = banners.map(function (item, i) {
      return '<i class="fcx-carousel__dot' + (i === 0 ? ' is-active' : '') + '" data-dot="' + i + '"></i>';
    }).join('');

    dots.addEventListener('click', function (event) {
      var dot = event.target.closest('[data-dot]');
      if (!dot) return;
      goTo(Number(dot.getAttribute('data-dot')));
      restart();
    });

    // 手势滑动切换
    var startX = 0;
    var startY = 0;
    var moved = false;
    track.addEventListener('touchstart', function (event) {
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
      moved = false;
      stop();
    }, { passive: true });
    track.addEventListener('touchmove', function (event) {
      var dx = Math.abs(event.touches[0].clientX - startX);
      var dy = Math.abs(event.touches[0].clientY - startY);
      if (dx > 12 && dx > dy) moved = true;
    }, { passive: true });
    track.addEventListener('touchend', function (event) {
      var dx = event.changedTouches[0].clientX - startX;
      if (moved && Math.abs(dx) > 36) goTo(carousel.index + (dx < 0 ? 1 : -1));
      restart();
    });

    start();
  }

  function goTo(index) {
    var track = F.$('[data-carousel-track]');
    var dots = F.$$('[data-carousel-dots] [data-dot]');
    carousel.index = (index + carousel.count) % carousel.count;
    track.style.transform = 'translateX(' + (-carousel.index * 100) + '%)';
    dots.forEach(function (dot, i) { dot.classList.toggle('is-active', i === carousel.index); });
  }

  function start() {
    stop();
    carousel.timer = setInterval(function () { goTo(carousel.index + 1); }, 3600);
  }

  function stop() {
    if (carousel.timer) clearInterval(carousel.timer);
    carousel.timer = null;
  }

  function restart() { start(); }

  /* -------------------------------------------------------- 分类入口 */
  function renderCategories(categories) {
    var host = F.$('[data-categories]');
    host.innerHTML = '<a class="fcx-chip is-active" href="discover.html">全部</a>' +
      categories.map(function (cat) {
        return '<a class="fcx-chip" href="discover.html?category=' + encodeURIComponent(cat.name) + '">' +
          F.esc(cat.name) + ' <em style="opacity:.6;font-size:11px">' + cat.count + '</em></a>';
      }).join('');
  }

  /* ---------------------------------------------------------- 卡片 */
  function coverCard(song) {
    return '<a class="fcx-cover-card" href="player.html?id=' + song.id + '" data-song-id="' + song.id + '" data-song=\'' +
      F.esc(JSON.stringify(song)) + '\'>' +
      '<span class="fcx-cover-card__img">' +
      '<img src="' + F.asset(song.cover) + '" alt="' + F.esc(song.title) + '">' +
      '<span class="fcx-cover-card__play" data-act="play">' +
      F.icon('play', 'fcx-icon--sm') + '</span></span>' +
      '<span class="fcx-cover-card__name">' + F.esc(song.title) + '</span>' +
      '<span class="fcx-cover-card__desc">' + F.esc(song.artist) + '</span>' +
      '</a>';
  }

  function renderDaily(songs) {
    F.$('[data-daily]').innerHTML = songs.map(coverCard).join('');
  }

  function renderNewest(songs) {
    F.$('[data-newest]').innerHTML = songs.map(coverCard).join('');
  }

  function renderPlaylists(list) {
    F.$('[data-playlists]').innerHTML = list.map(function (item) {
      return '<a class="fcx-bigcard" href="playlist.html?id=' + item.id + '">' +
        '<span class="fcx-bigcard__img"><img src="' + F.asset(item.cover) + '" alt="' + F.esc(item.name) + '"></span>' +
        '<span class="fcx-bigcard__body">' +
        '<span class="fcx-bigcard__title fcx-ellipsis">' + F.esc(item.name) + '</span>' +
        '<span class="fcx-bigcard__desc fcx-clamp-2">' + F.esc(item.description) + '</span>' +
        '<span class="fcx-bigcard__meta">' +
        '<span class="fcx-label">' + F.esc(item.category) + '</span>' +
        '<span>' + item.songCount + ' 首</span>' +
        '<span>·</span>' +
        '<span>' + F.fmtCount(item.plays) + ' 次播放</span>' +
        '</span></span></a>';
    }).join('');
  }

  function renderRanking(songs) {
    F.$('[data-ranking]').innerHTML = songs.map(function (song, i) {
      return F.songRowHtml(song, { index: i });
    }).join('');
  }

  /* --------------------------------------------------------- 交互绑定 */
  function bindPlayEvents(queue) {
    document.addEventListener('click', function (event) {
      var act = event.target.closest('[data-act="play"]');
      if (!act) return;
      event.preventDefault();
      event.stopPropagation();
      var holder = act.closest('[data-song]');
      var song = holder ? JSON.parse(holder.getAttribute('data-song')) : null;
      if (!song) return;
      PLAYER.play(song, queue && queue.length ? queue : [song]);
    });
  }

  /* ------------------------------------------------------------- 启动 */
  function boot() {
    F.renderTabbar('home');
    PLAYER.init();

    F.$('[data-act="msg"]').addEventListener('click', function () {
      F.toast('暂无新消息，去听听今日推荐吧');
    });

    API.get('/api/home').then(function (data) {
      renderCarousel(data.banners);
      renderCategories(data.categories);
      renderDaily(data.dailyRecommend);
      renderPlaylists(data.playlists);
      renderRanking(data.ranking);
      renderNewest(data.newest);
      bindPlayEvents(data.ranking);
      F.initReveal();

      // 记录本次访问，供「我的」页面读取（本地存储效果）
      F.store('last_visit', { at: new Date().toISOString(), songs: data.stats.songs });
    }).catch(function (err) {
      F.toast(err.message);
      var host = F.$('[data-ranking]');
      if (host) {
        host.innerHTML = '<div class="fcx-empty"><img src="images/empty.svg" alt="空状态">' +
          '<span>' + F.esc(err.message) + '</span></div>';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
