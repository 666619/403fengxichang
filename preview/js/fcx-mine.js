/**
 * 番茄音乐 · 个人中心脚本
 * 文件：js/fcx-mine.js       作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：登录态判断、用户信息与收藏/历史列表渲染、tab 切换、退出登录与本地缓存清理。
 */
(function () {
  'use strict';

  var F = window.FCX;
  var API = window.FCX_API;
  var PLAYER = window.FCX_PLAYER;

  var favList = [];
  var historyList = [];

  function cacheSizeText() {
    var total = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        total += (localStorage.getItem(key) || '').length + String(key).length;
      }
    } catch (e) { /* ignore */ }
    return total > 1024 ? (total / 1024).toFixed(1) + ' KB' : total + ' B';
  }

  function renderGuest() {
    F.$('[data-nickname]').textContent = '未登录';
    F.$('[data-username]').textContent = '登录后同步收藏与播放记录';
    F.$('[data-avatar]').src = 'images/avatars/a1.svg';
    F.$('[data-guest]').classList.remove('fcx-hide');
    F.$('[data-lists]').classList.add('fcx-hide');
    F.$('[data-act="logout"]').classList.add('fcx-hide');
  }

  function renderUser(user) {
    F.$('[data-nickname]').innerHTML = F.esc(user.nickname) +
      (user.vip ? '<span class="fcx-profile__vip"><svg class="fcx-icon"><use href="images/feng-icons.svg#fcx-i-crown"></use></svg>VIP</span>' : '');
    F.$('[data-username]').textContent = '@' + user.username + (user.role === 'admin' ? ' · 管理员' : '');
    F.$('[data-avatar]').src = F.asset(user.avatar);
    F.$('[data-stat-fav]').textContent = user.favoriteCount || 0;
    F.$('[data-stat-history]').textContent = user.historyCount || 0;
    F.$('[data-guest]').classList.add('fcx-hide');
    F.$('[data-lists]').classList.remove('fcx-hide');
    F.$('[data-act="logout"]').classList.remove('fcx-hide');
  }

  function renderList(host, list, emptyText) {
    if (!list.length) {
      host.innerHTML = '<div class="fcx-empty"><img src="images/empty.svg" alt="空"><span>' + emptyText + '</span>' +
        '<a class="fcx-btn fcx-btn--ghost fcx-btn--sm" href="discover.html">去发现音乐</a></div>';
      return;
    }
    host.innerHTML = list.map(function (song, i) {
      return F.songRowHtml(song, { index: i });
    }).join('');
  }

  function loadLists() {
    var favHost = F.$('[data-panel="fav"]');
    var hisHost = F.$('[data-panel="history"]');
    favHost.innerHTML = F.skeletonRows(3);
    hisHost.innerHTML = F.skeletonRows(3);

    API.get('/api/user/favorites').then(function (data) {
      favList = data.list;
      renderList(favHost, favList, '还没有喜欢的歌曲，去收藏几首吧');
    }).catch(function (err) {
      favHost.innerHTML = '<div class="fcx-empty"><img src="images/empty.svg" alt="空"><span>' + F.esc(err.message) + '</span></div>';
    });

    API.get('/api/user/history').then(function (data) {
      historyList = data.list;
      renderList(hisHost, historyList, '暂无播放记录');
    }).catch(function (err) {
      hisHost.innerHTML = '<div class="fcx-empty"><img src="images/empty.svg" alt="空"><span>' + F.esc(err.message) + '</span></div>';
    });

    // 收藏歌单数量同样取自接口，不写死
    API.get('/api/playlists', { page: 1, size: 1 }).then(function (data) {
      F.$('[data-stat-playlist]').textContent = data.total;
    }).catch(function () { /* 忽略 */ });
  }

  function bind() {
    F.$$('[data-tabs] .fcx-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        var key = tab.getAttribute('data-tab');
        F.$$('[data-tabs] .fcx-tab').forEach(function (item) {
          item.classList.toggle('is-active', item === tab);
        });
        F.$$('[data-panel]').forEach(function (panel) {
          panel.classList.toggle('fcx-hide', panel.getAttribute('data-panel') !== key);
        });
      });
    });

    F.$$('[data-goto]').forEach(function (link) {
      link.addEventListener('click', function () {
        var key = link.getAttribute('data-goto');
        var tab = F.$('[data-tabs] .fcx-tab[data-tab="' + key + '"]');
        if (tab) tab.click();
      });
    });

    F.$('[data-act="logout"]').addEventListener('click', function () {
      F.confirm({ title: '退出登录', text: '退出后本机将清除登录状态，收藏与历史仍保存在服务器。', okText: '退出' })
        .then(function (yes) {
          if (!yes) return;
          API.post('/api/auth/logout', {}, { silent: true }).finally(function () {
            API.clearAuth();
            F.toast('已退出登录');
            setTimeout(function () { location.reload(); }, 600);
          });
        });
    });

    F.$('[data-act="clear-cache"]').addEventListener('click', function () {
      F.confirm({ title: '清除本地缓存', text: '将清除搜索历史、播放记忆等本地数据（不会影响服务器上的收藏）。', okText: '清除' })
        .then(function (yes) {
          if (!yes) return;
          try {
            var keep = ['fcx_token', 'fcx_user'];
            var keys = [];
            for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
            keys.forEach(function (key) {
              if (keep.indexOf(key) < 0) localStorage.removeItem(key);
            });
          } catch (e) { /* ignore */ }
          F.$('[data-cache-size]').textContent = cacheSizeText();
          F.toast('本地缓存已清除');
        });
    });

    F.$('[data-act="settings"]').addEventListener('click', function () {
      F.toast('演示版本暂未开放更多设置');
    });

    document.addEventListener('click', function (event) {
      var act = event.target.closest('[data-act="play"]');
      if (!act) return;
      event.preventDefault();
      event.stopPropagation();
      var holder = act.closest('[data-song]');
      if (!holder) return;
      var song = JSON.parse(holder.getAttribute('data-song'));
      var queue = F.$('[data-panel="fav"]').contains(holder) ? favList : historyList;
      PLAYER.play(song, queue.length ? queue : [song]);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    F.renderTabbar('mine');
    PLAYER.init();
    bind();
    F.$('[data-cache-size]').textContent = cacheSizeText();

    if (!API.isLogin()) {
      renderGuest();
      return;
    }
    API.get('/api/auth/me')
      .then(function (user) {
        renderUser(user);
        loadLists();
      })
      .catch(function () {
        renderGuest();
      });
  });
})();
