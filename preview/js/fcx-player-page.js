/**
 * 番茄音乐 · 播放页脚本
 * 文件：js/fcx-player-page.js    作者：冯玺成    学号：24001010403
 * 时间：2026-12-07　大模型：DeepSeek-V3
 * 说明：按 URL 中的 id 加载歌曲详情；驱动唱片旋转、canvas 实时频谱、歌词逐行滚动、
 *       进度条拖拽、收藏、评论与相似歌曲。canvas 频谱优先使用 WebAudio 真实数据分析，
 *       浏览器不支持时自动降级为合成律动动画。
 */
(function () {
  'use strict';

  var F = window.FCX;
  var API = window.FCX_API;
  var PLAYER = window.FCX_PLAYER;

  var song = null;
  var lyricLines = [];
  var analyser = null;
  var frequencyData = null;
  var audioCtx = null;
  var frameId = null;
  var fallbackPhase = 0;

  function songId() {
    var value = new URLSearchParams(location.search).get('id');
    return value ? Number(value) : 1;
  }

  /* ====================================================== canvas 频谱 */
  function setupAnalyser() {
    var audio = PLAYER.audio();
    if (!audio || audioCtx) return;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      audioCtx = new Ctx();
      var source = audioCtx.createMediaElementSource(audio);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;
      source.connect(analyser);
      analyser.connect(audioCtx.destination);
      frequencyData = new Uint8Array(analyser.frequencyBinCount);
    } catch (err) {
      analyser = null;
    }
  }

  function drawSpectrum() {
    var canvas = F.$('[data-spectrum]');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var dpr = window.devicePixelRatio || 1;
    var cssWidth = canvas.clientWidth || 338;
    var cssHeight = canvas.clientHeight || 62;
    if (canvas.width !== Math.round(cssWidth * dpr) || canvas.height !== Math.round(cssHeight * dpr)) {
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    var bars = 40;
    var gap = 2;
    var barWidth = (cssWidth - gap * (bars - 1)) / bars;
    var playing = PLAYER.isPlaying();

    if (analyser && frequencyData) {
      analyser.getByteFrequencyData(frequencyData);
    } else {
      fallbackPhase += playing ? 0.09 : 0.015;
    }

    for (var i = 0; i < bars; i++) {
      var value;
      if (analyser && frequencyData) {
        var idx = Math.floor((i / bars) * frequencyData.length * 0.72);
        value = frequencyData[idx] / 255;
      } else if (playing) {
        // 降级：用正弦叠加模拟律动，保证播放时页面始终有动效
        value = 0.18 + 0.55 * Math.abs(Math.sin(fallbackPhase + i * 0.38)) * (0.6 + 0.4 * Math.cos(i * 0.7));
      } else {
        // 未播放时画一条静止的对称波形，视觉上更像「待播放」的频谱而不是一条直线
        value = 0.14 + 0.34 * Math.abs(Math.sin(i * 0.52)) * (0.55 + 0.45 * Math.cos(i * 0.21));
      }
      var h = Math.max(2, value * cssHeight * 0.92);
      var x = i * (barWidth + gap);
      var y = (cssHeight - h) / 2;
      var gradient = ctx.createLinearGradient(0, y, 0, y + h);
      gradient.addColorStop(0, 'rgba(255, 122, 77, .95)');
      gradient.addColorStop(1, 'rgba(255, 45, 85, .55)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, barWidth, h, barWidth / 2);
      else ctx.rect(x, y, barWidth, h);
      ctx.fill();
    }
    frameId = requestAnimationFrame(drawSpectrum);
  }

  /* ========================================================== 歌词 */
  function renderLyric(lines) {
    lyricLines = lines.filter(function (line, i) { return line.trim() !== '' || i === 0; });
    var host = F.$('[data-lyric-inner]');
    host.innerHTML = lyricLines.map(function (line, i) {
      return '<div class="fcx-lyric__line" data-line="' + i + '">' + F.esc(line || '♪') + '</div>';
    }).join('');
    F.$('[data-lyric]').scrollTop = 0;
    syncLyric(0);
  }

  function syncLyric(ratio) {
    if (!lyricLines.length) return;
    var index = Math.min(lyricLines.length - 1, Math.floor(ratio * lyricLines.length));
    var lines = F.$$('[data-lyric-inner] .fcx-lyric__line');
    lines.forEach(function (line, i) { line.classList.toggle('is-active', i === index); });
    var active = lines[index];
    if (!active) return;
    var box = F.$('[data-lyric]');
    var offset = active.offsetTop - box.clientHeight / 2 + active.clientHeight / 2;
    F.$('[data-lyric-inner]').style.transform = 'translateY(' + Math.max(0, -offset) + 'px)';
  }

  /* ====================================================== 进度与状态 */
  function updateProgress(current, duration) {
    var total = duration || (song ? song.duration : 0);
    var ratio = total ? current / total : 0;
    F.$('[data-fill]').style.width = (ratio * 100).toFixed(2) + '%';
    F.$('[data-dot]').style.left = (ratio * 100).toFixed(2) + '%';
    F.$('[data-cur]').textContent = F.fmtDuration(current);
    F.$('[data-dur]').textContent = F.fmtDuration(total);
    syncLyric(ratio);
  }

  function setPlayingUi(playing) {
    F.$('[data-disc]').classList.toggle('is-playing', playing);
    var btn = F.$('[data-act="toggle"]');
    if (btn) btn.innerHTML = F.icon(playing ? 'pause' : 'play');
    document.title = (song ? song.title + ' - ' + song.artist : '正在播放') + ' · 番茄音乐';
  }

  function setModeUi() {
    var btn = F.$('[data-act="mode"]');
    var mode = PLAYER.mode();
    var names = { list: 'repeat', single: 'repeat', shuffle: 'shuffle' };
    btn.innerHTML = F.icon(names[mode]);
    btn.classList.toggle('is-on', mode !== 'list');
    btn.setAttribute('title', PLAYER.modeText());
    F.toast(PLAYER.modeText());
  }

  /* ========================================================== 渲染 */
  function renderSong(data) {
    song = data;
    F.$('[data-title]').textContent = data.title;
    F.$('[data-artist]').textContent = data.artist + ' · ' + data.album;
    F.$('[data-cover]').src = F.asset(data.cover);
    F.$('[data-bg]').style.backgroundImage = 'url("' + F.asset(data.cover) + '")';
    F.$('[data-category]').textContent = data.category;
    F.$('[data-info]').textContent = data.durationText + ' · ' + F.fmtCount(data.plays) + ' 次播放 · ' +
      F.fmtCount(data.likes) + ' 人收藏';
    F.$('[data-intro]').textContent = '《' + data.title + '》收录于专辑《' + data.album + '》，由 ' +
      data.artist + ' 演唱，风格为' + data.category + '。当前歌词与音频均为课程演示用本地素材。';
    F.$('[data-fav-text]').textContent = data.favorited ? '已收藏' : '收藏';
    F.$('[data-act="fav"]').classList.toggle('is-liked', !!data.favorited);

    renderLyric(data.lyricLines || []);
    F.$('[data-dur]').textContent = data.durationText;

    F.$('[data-related]').innerHTML = data.related.map(function (item, i) {
      return F.songRowHtml(item, { index: i });
    }).join('');

    F.$('[data-comment-count]').textContent = data.comments.length;
    F.$('[data-comments]').innerHTML = data.comments.length ? data.comments.map(function (item) {
      return '<div class="fcx-ai-bubble">' +
        '<div class="fcx-ai-bubble__ava"><svg class="fcx-icon"><use href="images/feng-icons.svg#fcx-i-user"></use></svg></div>' +
        '<div class="fcx-ai-bubble__txt" style="background:rgba(255,255,255,.07);color:rgba(255,255,255,.85);box-shadow:none">' +
        '<b style="font-size:11.5px;color:#ff8a97">' + F.esc(item.nickname) + '</b>' +
        '<div style="margin-top:4px">' + F.esc(item.content) + '</div>' +
        '<div style="margin-top:6px;font-size:10.5px;opacity:.45">' + F.fmtDate(item.created_at) + '</div>' +
        '</div></div>';
    }).join('') : '<div class="fcx-small" style="color:rgba(255,255,255,.45)">还没有评论，来抢沙发吧～</div>';
  }

  /* ========================================================== 交互 */
  function bindProgress() {
    var bar = F.$('[data-bar]');
    function seek(clientX) {
      var rect = bar.getBoundingClientRect();
      PLAYER.seekByRatio((clientX - rect.left) / rect.width);
    }
    var dragging = false;
    bar.addEventListener('pointerdown', function (event) {
      dragging = true;
      bar.setPointerCapture(event.pointerId);
      seek(event.clientX);
    });
    bar.addEventListener('pointermove', function (event) {
      if (dragging) seek(event.clientX);
    });
    bar.addEventListener('pointerup', function () { dragging = false; });
  }

  function bindActions() {
    F.$('[data-act="toggle"]').addEventListener('click', function () { PLAYER.toggle(); });
    F.$('[data-act="next"]').addEventListener('click', function () { PLAYER.next(); });
    F.$('[data-act="prev"]').addEventListener('click', function () { PLAYER.prev(); });
    F.$('[data-act="mode"]').addEventListener('click', function () {
      PLAYER.cycleMode();
      setModeUi();
    });
    F.$('[data-act="lyric"]').addEventListener('click', function () {
      var box = F.$('[data-lyric]');
      var hidden = box.style.opacity === '0';
      box.style.opacity = hidden ? '1' : '0.001';
      box.style.height = hidden ? '122px' : '0px';
      F.toast(hidden ? '歌词已显示' : '歌词已隐藏');
    });

    F.$('[data-act="fav"]').addEventListener('click', function () {
      if (!API.isLogin()) return F.toast('请先登录再收藏');
      API.post('/api/user/favorites/' + song.id).then(function (data) {
        F.$('[data-fav-text]').textContent = data.favorited ? '已收藏' : '收藏';
        F.$('[data-act="fav"]').classList.toggle('is-liked', data.favorited);
        F.toast(data.favorited ? '已收藏到我的喜欢' : '已取消收藏');
      }).catch(function (err) { F.toast(err.message); });
    });

    F.$('[data-act="download"]').addEventListener('click', function () {
      F.toast('演示项目未开放下载，已加入离线缓存队列');
    });

    F.$('[data-act="share"]').addEventListener('click', function () {
      F.toast('分享链接：player.html?id=' + (song ? song.id : 1));
    });

    F.$('[data-act="queue"]').addEventListener('click', function () {
      var queue = PLAYER.queue();
      if (!queue.length) return F.toast('播放队列为空');
      F.confirm({
        title: '当前播放队列',
        text: queue.slice(0, 6).map(function (item, i) { return (i + 1) + '. ' + item.title + ' - ' + item.artist; }).join('\n'),
        okText: '清空队列',
        cancelText: '关闭'
      }).then(function (yes) {
        if (yes) F.toast('演示版本保留队列，可在发现音乐重新播放');
      });
    });

    // 相似歌曲直接播放
    document.addEventListener('click', function (event) {
      var act = event.target.closest('[data-act="play"]');
      if (!act) return;
      event.preventDefault();
      event.stopPropagation();
      var holder = act.closest('[data-song]');
      if (!holder) return;
      var item = JSON.parse(holder.getAttribute('data-song'));
      PLAYER.play(item, [item]);
      loadSong(item.id, true);
    });

    F.$('[data-comment-form]').addEventListener('submit', function (event) {
      event.preventDefault();
      var input = F.$('[data-comment-input]');
      var content = input.value.trim();
      if (content.length < 2) return F.toast('评论至少 2 个字');
      if (!API.isLogin()) return F.toast('请先登录后再评论');
      API.post('/api/comments', { songId: song.id, content: content })
        .then(function () {
          input.value = '';
          F.toast('评论发表成功');
          loadSong(song.id, true);
        })
        .catch(function (err) { F.toast(err.message); });
    });
  }

  /* ========================================================== 加载 */
  function loadSong(id, silent) {
    API.get('/api/songs/' + id).then(function (data) {
      renderSong(data);
      setPlayingUi(PLAYER.isPlaying());
      var current = PLAYER.current();
      if (current && current.id === data.id) {
        updateProgress(PLAYER.audio().currentTime, PLAYER.audio().duration);
      } else if (!silent) {
        PLAYER.play(data, data.related.concat([data]));
      }
      // 记录播放量（后端累加，后台仪表盘可看到真实变化）
      API.post('/api/songs/' + id + '/play', {}, { silent: true }).catch(function () {});
    }).catch(function (err) {
      F.toast('歌曲加载失败：' + err.message);
    });
  }

  /* ========================================================== 启动 */
  document.addEventListener('DOMContentLoaded', function () {
    PLAYER.init();
    bindProgress();
    bindActions();
    setModeUi();
    drawSpectrum();
    loadSong(songId());

    PLAYER.on('play', function () { setPlayingUi(true); });
    PLAYER.on('pause', function () { setPlayingUi(false); });
    PLAYER.on('time', function (payload) {
      updateProgress(payload.current, payload.duration);
    });
    PLAYER.on('mode', function () { setModeUi(); });

    // 首次点击时创建 WebAudio 分析器（浏览器要求用户手势后才能启动音频上下文）
    document.addEventListener('click', function once() {
      setupAnalyser();
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    }, { once: true });
  });

  window.addEventListener('beforeunload', function () {
    if (frameId) cancelAnimationFrame(frameId);
  });
})();


