/**
 * 番茄音乐 · 搜索页脚本
 * 文件：js/fcx-search.js     作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：输入防抖搜索（搜索过滤）、回车提交、搜索历史本地存储（localStorage）、
 *       关键词高亮、结果为空状态。
 */
(function () {
  'use strict';

  var F = window.FCX;
  var API = window.FCX_API;
  var PLAYER = window.FCX_PLAYER;
  var HISTORY_KEY = 'search_history';
  var MAX_HISTORY = 10;

  var input = null;
  var keyword = '';

  /* ------------------------------------------------------- 搜索历史 */
  function getHistory() {
    return F.store(HISTORY_KEY) || [];
  }

  function addHistory(word) {
    var list = getHistory().filter(function (item) { return item !== word; });
    list.unshift(word);
    F.store(HISTORY_KEY, list.slice(0, MAX_HISTORY));
    renderHistory();
  }

  function renderHistory() {
    var list = getHistory();
    var wrap = F.$('[data-history-wrap]');
    var host = F.$('[data-history]');
    wrap.classList.toggle('fcx-hide', !list.length);
    host.innerHTML = list.map(function (item) {
      return '<span class="fcx-tagcloud__item" data-word="' + F.esc(item) + '">' +
        '<svg class="fcx-icon"><use href="images/feng-icons.svg#fcx-i-clock"></use></svg>' +
        F.esc(item) + '</span>';
    }).join('');
  }

  /* ------------------------------------------------------------ 渲染 */
  function highlight(text) {
    if (!keyword) return F.esc(text);
    var safe = F.esc(text);
    return safe.replace(new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), function (match) {
      return '<em style="color:#ff3c4e;font-style:normal">' + match + '</em>';
    });
  }

  function renderResult(data) {
    var resultWrap = F.$('[data-result]');
    var defaultWrap = F.$('[data-default]');
    resultWrap.classList.remove('fcx-hide');
    defaultWrap.classList.add('fcx-hide');
    F.$('[data-total]').textContent = data.total;

    if (!data.songs.length) {
      F.$('[data-songs]').innerHTML = '<div class="fcx-empty"><img src="images/empty.svg" alt="空">' +
        '<span>没有找到与「' + F.esc(data.kw) + '」相关的歌曲</span>' +
        '<span style="font-size:11px">换个关键词试试，比如「晚风」「古风」</span></div>';
    } else {
      F.$('[data-songs]').innerHTML = data.songs.map(function (song, i) {
        return F.songRowHtml(song, { index: i }).replace(
          '<span class="fcx-song__name fcx-ellipsis">' + F.esc(song.title) + '</span>',
          '<span class="fcx-song__name fcx-ellipsis">' + highlight(song.title) + '</span>'
        );
      }).join('');
    }

    F.$('[data-playlist-wrap]').classList.toggle('fcx-hide', !data.playlists.length);
    F.$('[data-playlists]').innerHTML = data.playlists.map(function (item) {
      return '<a class="fcx-bigcard" href="playlist.html?id=' + item.id + '">' +
        '<div class="fcx-bigcard__img"><img src="' + F.asset(item.cover) + '" alt="' + F.esc(item.name) + '"></div>' +
        '<div class="fcx-bigcard__body">' +
        '<div class="fcx-bigcard__title fcx-ellipsis">' + highlight(item.name) + '</div>' +
        '<div class="fcx-bigcard__desc fcx-clamp-2">' + highlight(item.description) + '</div>' +
        '<div class="fcx-bigcard__meta"><span>' + item.songCount + ' 首</span></div>' +
        '</div></a>';
    }).join('');
  }

  /* ------------------------------------------------------------ 搜索 */
  function doSearch(word, remember) {
    keyword = String(word || '').trim();
    if (!keyword) {
      F.$('[data-result]').classList.add('fcx-hide');
      F.$('[data-default]').classList.remove('fcx-hide');
      return;
    }
    if (remember !== false) addHistory(keyword);
    F.$('[data-songs]').innerHTML = F.skeletonRows(3);
    F.$('[data-result]').classList.remove('fcx-hide');
    F.$('[data-default]').classList.add('fcx-hide');

    var params = new URLSearchParams();
    params.set('kw', keyword);
    history.replaceState(null, '', location.pathname + '?' + params.toString());

    API.get('/api/search', { kw: keyword, page: 1, size: 20 })
      .then(renderResult)
      .catch(function (err) {
        F.$('[data-songs]').innerHTML = '<div class="fcx-empty"><img src="images/empty.svg" alt="空"><span>' +
          F.esc(err.message) + '</span></div>';
      });
  }

  /* ------------------------------------------------------------ 绑定 */
  function bind() {
    input = F.$('[data-input]');
    var bar = F.$('[data-searchbar]');

    var debounced = F.debounce(function () {
      var value = input.value.trim();
      if (!value) {
        doSearch('');
        return;
      }
      doSearch(value, false);
    }, 380);

    input.addEventListener('input', function () {
      bar.classList.toggle('has-value', !!input.value);
      debounced();
    });

    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        input.blur();
        doSearch(input.value, true);
      }
    });

    F.$('[data-clear]').addEventListener('click', function () {
      input.value = '';
      bar.classList.remove('has-value');
      doSearch('');
      input.focus();
    });

    F.$('[data-act="submit"]').addEventListener('click', function () {
      doSearch(input.value, true);
    });

    F.$('[data-act="clear-history"]').addEventListener('click', function () {
      F.store(HISTORY_KEY, []);
      renderHistory();
      F.toast('搜索历史已清空');
    });

    document.addEventListener('click', function (event) {
      var wordEl = event.target.closest('[data-word]');
      if (wordEl) {
        input.value = wordEl.getAttribute('data-word');
        F.$('[data-searchbar]').classList.add('has-value');
        doSearch(input.value, true);
        return;
      }
      var act = event.target.closest('[data-act="play"]');
      if (act) {
        event.preventDefault();
        event.stopPropagation();
        var holder = act.closest('[data-song]');
        if (holder) PLAYER.play(JSON.parse(holder.getAttribute('data-song')));
      }
    });
  }

  /* ------------------------------------------------------------ 启动 */
  document.addEventListener('DOMContentLoaded', function () {
    PLAYER.init();
    bind();
    renderHistory();

    var preset = new URLSearchParams(location.search).get('kw');
    API.get('/api/search', { kw: '', page: 1, size: 1 }).then(function (data) {
      F.$('[data-hot]').innerHTML = (data.hotWords || []).map(function (word, i) {
        return '<span class="fcx-tagcloud__item" data-word="' + F.esc(word) + '">' +
          '<em style="color:' + (i < 3 ? '#ff3c4e' : '#b0b4bd') + ';margin-right:5px;font-weight:700">' +
          (i + 1) + '</em>' + F.esc(word) + '</span>';
      }).join('');
    });

    if (preset) {
      input.value = preset;
      F.$('[data-searchbar]').classList.add('has-value');
      doSearch(preset, false);
    } else {
      input.focus();
    }
  });
})();
