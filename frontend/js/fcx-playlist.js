/**
 * 番茄音乐 · 歌单详情页脚本
 * 文件：js/fcx-playlist.js   作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：从 location.search 解析 id → 调用 /api/playlists/:id 渲染歌单详情，
 *       并实现「播放全部」「收藏」「分享」等交互。
 */
(function () {
  'use strict';

  var F = window.FCX;
  var API = window.FCX_API;
  var PLAYER = window.FCX_PLAYER;
  var songs = [];
  var playlist = null;

  function id() {
    var value = new URLSearchParams(location.search).get('id');
    return value ? Number(value) : 1;
  }

  function renderHead(data) {
    playlist = data.playlist;
    songs = data.songs;

    document.title = data.playlist.name + ' · 番茄音乐';
    F.$('[data-hd-title]').textContent = '歌单详情';
    F.$('[data-name]').textContent = data.playlist.name;
    F.$('[data-meta]').textContent = data.playlist.creator + ' · ' + data.playlist.songCount + ' 首 · ' +
      F.fmtCount(data.playlist.plays) + ' 次播放';
    F.$('[data-desc]').textContent = data.playlist.description;
    F.$('[data-cover]').src = F.asset(data.playlist.cover);
    F.$('[data-cover-bg]').src = F.asset(data.playlist.cover);
    F.$('[data-count]').textContent = data.songs.length;

    F.$('[data-songs]').innerHTML = data.songs.map(function (song, i) {
      return F.songRowHtml(song, { index: i });
    }).join('') || '<div class="fcx-empty"><img src="images/empty.svg" alt="空"><span>这个歌单还没有歌曲</span></div>';
  }

  function renderSimilar() {
    API.get('/api/playlists', { page: 1, size: 8 }).then(function (data) {
      var others = data.list.filter(function (item) { return item.id !== playlist.id; }).slice(0, 3);
      F.$('[data-similar]').innerHTML = others.map(function (item) {
        return '<a class="fcx-bigcard" href="playlist.html?id=' + item.id + '">' +
          '<div class="fcx-bigcard__img"><img src="' + F.asset(item.cover) + '" alt="' + F.esc(item.name) + '"></div>' +
          '<div class="fcx-bigcard__body">' +
          '<div class="fcx-bigcard__title fcx-ellipsis">' + F.esc(item.name) + '</div>' +
          '<div class="fcx-bigcard__desc fcx-clamp-2">' + F.esc(item.description) + '</div>' +
          '<div class="fcx-bigcard__meta"><span class="fcx-label">' + F.esc(item.category) + '</span>' +
          '<span>' + item.songCount + ' 首</span><span>·</span><span>' + F.fmtCount(item.plays) + ' 次播放</span></div>' +
          '</div></a>';
      }).join('');
    });
  }

  function bind() {
    F.$('[data-act="play-all"]').addEventListener('click', function () {
      if (!songs.length) return F.toast('歌单暂无歌曲');
      PLAYER.playAt(songs, 0);
      F.toast('开始播放：' + songs[0].title);
    });

    F.$('[data-act="fav-all"]').addEventListener('click', function () {
      if (!API.isLogin()) {
        F.toast('登录后可收藏歌单');
        return;
      }
      F.toast('已收藏歌单「' + (playlist ? playlist.name : '') + '」');
    });

    F.$('[data-act="share"]').addEventListener('click', function () {
      var link = location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(function () {
          F.toast('歌单链接已复制');
        }).catch(function () { F.toast(link); });
      } else {
        F.toast(link);
      }
    });

    F.$('[data-act="more"]').addEventListener('click', function () {
      F.confirm({ title: '歌单操作', text: '可以把歌单加入播放队列，或在工作日通勤时自动播放。', okText: '加入队列' })
        .then(function (yes) {
          if (!yes) return;
          songs.forEach(function (song) { PLAYER.addToQueue(song); });
          F.toast('已加入播放队列（' + songs.length + ' 首）');
        });
    });

    // 点击歌曲行内的播放按钮直接播放，其余区域跳转播放页
    document.addEventListener('click', function (event) {
      var act = event.target.closest('[data-act="play"]');
      if (!act) return;
      event.preventDefault();
      event.stopPropagation();
      var holder = act.closest('[data-song]');
      if (!holder) return;
      var song = JSON.parse(holder.getAttribute('data-song'));
      PLAYER.play(song, songs);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    PLAYER.init();
    bind();
    API.get('/api/playlists/' + id())
      .then(function (data) {
        renderHead(data);
        renderSimilar();
      })
      .catch(function (err) {
        F.$('[data-root]').innerHTML = '<div class="fcx-empty" style="padding-top:80px">' +
          '<img src="images/empty.svg" alt="空"><span>' + F.esc(err.message) + '</span>' +
          '<a class="fcx-btn fcx-btn--primary fcx-btn--sm" href="discover.html" style="margin-top:8px">返回发现音乐</a></div>';
      });
  });
})();
