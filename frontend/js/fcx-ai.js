/**
 * 番茄音乐 · AI 智能推荐脚本
 * 文件：js/fcx-ai.js         作者：冯玺成    学号：24001010403
 * 时间：2026-12-07
 * 说明：对话式交互调用 /api/ai/recommend（后端再调用大模型），
 *       带打字指示动画、推荐歌曲卡片、快捷提问与错误提示。
 */
(function () {
  'use strict';

  var F = window.FCX;
  var API = window.FCX_API;
  var PLAYER = window.FCX_PLAYER;
  var busy = false;

  function bubble(role, html) {
    var node = document.createElement('div');
    node.className = 'fcx-ai-bubble' + (role === 'me' ? ' fcx-ai-bubble--me' : '');
    node.innerHTML =
      '<div class="fcx-ai-bubble__ava">' +
      F.icon(role === 'me' ? 'user' : 'spark') +
      '</div>' +
      '<div class="fcx-ai-bubble__txt">' + html + '</div>';
    F.$('[data-chat]').appendChild(node);
    node.scrollIntoView({ behavior: 'smooth', block: 'end' });
    return node;
  }

  function songCards(songs) {
    return '<div style="margin-top:10px;display:flex;flex-direction:column;gap:8px">' +
      songs.map(function (song) {
        return '<a class="fcx-row fcx-gap-8" href="player.html?id=' + song.id + '" data-song-id="' + song.id + '" data-song=\'' +
          F.esc(JSON.stringify(song)) + '\' style="background:#f7f8fa;border-radius:10px;padding:7px">' +
          '<img src="' + F.asset(song.cover) + '" alt="" style="width:38px;height:38px;border-radius:8px;flex:none">' +
          '<span style="flex:1;min-width:0">' +
          '<b class="fcx-ellipsis" style="display:block;font-size:13px">' + F.esc(song.title) + '</b>' +
          '<span class="fcx-small fcx-muted">' + F.esc(song.artist) + ' · ' + song.durationText + '</span>' +
          '</span>' +
          '<span class="fcx-song__act" data-act="play" data-song=\'' + F.esc(JSON.stringify(song)) + '\'>' +
          F.icon('play', 'fcx-icon--sm') + '</span></a>';
      }).join('') + '</div>';
  }

  function ask(text) {
    var question = String(text || '').trim();
    if (!question) return F.toast('先说说你的心情吧');
    if (busy) return;
    busy = true;

    bubble('me', F.esc(question));
    var typing = bubble('ai', '<div class="fcx-ai-typing"><i></i><i></i><i></i></div>');
    F.$('[data-input]').value = '';

    API.post('/api/ai/recommend', { text: question })
      .then(function (data) {
        var html = F.esc(data.reply).replace(/\n/g, '<br>') +
          (data.songs && data.songs.length ? songCards(data.songs) : '') +
          '<div style="margin-top:8px;font-size:10.5px;color:#8b8f99">' +
          (data.mode === 'llm' ? '🧠 大模型生成' : '⚙️ 本地算法兜底') + ' · ' + F.esc(data.note || '') + '</div>';
        typing.querySelector('.fcx-ai-bubble__txt').innerHTML = html;
      })
      .catch(function (err) {
        typing.querySelector('.fcx-ai-bubble__txt').innerHTML =
          '<span style="color:#ff3c4e">' + F.esc(err.message) + '</span>';
      })
      .finally(function () { busy = false; });
  }

  function bind() {
    F.$('[data-form]').addEventListener('submit', function (event) {
      event.preventDefault();
      ask(F.$('[data-input]').value);
    });

    F.$('[data-quick]').addEventListener('click', function (event) {
      var chip = event.target.closest('.fcx-chip');
      if (!chip) return;
      ask(chip.textContent);
    });

    F.$('[data-act="reset"]').addEventListener('click', function () {
      location.reload();
    });

    document.addEventListener('click', function (event) {
      var act = event.target.closest('[data-act="play"]');
      if (!act) return;
      event.preventDefault();
      event.stopPropagation();
      var holder = act.closest('[data-song]');
      if (!holder) return;
      PLAYER.play(JSON.parse(holder.getAttribute('data-song')));
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    PLAYER.init();
    bind();

    // 支持通过 URL 直接带问题进入（便于分享与演示）：ai.html?q=加班到很晚有点累
    var preset = new URLSearchParams(location.search).get('q');
    if (preset) {
      var input = F.$('[data-input]');
      if (input) input.value = preset;
      setTimeout(function () { ask(preset); }, 260);
    }
  });
})();
