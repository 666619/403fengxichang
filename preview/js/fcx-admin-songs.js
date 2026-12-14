/**
 * 番茄音乐 · 后台「歌曲管理」页面配置
 * 文件：js/fcx-admin-songs.js    作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：把歌曲实体的列、表单字段与校验规则交给通用表格组件，实现增删改查。
 */
(function () {
  'use strict';

  var AD = window.FCX_ADMIN;

  var CATEGORIES = ['流行', '电子', '民谣', '摇滚', '古风', '说唱'];
  var COVERS = [];
  for (var i = 1; i <= 12; i++) {
    COVERS.push({ value: 'images/covers/c' + (i < 10 ? '0' + i : i) + '.svg', label: '封面 c' + (i < 10 ? '0' + i : i) });
  }
  var AUDIOS = [];
  for (var j = 1; j <= 8; j++) {
    AUDIOS.push({ value: 'audio/t0' + j + '.wav', label: '示例音轨 t0' + j });
  }

  document.addEventListener('DOMContentLoaded', function () {
    AD.guard().then(function (user) {
      if (!user) return;
      AD.renderShell('songs');

      AD.resource({
        entityName: '歌曲',
        endpoint: '/api/admin/songs',
        searchPlaceholder: '搜索歌名 / 歌手 / 专辑',
        labelOf: function (row) { return row.title; },
        defaults: { category: '流行', cover: COVERS[0].value, audio: AUDIOS[0].value, duration: 210, plays: 0, likes: 0, hot: 0 },
        columns: [
          {
            label: '歌曲信息',
            render: function (row) {
              return '<div class="fcx-ad-cell-cover">' +
                '<img src="' + AD.asset(row.cover) + '" alt="">' +
                '<div class="fcx-ad-cell-title"><b>' + AD.esc(row.title) + '</b>' +
                '<span>' + AD.esc(row.artist) + ' · ' + AD.esc(row.album) + '</span></div></div>';
            }
          },
          { label: '分类', render: function (row) { return '<span class="fcx-ad-tag">' + AD.esc(row.category) + '</span>'; } },
          { label: '时长', render: function (row) { return AD.esc(row.durationText); }, cls: 'fcx-ad-num' },
          { label: '播放量', render: function (row) { return AD.fmtNum(row.plays); }, cls: 'fcx-ad-num' },
          { label: '收藏', render: function (row) { return AD.fmtNum(row.likes); }, cls: 'fcx-ad-num' },
          {
            label: '推荐',
            render: function (row) {
              return row.hot ? '<span class="fcx-ad-tag fcx-ad-tag--green">首页推荐</span>'
                : '<span class="fcx-ad-tag fcx-ad-tag--grey">普通</span>';
            }
          }
        ],
        fields: [
          { name: 'title', label: '歌曲名称', required: true, placeholder: '如：晚风告白' },
          { name: 'artist', label: '歌手', required: true, placeholder: '如：林晚星' },
          { name: 'album', label: '所属专辑', placeholder: '如：晚风来信' },
          {
            name: 'category', label: '分类', type: 'select',
            options: CATEGORIES.map(function (item) { return { value: item, label: item }; })
          },
          { name: 'duration', label: '时长（秒）', type: 'number', required: true, placeholder: '222' },
          { name: 'plays', label: '播放量', type: 'number', placeholder: '0' },
          { name: 'likes', label: '收藏数', type: 'number', placeholder: '0' },
          {
            name: 'hot', label: '首页推荐', type: 'select',
            options: [{ value: 1, label: '是（进入每日推荐）' }, { value: 0, label: '否' }]
          },
          { name: 'cover', label: '封面图片', type: 'select', options: COVERS },
          { name: 'audio', label: '音频文件', type: 'select', options: AUDIOS },
          { name: 'lyric', label: '歌词（回车换行）', type: 'textarea', full: true, placeholder: '每行一句歌词' }
        ]
      }).start();
    });
  });
})();
