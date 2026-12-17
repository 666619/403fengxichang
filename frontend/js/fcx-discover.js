/**
 * 番茄音乐 · 发现音乐（列表页）脚本
 * 文件：js/fcx-discover.js   作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：tab 选项卡、分类 chips 筛选、分页、URL 参数同步四块交互。
 */
(function () {
  'use strict';

  var F = window.FCX;
  var API = window.FCX_API;
  var PLAYER = window.FCX_PLAYER;
  var PAGE_SIZE = 6;

  var state = {
    tab: 'song',
    category: '',
    page: 1,
    categories: [],
    cache: {}
  };

  /* --------------------------------------------------------- URL 同步 */
  function readUrl() {
    var params = new URLSearchParams(location.search);
    var tab = params.get('tab');
    state.tab = ['song', 'new', 'playlist'].indexOf(tab) >= 0 ? tab : 'song';
    state.category = params.get('category') || '';
    state.page = Math.max(1, Number(params.get('page') || 1));
  }

  function writeUrl() {
    var params = new URLSearchParams();
    if (state.tab !== 'song') params.set('tab', state.tab);
    if (state.category) params.set('category', state.category);
    if (state.page > 1) params.set('page', String(state.page));
    var search = params.toString();
    history.replaceState(null, '', location.pathname + (search ? '?' + search : ''));
  }

  /* ------------------------------------------------------------ 渲染 */
  function renderTabs() {
    F.$$('[data-tabs] .fcx-tab').forEach(function (tab) {
      tab.classList.toggle('is-active', tab.getAttribute('data-tab') === state.tab);
    });
    F.$$('[data-panel]').forEach(function (panel) {
      panel.classList.toggle('fcx-hide', panel.getAttribute('data-panel') !== state.tab);
    });
    // 歌单 tab 不显示分类 chips
    F.$('[data-categories]').classList.toggle('fcx-hide', state.tab === 'playlist');
  }

  function renderCategories() {
    var host = F.$('[data-categories]');
    host.innerHTML = '<span class="fcx-chip' + (state.category ? '' : ' is-active') + '" data-category="">全部</span>' +
      state.categories.map(function (cat) {
        return '<span class="fcx-chip' + (state.category === cat.name ? ' is-active' : '') +
          '" data-category="' + F.esc(cat.name) + '">' + F.esc(cat.name) +
          ' <em style="opacity:.6;font-size:11px">' + cat.count + '</em></span>';
      }).join('');
  }

  function pagerHtml(total) {
    var pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    var html = '<button type="button" class="fcx-pager__btn" data-page="' + (state.page - 1) + '"' +
      (state.page <= 1 ? ' disabled' : '') + '>上一页</button>';
    for (var i = 1; i <= pages; i++) {
      if (pages > 7 && i > 3 && i < pages - 1 && Math.abs(i - state.page) > 1) {
        if (i === 4) html += '<span class="fcx-muted fcx-small">…</span>';
        continue;
      }
      html += '<button type="button" class="fcx-pager__btn' + (i === state.page ? ' is-active' : '') +
        '" data-page="' + i + '">' + i + '</button>';
    }
    html += '<button type="button" class="fcx-pager__btn" data-page="' + (state.page + 1) + '"' +
      (state.page >= pages ? ' disabled' : '') + '>下一页</button>';
    return html;
  }

  function renderSongs(list, host, pagerHost, total) {
    if (!list.length) {
      host.innerHTML = '<div class="fcx-empty"><img src="images/empty.svg" alt="空"><span>该分类下暂无歌曲</span></div>';
      pagerHost.innerHTML = '';
      return;
    }
    host.innerHTML = list.map(function (song, i) {
      return F.songRowHtml(song, { index: (state.page - 1) * PAGE_SIZE + i });
    }).join('');
    pagerHost.innerHTML = pagerHtml(total);
  }

  function renderPlaylists(list, total) {
    var host = F.$('[data-playlist-list]');
    host.innerHTML = list.map(function (item) {
      return '<a class="fcx-bigcard" href="playlist.html?id=' + item.id + '">' +
        '<div class="fcx-bigcard__img"><img src="' + F.asset(item.cover) + '" alt="' + F.esc(item.name) + '"></div>' +
        '<div class="fcx-bigcard__body">' +
        '<div class="fcx-bigcard__title fcx-ellipsis">' + F.esc(item.name) + '</div>' +
        '<div class="fcx-bigcard__desc fcx-clamp-2">' + F.esc(item.description) + '</div>' +
        '<div class="fcx-bigcard__meta">' +
        '<span class="fcx-label">' + F.esc(item.category) + '</span>' +
        '<span>' + item.songCount + ' 首</span><span>·</span>' +
        '<span>' + F.fmtCount(item.plays) + ' 次播放</span>' +
        '</div></div></a>';
    }).join('');
    F.$('[data-playlist-pager]').innerHTML = pagerHtml(total);
  }

  /* ------------------------------------------------------------ 加载 */
  function loadSongs(sort, hostSel, pagerSel) {
    var host = F.$(hostSel);
    var pagerHost = F.$(pagerSel);
    host.innerHTML = F.skeletonRows(4);
    pagerHost.innerHTML = '';
    API.get('/api/songs', { page: state.page, size: PAGE_SIZE, category: state.category, sort: sort })
      .then(function (data) {
        renderSongs(data.list, host, pagerHost, data.total);
        F.$('[data-tip]').textContent = '共收录 ' + data.total + ' 首歌曲 · 当前第 ' + data.page + ' 页';
      })
      .catch(function (err) {
        host.innerHTML = '<div class="fcx-empty"><img src="images/empty.svg" alt="空"><span>' + F.esc(err.message) + '</span></div>';
      });
  }

  function loadPlaylists() {
    var host = F.$('[data-playlist-list]');
    host.innerHTML = '<div class="fcx-bigcard"><div class="fcx-bigcard__img fcx-skeleton"></div><div class="fcx-bigcard__body"><div class="fcx-skeleton" style="height:14px;width:70%"></div></div></div>';
    API.get('/api/playlists', { page: state.page, size: 4, category: state.category })
      .then(function (data) {
        // 歌单数量少时不按分类过滤，避免出现空列表
        if (!data.list.length && state.category) {
          state.category = '';
          renderCategories();
          return API.get('/api/playlists', { page: state.page, size: 4 });
        }
        return data;
      })
      .then(function (data) {
        renderPlaylists(data.list, data.total);
        F.$('[data-tip]').textContent = '共 ' + data.total + ' 个精选歌单 · 数据来自后端接口';
      })
      .catch(function (err) {
        host.innerHTML = '<div class="fcx-empty"><img src="images/empty.svg" alt="空"><span>' + F.esc(err.message) + '</span></div>';
      });
  }

  function refresh() {
    renderTabs();
    writeUrl();
    if (state.tab === 'song') loadSongs('hot', '[data-song-list]', '[data-song-pager]');
    else if (state.tab === 'new') loadSongs('new', '[data-new-list]', '[data-new-pager]');
    else loadPlaylists();
  }

  /* ------------------------------------------------------------ 绑定 */
  function bind() {
    F.$$('[data-tabs] .fcx-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        var next = tab.getAttribute('data-tab');
        if (next === state.tab) return;
        state.tab = next;
        state.page = 1;
        refresh();
      });
    });

    F.$('[data-categories]').addEventListener('click', function (event) {
      var chip = event.target.closest('[data-category]');
      if (!chip) return;
      state.category = chip.getAttribute('data-category');
      state.page = 1;
      renderCategories();
      writeUrl();
      if (state.tab === 'playlist') loadPlaylists();
      else loadSongs(state.tab === 'new' ? 'new' : 'hot',
        state.tab === 'new' ? '[data-new-list]' : '[data-song-list]',
        state.tab === 'new' ? '[data-new-pager]' : '[data-song-pager]');
    });

    document.addEventListener('click', function (event) {
      // 分页
      var pageBtn = event.target.closest('[data-page]');
      if (pageBtn) {
        event.preventDefault();
        state.page = Math.max(1, Number(pageBtn.getAttribute('data-page')));
        refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      // 列表内直接播放
      var act = event.target.closest('[data-act="play"]');
      if (act) {
        event.preventDefault();
        event.stopPropagation();
        var holder = act.closest('[data-song]');
        if (holder) PLAYER.play(JSON.parse(holder.getAttribute('data-song')));
      }
    });

    F.$('[data-act="refresh"]').addEventListener('click', function () {
      F.toast('已刷新列表');
      refresh();
    });
  }


  /* ------------------------------------------------------------ 焦点轮播 */
  var slide = { index: 0, count: 0, timer: null };

  function goSlide(index) {
    var track = F.$('[data-carousel-track]');
    var dots = F.$$('[data-carousel-dots] [data-dot]');
    if (!track || !slide.count) return;
    slide.index = (index + slide.count) % slide.count;
    track.style.transform = 'translateX(' + (-slide.index * 100) + '%)';
    dots.forEach(function (dot, i) { dot.classList.toggle('is-active', i === slide.index); });
  }

  function stopSlide() {
    if (slide.timer) clearInterval(slide.timer);
    slide.timer = null;
  }

  function restartSlide() {
    stopSlide();
    slide.timer = setInterval(function () { goSlide(slide.index + 1); }, 3600);
  }

  function initCarousel() {
    var track = F.$('[data-carousel-track]');
    var dots = F.$('[data-carousel-dots]');
    if (!track || !dots) return;

    API.get('/api/banners').then(function (banners) {
      if (!banners || !banners.length) return;
      slide.count = banners.length;
      track.innerHTML = banners.map(function (item) {
        return '<a class="fcx-carousel__slide" href="' + F.esc(item.link) + '">' +
          '<img src="' + F.asset(item.image) + '" alt="' + F.esc(item.title) + '">' +
          '<span class="fcx-carousel__cap"><b>' + F.esc(item.title) + '</b>' +
          '<span>' + F.esc(item.subtitle) + '</span></span></a>';
      }).join('');
      dots.innerHTML = banners.map(function (item, i) {
        return '<i class="fcx-carousel__dot' + (i === 0 ? ' is-active' : '') + '" data-dot="' + i + '"></i>';
      }).join('');
      goSlide(0);

      dots.addEventListener('click', function (event) {
        var dot = event.target.closest('[data-dot]');
        if (!dot) return;
        goSlide(Number(dot.getAttribute('data-dot')));
        restartSlide();
      });

      var startX = 0;
      var moved = false;
      track.addEventListener('touchstart', function (event) {
        startX = event.touches[0].clientX;
        moved = false;
        stopSlide();
      }, { passive: true });
      track.addEventListener('touchmove', function (event) {
        if (Math.abs(event.touches[0].clientX - startX) > 12) moved = true;
      }, { passive: true });
      track.addEventListener('touchend', function (event) {
        var dx = event.changedTouches[0].clientX - startX;
        if (moved && Math.abs(dx) > 36) goSlide(slide.index + (dx < 0 ? 1 : -1));
        restartSlide();
      });

      restartSlide();
    }).catch(function () { /* 轮播加载失败不影响列表 */ });
  }

  /* ------------------------------------------------------------ 启动 */
  document.addEventListener('DOMContentLoaded', function () {
    F.renderTabbar('discover');
    PLAYER.init();
    initCarousel();
    readUrl();
    bind();
    API.get('/api/categories').then(function (list) {
      state.categories = list;
      renderCategories();
    });
    refresh();
  });
})();
