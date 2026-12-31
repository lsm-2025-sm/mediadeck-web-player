/**
 * player.js
 * 浏览器在线解码播放器引擎 + 本地离线多清晰度测试流生成器 + 可设定截图/拼图引擎
 */
(function (global) {
  'use strict';

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  async function parseHlsMasterVariants(masterUrl) {
    try {
      const resp = await fetch(masterUrl);
      if (!resp.ok) return [];
      const text = await resp.text();
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const variants = [];
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].startsWith('#EXT-X-STREAM-INF:')) {
          const info = lines[i];
          const resMatch = info.match(/RESOLUTION=(\d+)x(\d+)/i);
          const bwMatch = info.match(/BANDWIDTH=(\d+)/i);
          let nextUrl = '';
          for (let j = i + 1; j < lines.length; j++) {
            if (!lines[j].startsWith('#')) {
              nextUrl = lines[j];
              i = j;
              break;
            }
          }
          if (nextUrl) {
            const absUrl = new URL(nextUrl, resp.url || masterUrl).href;
            const width = resMatch ? Number(resMatch[1]) : 0;
            const height = resMatch ? Number(resMatch[2]) : 0;
            const bitrate = bwMatch ? Number(bwMatch[1]) : 0;
            const kbps = bitrate ? `${Math.round(bitrate / 1000)} kbps` : '';
            const label = height
              ? `${height}P${kbps ? ` · ${kbps}` : ''}`
              : (kbps ? `档位 ${variants.length + 1} · ${kbps}` : `档位 ${variants.length + 1}`);
            variants.push({ label, url: absUrl, width, height, bitrate });
          }
        }
      }
      // Deduplicate by url and sort highest resolution first
      const seen = new Set();
      return variants
        .filter((v) => {
          if (seen.has(v.url)) return false;
          seen.add(v.url);
          return true;
        })
        .sort((a, b) => (b.height - a.height) || (b.bitrate - a.bitrate));
    } catch (_) {
      return [];
    }
  }

  function formatTime(seconds, showMs) {
    if (!Number.isFinite(seconds) || seconds < 0) return showMs ? '00:00.00' : '00:00';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const centis = Math.floor((seconds % 1) * 100);
    const mm = String(mins).padStart(2, '0');
    const ss = String(secs).padStart(2, '0');
    const base = hrs > 0 ? `${String(hrs).padStart(2, '0')}:${mm}:${ss}` : `${mm}:${ss}`;
    return showMs ? `${base}.${String(centis).padStart(2, '0')}` : base;
  }

  function parseTimeInput(raw) {
    const text = String(raw || '').trim();
    if (!text) return NaN;
    if (/^\d+(\.\d+)?$/.test(text)) {
      return Number(text);
    }
    const parts = text.split(':').map((p) => Number(p.trim()));
    if (parts.some((n) => Number.isNaN(n) || n < 0)) return NaN;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return NaN;
  }

  function applySharpenConvolution(ctx, width, height, strength) {
    const s = Math.max(0, Math.min(1, Number(strength) || 0));
    if (s <= 0.01) return;
    const imgData = ctx.getImageData(0, 0, width, height);
    const src = imgData.data;
    const out = new Uint8ClampedArray(src.length);
    const center = 1 + 4 * s;
    const edge = -s;

    // Copy border pixels
    out.set(src);

    for (let y = 1; y < height - 1; y++) {
      let row = y * width * 4;
      let up = (y - 1) * width * 4;
      let down = (y + 1) * width * 4;
      for (let x = 1; x < width - 1; x++) {
        const i = row + x * 4;
        const left = i - 4;
        const right = i + 4;
        const u = up + x * 4;
        const d = down + x * 4;
        out[i] = src[i] * center + (src[left] + src[right] + src[u] + src[d]) * edge;
        out[i + 1] = src[i + 1] * center + (src[left + 1] + src[right + 1] + src[u + 1] + src[d + 1]) * edge;
        out[i + 2] = src[i + 2] * center + (src[left + 2] + src[right + 2] + src[u + 2] + src[d + 2]) * edge;
        out[i + 3] = src[i + 3];
      }
    }
    imgData.data.set(out);
    ctx.putImageData(imgData, 0, 0);
  }

  function sanitizeFilename(name) {
    return String(name || 'capture')
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .slice(0, 80) || 'capture';
  }

  function formatSize(bytes) {
    if (!bytes) return '0 KB';
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  function detectBrowserCodecs() {
    const v = document.createElement('video');
    const list = [];
    if (v.canPlayType('video/mp4; codecs="avc1.42E01E"')) list.push('H.264');
    if (v.canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"') || v.canPlayType('video/mp4; codecs="hev1.1.6.L93.B0"')) list.push('HEVC');
    if (v.canPlayType('video/webm; codecs="vp9"')) list.push('VP9');
    if (v.canPlayType('video/mp4; codecs="av01.0.04M.08"')) list.push('AV1');
    if ('MediaSource' in window) list.push('MSE');
    if ('VideoDecoder' in window) list.push('WebCodecs');
    return list;
  }

  /**
   * 离线合成多清晰度可拖动测试视频生成器
   * 生成 5 秒包含多场景变化、SMPTE 彩条、动态时钟、帧号、清晰度标识的本地 WebM Blob
   */
  class SyntheticTestGenerator {
    constructor() {
      this.cache = new Map();
    }

    async getOrCreate(presetKey, onProgress) {
      if (this.cache.has(presetKey)) {
        return this.cache.get(presetKey);
      }
      const presets = {
        '1080p': { width: 1920, height: 1080, label: '1080P FHD', bitrate: 4200000 },
        '720p': { width: 1280, height: 720, label: '720P HD', bitrate: 2400000 },
        '480p': { width: 854, height: 480, label: '480P SD', bitrate: 1200000 }
      };
      const cfg = presets[presetKey] || presets['720p'];

      if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) {
        throw new Error('当前浏览器不支持 Canvas MediaRecorder，请改用本地视频或在线流');
      }

      const canvas = document.createElement('canvas');
      canvas.width = cfg.width;
      canvas.height = cfg.height;
      const ctx = canvas.getContext('2d');

      const mimeCandidates = isIOS
        ? [
            'video/mp4;codecs=avc1.42E01E',
            'video/mp4',
            'video/webm;codecs=vp9',
            'video/webm;codecs=vp8',
            'video/webm'
          ]
        : [
            'video/webm;codecs=vp9',
            'video/webm;codecs=vp8',
            'video/webm',
            'video/mp4;codecs=avc1.42E01E',
            'video/mp4'
          ];
      const mimeType = typeof MediaRecorder.isTypeSupported === 'function'
        ? (mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '')
        : '';
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: cfg.bitrate } : undefined);
      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const durationMs = 4500;
      const sceneThemes = [
        { bg: '#0c192c', accent: '#38bdf8', name: 'SCENE 01 · 广播彩条与色阶校准' },
        { bg: '#16132b', accent: '#a78bfa', name: 'SCENE 02 · 动态雷达与帧率测试' },
        { bg: '#13241d', accent: '#22c55e', name: 'SCENE 03 · 运动目标清晰度对比' },
        { bg: '#26180c', accent: '#f59e0b', name: 'SCENE 04 · 暗场细节与时间码校验' },
        { bg: '#241019', accent: '#f43f5e', name: 'SCENE 05 · 截图拼图多帧验证' }
      ];
      const smpteColors = ['#d1d5db', '#eab308', '#06b6d4', '#22c55e', '#d946ef', '#ef4444', '#2563eb'];

      let frame = 0;
      const startTime = performance.now();

      const drawFrame = (elapsedMs) => {
        const w = canvas.width;
        const h = canvas.height;
        const sec = elapsedMs / 1000;
        const progress = Math.min(1, elapsedMs / durationMs);
        const sceneIdx = Math.min(sceneThemes.length - 1, Math.floor(progress * sceneThemes.length));
        const theme = sceneThemes[sceneIdx];

        // Background
        ctx.fillStyle = theme.bg;
        ctx.fillRect(0, 0, w, h);

        // Subtle grid
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = Math.max(1, w / 960);
        const step = Math.round(w / 16);
        for (let x = 0; x < w; x += step) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = 0; y < h; y += step) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }

        // Top SMPTE color bars
        const barH = Math.round(h * 0.14);
        const barW = w / smpteColors.length;
        smpteColors.forEach((c, i) => {
          ctx.fillStyle = c;
          ctx.fillRect(i * barW, 0, barW + 1, barH);
        });

        // Moving orbital circle
        const cx = w * 0.5;
        const cy = h * 0.54;
        const radius = Math.min(w, h) * 0.24;
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = Math.max(3, w / 320);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();

        const angle = sec * Math.PI * 1.4;
        const dotX = cx + Math.cos(angle) * radius;
        const dotY = cy + Math.sin(angle) * radius;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(dotX, dotY, Math.max(10, w / 90), 0, Math.PI * 2);
        ctx.fill();

        // Moving horizontal bar
        const sweepX = ((sec * 0.45) % 1) * (w - w * 0.16);
        ctx.fillStyle = theme.accent;
        ctx.fillRect(sweepX, h * 0.84, w * 0.16, Math.max(8, h * 0.018));

        // Center Resolution & Timecode
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.font = `700 ${Math.round(h * 0.085)}px Consolas, monospace`;
        ctx.fillText(`${cfg.width} × ${cfg.height}`, cx, cy - h * 0.02);

        ctx.fillStyle = theme.accent;
        ctx.font = `600 ${Math.round(h * 0.055)}px Consolas, monospace`;
        ctx.fillText(`TC ${formatTime(sec, true)}  |  FRAME #${String(frame).padStart(3, '0')}`, cx, cy + h * 0.065);

        // Scene Banner
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fillRect(w * 0.04, barH + h * 0.03, w * 0.92, h * 0.075);
        ctx.fillStyle = '#e2e8f0';
        ctx.textAlign = 'left';
        ctx.font = `600 ${Math.round(h * 0.032)}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillText(`媒析视界 · 本地多清晰度测试流 [${cfg.label}]   ${theme.name}`, w * 0.055, barH + h * 0.078);

        frame += 1;
      };

      return new Promise((resolve, reject) => {
        recorder.onerror = (e) => reject(e.error || new Error('合成流录制失败'));
        recorder.onstop = () => {
          const actualMime = recorder.mimeType || mimeType || (isIOS ? 'video/mp4' : 'video/webm');
          const blob = new Blob(chunks, { type: actualMime });
          const objectUrl = URL.createObjectURL(blob);
          const result = { objectUrl, blob, preset: cfg, mimeType: actualMime };
          this.cache.set(presetKey, result);
          resolve(result);
        };

        recorder.start(250);
        const tick = () => {
          const elapsed = performance.now() - startTime;
          drawFrame(elapsed);
          if (typeof onProgress === 'function') {
            onProgress(Math.min(100, Math.round((elapsed / durationMs) * 100)), cfg.label);
          }
          if (elapsed < durationMs) {
            requestAnimationFrame(tick);
          } else {
            recorder.stop();
          }
        };
        requestAnimationFrame(tick);
      });
    }

    dispose() {
      this.cache.forEach((v) => URL.revokeObjectURL(v.objectUrl));
      this.cache.clear();
    }
  }

  /**
   * 在线解码播放器控制器
   */
  class OnlineDecoderPlayer {
    constructor(videoEl, callbacks) {
      this.video = videoEl;
      this.cb = callbacks || {};
      this.hls = null;
      this.source = null;
      this.synthetic = new SyntheticTestGenerator();
      this.currentObjectUrl = null;
      this.currentTitle = '';
      this.currentItemStreams = [];
      this.activeStreamIndex = 0;
      this.iosHlsMasterUrl = '';
      this.iosHlsVariants = [];
      this.iosHlsSelected = 'ioshls:master';
      this.decoderEngine = '待机';
      this.corsRestricted = false;
      this.playbackRate = 1.0;
      this.preservesPitch = true;
      this.enhance = {
        sharpen: 0,
        contrast: 100,
        brightness: 100,
        saturation: 100,
        applyToExport: true
      };
      this.telemetryTimer = null;
      this.codecsSummary = detectBrowserCodecs().join(' / ') || 'HTML5';
      this._bindVideoEvents();
    }

    _emit(name, payload) {
      if (this.cb && typeof this.cb[name] === 'function') {
        this.cb[name](payload);
      }
    }

    _bindVideoEvents() {
      const v = this.video;
      v.addEventListener('play', () => {
        if (v.paused) return;
        this._emit('stateChange', { state: 'playing' });
        if (this.source) {
          this.source.autoPlay = true;
          this._watchStartup(this.source);
        }
      });
      v.addEventListener('pause', () => {
        if (!v.paused || v.error) return;
        if (this.source && this.source.ready) {
          this.source.autoPlay = false;
          clearTimeout(this.source.timer);
          this._emit('loading', { loading: false });
        }
        this._emit('stateChange', { state: 'paused' });
      });
      v.addEventListener('ended', () => this._emit('stateChange', { state: 'paused' }));
      v.addEventListener('waiting', () => {
        if (v.paused) return;
        if (this.source && this.source.ready) this._watchStartup(this.source);
        this._emit('loading', { loading: true, text: '缓冲解码中...' });
      });
      v.addEventListener('playing', () => {
        if (this.source) clearTimeout(this.source.timer);
        this._emit('loading', { loading: false });
      });
      v.addEventListener('canplay', () => this._emit('loading', { loading: false }));
      v.addEventListener('timeupdate', () => this._emit('timeUpdate', this.getTimeInfo()));
      v.addEventListener('progress', () => this._emit('timeUpdate', this.getTimeInfo()));
      v.addEventListener('loadedmetadata', () => {
        const source = this.source;
        if (source && !source.ready) {
          source.ready = true;
          if (source.seekTo > 0 && Number.isFinite(v.duration)) {
            v.currentTime = Math.min(source.seekTo, Math.max(0, v.duration - 0.1));
          }
          this._emit('mediaLoaded', { title: this.currentTitle, corsRestricted: this.corsRestricted });
          if (this.corsRestricted) this._emit('toast', { type: 'warn', text: '已切换到兼容播放，该来源限制截图。' });
          if (v.paused) {
            clearTimeout(source.timer);
            this._emit('loading', { loading: false });
          }
        }
        this.applySpeed(this.playbackRate, this.preservesPitch);
        this._emit('metadata', this.getTelemetry());
      });
      v.addEventListener('resize', () => this._emit('telemetry', this.getTelemetry()));
      v.addEventListener('error', () => {
        if (!v.error) return;
        if (this.source) {
          this._sourceFailed(this.source, '视频地址不可用或格式不受支持', [2, 4].includes(v.error.code));
          return;
        }
        this._emit('loading', { loading: false });
        const err = v.error;
        this._emit('error', {
          code: err ? err.code : 0,
          message: err ? (err.message || `媒体解码错误 (code ${err.code})`) : '视频加载失败'
        });
      });

      this.telemetryTimer = setInterval(() => {
        this._emit('telemetry', this.getTelemetry());
      }, 450);
    }

    _destroyHls() {
      if (this.hls) {
        try {
          this.hls.destroy();
        } catch (_) {}
        this.hls = null;
      }
    }

    _revokeLocalUrl() {
      if (this.currentObjectUrl) {
        URL.revokeObjectURL(this.currentObjectUrl);
        this.currentObjectUrl = null;
      }
    }

    _resetSource() {
      if (this.source) clearTimeout(this.source.timer);
      this.source = null;
      this._destroyHls();
      this._revokeLocalUrl();
      this.video.removeAttribute('src');
      this.video.load();
      this.corsRestricted = false;
      this.iosHlsMasterUrl = '';
      this._emit('playPrompt', null);
    }

    _watchStartup(source) {
      clearTimeout(source.timer);
      source.timer = setTimeout(() => this._sourceFailed(source, '连接视频源超时'), 15000);
    }

    _requestPlay() {
      const source = this.source;
      this.video.play().catch((err) => {
        if (this.source !== source || err.name === 'AbortError') return;
        if (err.name === 'NotAllowedError') {
          if (source) clearTimeout(source.timer);
          this._emit('loading', { loading: false });
          this._emit('playPrompt', { text: '浏览器需要你确认播放', retry: false });
        } else if (source) {
          this._sourceFailed(source, '浏览器无法播放该视频', ['NotSupportedError', 'NetworkError'].includes(err.name));
        } else {
          this._emit('error', { message: '浏览器无法播放该视频，请检查文件格式。' });
        }
      });
    }

    _sourceFailed(source, message, tryWithoutCors = false) {
      if (source !== this.source) return;
      const { stream, tried, seekTo, autoPlay } = source;
      // Only native video can retry without CORS. HLS.js requires readable playlists and segments.
      if (tryWithoutCors && !this.hls && !source.ready && !this.corsRestricted) {
        this._loadStream(stream, { seekTo, autoPlay, tried, plain: true, variant: source.variant });
        return;
      }
      const next = this.currentItemStreams.findIndex((s) => !tried.has(s.url));
      if (next !== -1) {
        this.activeStreamIndex = next;
        const backup = this.currentItemStreams[next];
        this._emit('toast', { type: 'warn', text: `当前线路不可用，正在尝试 ${backup.label}` });
        this._loadStream(backup, { seekTo: this.video.currentTime || seekTo, autoPlay, tried });
        return;
      }
      this._resetSource();
      this.decoderEngine = '连接失败';
      this._emit('loading', { loading: false });
      this._emit('playPrompt', { text: `${message}。请检查网络或更换视频直链。`, retry: true });
    }

    retry() {
      return this._loadStream(this.currentItemStreams[this.activeStreamIndex], { seekTo: 0, autoPlay: true });
    }

    async loadMediaItem(item, preferredStreamIndex) {
      const streams = Array.isArray(item.streams) ? item.streams : [];
      if (!streams.length) {
        throw new Error('该条目暂无可直接在线播放的视频流，可复制磁力链或通过本地下载器获取');
      }
      this.currentTitle = item.title || '未命名视频';
      this.currentItemStreams = streams;
      const idx = Math.max(0, Math.min(streams.length - 1, preferredStreamIndex || 0));
      this.activeStreamIndex = idx;
      await this._loadStream(streams[idx], { seekTo: 0, autoPlay: true });
    }

    async loadDirectUrl(url, title) {
      const cleanUrl = String(url || '').trim();
      if (!cleanUrl) throw new Error('请输入有效的视频 URL');
      if (/^magnet:|\.torrent(?:[?#]|$)/i.test(cleanUrl)) throw new Error('磁力链和种子请用下载器打开，在线播放需要视频直链。');
      if (!/^https?:\/\//i.test(cleanUrl)) throw new Error('请输入以 https:// 或 http:// 开头的视频直链。');
      const type = global.MediaCatalog ? global.MediaCatalog.guessStreamType(cleanUrl) : (cleanUrl.includes('.m3u8') ? 'hls' : 'mp4');
      this.currentTitle = title || cleanUrl.split('/').pop().split('?')[0] || '在线流媒体';
      this.currentItemStreams = [{ label: type === 'hls' ? 'HLS 自适应' : '直链源', url: cleanUrl, type }];
      this.activeStreamIndex = 0;
      await this._loadStream(this.currentItemStreams[0], { seekTo: 0, autoPlay: true });
    }

    async loadLocalFile(file) {
      if (!file) return;
      this._resetSource();
      this._emit('loading', { loading: false });
      this.currentTitle = file.name;
      this.currentItemStreams = [{ label: '本地文件原画', url: 'local-file', type: 'local' }];
      this.activeStreamIndex = 0;
      this.decoderEngine = '本地文件 HTML5 解码';

      const objUrl = URL.createObjectURL(file);
      this.currentObjectUrl = objUrl;
      this.video.removeAttribute('crossorigin');
      this.video.src = objUrl;
      this.video.load();
      this._emit('mediaLoaded', { title: this.currentTitle, corsRestricted: false });
      this._emit('qualitiesChanged', { mode: 'single', options: [{ value: 'local', label: '原画 (本地)' }], selected: 'local' });
      this._requestPlay();
    }

    async _loadStream(stream, { seekTo = 0, autoPlay = true, tried = new Set(), plain = false, variant = null } = {}) {
      this._resetSource();
      this._emit('loading', { loading: true, text: `正在加载 ${stream.label || '视频流'}...` });
      this._emitMultiSourceQualities();

      if (stream.type === 'synthetic' || String(stream.url).startsWith('synthetic://')) {
        const item = this.currentItemStreams;
        const stillSelected = () => item === this.currentItemStreams && item[this.activeStreamIndex] === stream;
        const presetKey = String(stream.url).replace('synthetic://', '') || '1080p';
        this.decoderEngine = `本地合成 WebM (${presetKey.toUpperCase()})`;
        try {
          const generated = await this.synthetic.getOrCreate(presetKey, (pct, label) => {
            if (stillSelected()) this._emit('loading', { loading: true, text: `正在本地渲染 ${label} 离线测试流 (${pct}%)...` });
          });
          if (!stillSelected()) return;
          this.video.removeAttribute('crossorigin');
          this.video.src = generated.objectUrl;
          this.video.load();
          await this._waitAndFixDuration(seekTo);
          if (!stillSelected()) return;
          this._emit('mediaLoaded', { title: this.currentTitle, corsRestricted: false });
          if (autoPlay) this._requestPlay();
        } finally {
          if (stillSelected()) this._emit('loading', { loading: false });
        }
        return;
      }

      // Each attempt owns its callbacks so a late manifest cannot replace a newer selection.
      tried.add(stream.url);
      const source = { stream, tried, seekTo, autoPlay, variant, ready: false };
      this.source = source;
      this._watchStartup(source);
      const isHls = stream.type === 'hls' || /\.m3u8(?:[?#]|$)/i.test(stream.url);
      const nativeHls = isHls && this.video.canPlayType('application/vnd.apple.mpegurl');
      if (plain) this.video.removeAttribute('crossorigin');
      else this.video.crossOrigin = 'anonymous';
      this.corsRestricted = plain;

      if (isHls && !(isIOS && nativeHls) && global.Hls && global.Hls.isSupported()) {
        try {
          this._startHls(source);
        } catch (_) {
          this._sourceFailed(source, 'HLS 解码器初始化失败');
        }
        return;
      }
      if (isHls) {
        if (!nativeHls) {
          this._sourceFailed(source, '暂时无法加载 HLS 解码器');
          return;
        }
        this.decoderEngine = isIOS ? 'iOS Safari 原生 HLS 解码' : '浏览器原生 HLS 解码';
        this.iosHlsMasterUrl = stream.url;
        this.iosHlsVariants = variant ? variant.levels : [];
        this.iosHlsSelected = variant ? variant.value : 'ioshls:master';
        this._emitIosHlsQualities();
        if (!variant && !plain) {
          parseHlsMasterVariants(stream.url).then((levels) => {
            if (this.source !== source || !levels.length) return;
            this.iosHlsVariants = levels;
            this._emitIosHlsQualities();
          });
        }
      } else {
        this.decoderEngine = 'HTML5 原生软硬解码';
      }
      // Safari needs play() in the original tap handler, before waiting for metadata.
      this.video.src = variant ? variant.url : stream.url;
      this.video.load();
      if (autoPlay) this._requestPlay();
    }

    _startHls(source) {
      this.decoderEngine = 'HLS.js (MSE 在线解码)';
      const hls = new global.Hls({
        enableWorker: true, backBufferLength: 90, maxBufferLength: 30,
        startPosition: source.seekTo || -1
      });
      this.hls = hls;
      hls.on(global.Hls.Events.MANIFEST_PARSED, (_, data) => {
        if (this.source !== source) return;
        const options = [{ value: 'hls:-1', label: '自动 (ABR)' }];
        (data.levels || hls.levels || []).forEach((lvl, idx) => {
          const height = lvl.height ? `${lvl.height}P` : `档位 ${idx + 1}`;
          const kbps = lvl.bitrate ? ` · ${Math.round(lvl.bitrate / 1000)} kbps` : '';
          options.push({ value: `hls:${idx}`, label: height + kbps });
        });
        this._emitHlsQualities(options, 'hls:-1');
        if (source.autoPlay) this._requestPlay();
      });
      hls.on(global.Hls.Events.LEVEL_SWITCHED, () => {
        if (this.source === source) this._emit('telemetry', this.getTelemetry());
      });
      hls.on(global.Hls.Events.ERROR, (_, data) => {
        if (!data.fatal || this.source !== source) return;
        const status = data.response && data.response.code;
        const reason = status ? `HLS 请求失败 (HTTP ${status})` : 'HLS 播放失败，请检查播放列表和跨域权限';
        this._sourceFailed(source, reason);
      });
      hls.attachMedia(this.video);
      hls.loadSource(source.stream.url);
    }

    async _waitAndFixDuration(seekTo) {
      const v = this.video;
      await new Promise((resolve) => {
        const onMeta = () => {
          v.removeEventListener('loadedmetadata', onMeta);
          resolve();
        };
        v.addEventListener('loadedmetadata', onMeta);
      });

      // Fix WebM MediaRecorder Infinity duration quirk in Chromium
      if (!Number.isFinite(v.duration) || v.duration === Infinity) {
        await new Promise((resolve) => {
          const onTime = () => {
            v.removeEventListener('timeupdate', onTime);
            v.currentTime = seekTo > 0 ? Math.min(seekTo, v.duration || 0) : 0;
            resolve();
          };
          v.addEventListener('timeupdate', onTime);
          v.currentTime = 1e6;
        });
      } else if (seekTo > 0) {
        v.currentTime = Math.min(seekTo, Math.max(0, v.duration - 0.1));
      }
      this.applySpeed(this.playbackRate, this.preservesPitch);
    }

    _emitHlsQualities(options, selected) {
      this.currentItemStreams.forEach((st, idx) => {
        if (idx !== this.activeStreamIndex) {
          options.push({ value: `src:${idx}`, label: `切换源: ${st.label}` });
        }
      });
      this._emit('qualitiesChanged', { mode: 'hls', options, selected });
    }

    _emitIosHlsQualities() {
      const options = [{ value: 'ioshls:master', label: '自动 (原生 ABR)' }];
      this.iosHlsVariants.forEach((v, idx) => {
        options.push({ value: `ioshls:${idx}`, label: v.label });
      });
      this._emitHlsQualities(options, this.iosHlsSelected);
    }

    _emitMultiSourceQualities() {
      const options = this.currentItemStreams.map((st, idx) => ({
        value: `src:${idx}`,
        label: st.label || `清晰度 ${idx + 1}`
      }));
      this._emit('qualitiesChanged', {
        mode: 'multi-source',
        options,
        selected: `src:${this.activeStreamIndex}`
      });
    }

    async selectQuality(value) {
      if (!value) return;
      const wasPlaying = this.source ? this.source.autoPlay : !this.video.paused;
      const prevTime = Number.isFinite(this.video.currentTime) ? this.video.currentTime : 0;
      if (value.startsWith('ioshls:') && this.iosHlsMasterUrl) {
        const key = value.slice(7);
        const targetUrl = key === 'master'
          ? this.iosHlsMasterUrl
          : (this.iosHlsVariants[Number(key)] && this.iosHlsVariants[Number(key)].url);
        if (!targetUrl) return;
        return this._loadStream(this.currentItemStreams[this.activeStreamIndex], {
          seekTo: prevTime, autoPlay: wasPlaying,
          variant: { url: targetUrl, levels: this.iosHlsVariants, value }
        });
      }
      if (value.startsWith('hls:') && this.hls) {
        const levelIndex = Number(value.slice(4));
        this.hls.currentLevel = levelIndex;
        const label = levelIndex === -1
          ? '自动自适应 (ABR)'
          : (this.hls.levels[levelIndex] && this.hls.levels[levelIndex].height
            ? `${this.hls.levels[levelIndex].height}P`
            : `档位 ${levelIndex + 1}`);
        this._emit('toast', { type: 'success', text: `已切换清晰度：${label}` });
        this._emit('telemetry', this.getTelemetry());
        return;
      }
      if (value.startsWith('src:')) {
        const idx = Number(value.slice(4));
        if (idx >= 0 && idx < this.currentItemStreams.length) {
          this.activeStreamIndex = idx;
          await this._loadStream(this.currentItemStreams[idx], { seekTo: prevTime, autoPlay: wasPlaying });
        }
      }
    }

    applyEnhancement(partial) {
      Object.assign(this.enhance, partial || {});
      const s = Math.max(0, Math.min(1, Number(this.enhance.sharpen) || 0));
      const c = Math.max(50, Math.min(200, Number(this.enhance.contrast) || 100));
      const b = Math.max(50, Math.min(200, Number(this.enhance.brightness) || 100));
      const sat = Math.max(0, Math.min(200, Number(this.enhance.saturation) || 100));

      const matrixEl = document.getElementById('sharpenMatrix');
      if (matrixEl) {
        const center = (1 + 4 * s).toFixed(3);
        const edge = (-s).toFixed(3);
        matrixEl.setAttribute('kernelMatrix', `0 ${edge} 0 ${edge} ${center} ${edge} 0 ${edge} 0`);
      }

      const filters = [];
      if (s > 0.01) filters.push('url(#videoSharpenFilter)');
      if (c !== 100) filters.push(`contrast(${c}%)`);
      if (b !== 100) filters.push(`brightness(${b}%)`);
      if (sat !== 100) filters.push(`saturate(${sat}%)`);
      this.video.style.filter = filters.length ? filters.join(' ') : 'none';
    }

    getCanvasFilterString() {
      if (!this.enhance.applyToExport) return 'none';
      const parts = [];
      if (this.enhance.contrast !== 100) parts.push(`contrast(${this.enhance.contrast}%)`);
      if (this.enhance.brightness !== 100) parts.push(`brightness(${this.enhance.brightness}%)`);
      if (this.enhance.saturation !== 100) parts.push(`saturate(${this.enhance.saturation}%)`);
      return parts.length ? parts.join(' ') : 'none';
    }

    applySpeed(rate, preservesPitch) {
      const clamped = Math.max(0.1, Math.min(4.0, Number(rate) || 1.0));
      this.playbackRate = Number(clamped.toFixed(2));
      if (typeof preservesPitch === 'boolean') {
        this.preservesPitch = preservesPitch;
      }
      this.video.playbackRate = this.playbackRate;
      if ('preservesPitch' in this.video) this.video.preservesPitch = this.preservesPitch;
      if ('mozPreservesPitch' in this.video) this.video.mozPreservesPitch = this.preservesPitch;
      if ('webkitPreservesPitch' in this.video) this.video.webkitPreservesPitch = this.preservesPitch;
      this._emit('speedChange', { speed: this.playbackRate, preservesPitch: this.preservesPitch });
    }

    togglePlay() {
      if (!this.video.src && !this.hls) return;
      if (this.video.paused || this.video.ended) {
        if (this.source) this.source.autoPlay = true;
        this._requestPlay();
      } else {
        if (this.source) {
          this.source.autoPlay = false;
          clearTimeout(this.source.timer);
          this._emit('loading', { loading: false });
        }
        this.video.pause();
      }
    }

    seekRelative(deltaSeconds) {
      if (!Number.isFinite(this.video.duration)) return;
      const target = Math.max(0, Math.min(this.video.duration, this.video.currentTime + deltaSeconds));
      this.video.currentTime = target;
    }

    stepFrame(direction) {
      if (!Number.isFinite(this.video.duration)) return;
      if (!this.video.paused) this.video.pause();
      const frameDuration = 1 / 30;
      const target = Math.max(0, Math.min(this.video.duration, this.video.currentTime + direction * frameDuration));
      this.video.currentTime = target;
    }

    getTimeInfo() {
      const v = this.video;
      const duration = Number.isFinite(v.duration) ? v.duration : 0;
      const current = Number.isFinite(v.currentTime) ? v.currentTime : 0;
      let bufferedEnd = 0;
      if (v.buffered && v.buffered.length > 0) {
        for (let i = 0; i < v.buffered.length; i++) {
          if (v.buffered.start(i) <= current + 0.5 && v.buffered.end(i) >= bufferedEnd) {
            bufferedEnd = v.buffered.end(i);
          }
        }
        if (!bufferedEnd) bufferedEnd = v.buffered.end(v.buffered.length - 1);
      }
      return { current, duration, bufferedEnd };
    }

    getTelemetry() {
      const v = this.video;
      const width = v.videoWidth || 0;
      const height = v.videoHeight || 0;
      let bitrateLabel = '--';
      if (this.hls && this.hls.levels && this.hls.levels.length) {
        const curIdx = this.hls.currentLevel >= 0 ? this.hls.currentLevel : this.hls.loadLevel;
        const lvl = this.hls.levels[curIdx];
        if (lvl) {
          const kbps = lvl.bitrate ? `${Math.round(lvl.bitrate / 1000)} kbps` : '';
          bitrateLabel = `${this.hls.autoLevelEnabled ? 'ABR ' : ''}${lvl.height ? lvl.height + 'P' : ''} ${kbps}`.trim();
        }
      } else if (this.currentItemStreams[this.activeStreamIndex]) {
        bitrateLabel = this.currentItemStreams[this.activeStreamIndex].label || '--';
      }

      let totalFrames = 0;
      let droppedFrames = 0;
      if (typeof v.getVideoPlaybackQuality === 'function') {
        const q = v.getVideoPlaybackQuality();
        totalFrames = q.totalVideoFrames || 0;
        droppedFrames = q.droppedVideoFrames || 0;
      }

      const t = this.getTimeInfo();
      const bufferAhead = Math.max(0, t.bufferedEnd - t.current);

      return {
        engine: this.decoderEngine,
        width,
        height,
        resolution: width && height ? `${width} × ${height}` : '--',
        bitrateLabel,
        totalFrames,
        droppedFrames,
        bufferAhead: `${bufferAhead.toFixed(1)} s`,
        codecs: this.codecsSummary,
        corsRestricted: this.corsRestricted
      };
    }
  }

  /**
   * 可设定截图与拼图工作室引擎
   */
  class ScreenshotStudio {
    constructor(player) {
      this.player = player;
      this.shots = [];
      this.clips = [];
      this.shotCounter = 0;
      this.clipCounter = 0;
      this.intervalTimer = null;
      this.intervalCaptured = 0;
      this.isSampling = false;
      this.isRecordingClip = false;
      this._stopClipFn = null;
      this.config = {
        format: 'image/png',
        quality: 0.92,
        scale: 'native',
        customWidth: 1600,
        watermark: true,
        watermarkPos: 'br',
        filenameTpl: '{title}_{time}_{res}',
        autoDownload: false
      };
    }

    updateConfig(partial) {
      Object.assign(this.config, partial);
    }

    _getExt(mime) {
      if (mime === 'image/jpeg') return 'jpg';
      if (mime === 'image/webp') return 'webp';
      return 'png';
    }

    _computeTargetDims(nativeW, nativeH) {
      if (this.config.scale === 'native') {
        return { width: nativeW, height: nativeH };
      }
      const targetW = this.config.scale === 'custom'
        ? Math.max(160, Math.min(7680, Number(this.config.customWidth) || nativeW))
        : Number(this.config.scale) || nativeW;
      const ratio = nativeH / nativeW;
      return { width: Math.round(targetW), height: Math.max(90, Math.round(targetW * ratio)) };
    }

    _drawWatermark(ctx, width, height, text) {
      const fontSize = Math.max(13, Math.round(height * 0.025));
      ctx.font = `600 ${fontSize}px Consolas, "Microsoft YaHei UI", monospace`;
      const metrics = ctx.measureText(text);
      const padX = Math.round(fontSize * 0.75);
      const padY = Math.round(fontSize * 0.45);
      const boxW = metrics.width + padX * 2;
      const boxH = fontSize + padY * 2;
      const margin = Math.max(12, Math.round(Math.min(width, height) * 0.022));

      let x = width - boxW - margin;
      let y = height - boxH - margin;
      if (this.config.watermarkPos === 'bl') { x = margin; y = height - boxH - margin; }
      else if (this.config.watermarkPos === 'tr') { x = width - boxW - margin; y = margin; }
      else if (this.config.watermarkPos === 'tl') { x = margin; y = margin; }

      ctx.save();
      ctx.fillStyle = 'rgba(6, 10, 18, 0.72)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = Math.max(1, fontSize / 16);
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x, y, boxW, boxH, 6) : ctx.rect(x, y, boxW, boxH);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(text, x + padX, y + boxH / 2 + 1);
      ctx.restore();
    }

    async captureCurrentFrame(overrideOpts) {
      const v = this.player.video;
      if (!v || !v.videoWidth || !v.videoHeight) {
        throw new Error('当前暂无已解码的视频画面，请先播放视频');
      }
      if (this.player.corsRestricted) {
        throw new Error('当前远端视频未开放 CORS 跨域权限，浏览器禁止 Canvas 导出画面。请使用内置/支持 CORS 的视频源或本地视频文件。');
      }

      const opts = Object.assign({}, this.config, overrideOpts || {});
      const { width, height } = this._computeTargetDims(v.videoWidth, v.videoHeight);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const cssFilter = this.player.getCanvasFilterString();
      if (cssFilter !== 'none' && 'filter' in ctx) {
        ctx.filter = cssFilter;
      }
      ctx.drawImage(v, 0, 0, width, height);
      if ('filter' in ctx) ctx.filter = 'none';

      // Apply pixel-level 3x3 unsharp mask convolution when sharpen is active (works across Chrome & iOS Safari)
      if (this.player.enhance.applyToExport && this.player.enhance.sharpen > 0.01) {
        try {
          applySharpenConvolution(ctx, width, height, this.player.enhance.sharpen * 0.75);
        } catch (_) {
          // ignore if canvas tainted
        }
      }

      const timestamp = Number.isFinite(v.currentTime) ? v.currentTime : 0;
      const formattedTime = formatTime(timestamp, true);
      const title = this.player.currentTitle || 'video';

      if (opts.watermark) {
        const shortTitle = title.length > 26 ? `${title.slice(0, 26)}…` : title;
        const wmText = `${shortTitle} | ${formattedTime} | ${width}×${height} | ${this.player.playbackRate.toFixed(2)}x`;
        this._drawWatermark(ctx, width, height, wmText);
      }

      let blob;
      try {
        blob = await new Promise((resolve, reject) => {
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('画布导出为空'))), opts.format, opts.quality);
        });
      } catch (err) {
        throw new Error('截图被浏览器跨域策略拦截（Canvas Tainted），请改用支持 CORS 的片源或本地视频');
      }

      this.shotCounter += 1;
      const actualMime = blob.type || opts.format || 'image/png';
      const ext = this._getExt(actualMime);
      const timeForFile = formattedTime.replace(/:/g, '-').replace(/\./g, '_');
      const rawName = (opts.filenameTpl || '{title}_{time}_{res}')
        .replace(/\{title\}/g, sanitizeFilename(title))
        .replace(/\{time\}/g, timeForFile)
        .replace(/\{res\}/g, `${width}x${height}`)
        .replace(/\{index\}/g, String(this.shotCounter).padStart(3, '0'));
      const filename = `${sanitizeFilename(rawName)}.${ext}`;

      const shot = {
        id: `shot-${Date.now()}-${this.shotCounter}`,
        index: this.shotCounter,
        blob,
        objectUrl: URL.createObjectURL(blob),
        timestamp,
        formattedTime,
        width,
        height,
        mimeType: actualMime,
        ext: ext.toUpperCase(),
        sizeBytes: blob.size,
        sizeLabel: formatSize(blob.size),
        filename,
        title
      };

      this.shots.unshift(shot);
      if (opts.autoDownload) {
        this.downloadShot(shot);
      }
      return shot;
    }

    canNativeShareFiles() {
      try {
        if (!navigator.share || !navigator.canShare || typeof File === 'undefined') return false;
        const probe = new File([new Uint8Array([0])], 'probe.png', { type: 'image/png' });
        return navigator.canShare({ files: [probe] });
      } catch (_) {
        return false;
      }
    }

    async shareOrSaveShot(shot) {
      if (!shot) return false;
      if (this.canNativeShareFiles()) {
        try {
          const file = new File([shot.blob], shot.filename, { type: shot.mimeType });
          await navigator.share({
            files: [file],
            title: shot.title || '视频截图'
          });
          return true;
        } catch (err) {
          if (err && err.name === 'AbortError') return false;
        }
      }
      this.downloadShot(shot);
      return false;
    }

    async shareOrSaveClip(clip) {
      if (!clip) return false;
      if (this.canNativeShareFiles()) {
        try {
          const file = new File([clip.blob], clip.filename, { type: clip.mimeType });
          await navigator.share({
            files: [file],
            title: clip.title || '短视频片段'
          });
          return true;
        } catch (err) {
          if (err && err.name === 'AbortError') return false;
        }
      }
      this.downloadClip(clip);
      return false;
    }

    downloadClip(clip) {
      if (!clip) return;
      const a = document.createElement('a');
      a.href = clip.objectUrl;
      a.download = clip.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    removeClip(id) {
      const idx = this.clips.findIndex((c) => c.id === id);
      if (idx >= 0) {
        URL.revokeObjectURL(this.clips[idx].objectUrl);
        this.clips.splice(idx, 1);
      }
    }

    clearClips() {
      this.clips.forEach((c) => URL.revokeObjectURL(c.objectUrl));
      this.clips = [];
    }

    async captureAtTimestamps(timestamps, onProgress) {
      const v = this.player.video;
      if (!v || !v.videoWidth || !Number.isFinite(v.duration) || v.duration <= 0) {
        throw new Error('请先加载具备有效时长的视频后再执行定点截图');
      }
      if (this.player.corsRestricted) {
        throw new Error('当前远端视频不支持 CORS 跨域截图，请改用内置源或本地视频');
      }
      if (this.isSampling || this.isRecordingClip) {
        throw new Error('当前正在执行抽帧或短视频录制，请稍候');
      }

      const validTimes = timestamps
        .map((t) => Math.max(0, Math.min(Math.max(0, v.duration - 0.05), Number(t))))
        .filter((t) => Number.isFinite(t));
      if (!validTimes.length) throw new Error('请至少提供 1 个有效时间点');

      this.isSampling = true;
      const wasPlaying = !v.paused;
      const originTime = v.currentTime;
      v.pause();

      const captured = [];
      try {
        for (let i = 0; i < validTimes.length; i++) {
          const target = validTimes[i];
          await new Promise((resolve) => {
            const onSeeked = () => {
              v.removeEventListener('seeked', onSeeked);
              requestAnimationFrame(() => requestAnimationFrame(resolve));
            };
            v.addEventListener('seeked', onSeeked);
            v.currentTime = target;
          });
          const shot = await this.captureCurrentFrame({ autoDownload: false });
          captured.push(shot);
          if (typeof onProgress === 'function') onProgress(i + 1, validTimes.length, shot);
        }
      } finally {
        v.currentTime = originTime;
        if (wasPlaying) v.play().catch(() => {});
        this.isSampling = false;
      }
      return captured;
    }

    stopClipRecording() {
      if (typeof this._stopClipFn === 'function') {
        this._stopClipFn();
      }
    }

    async recordClipRange(startSec, endSec, qualityOption, onProgress) {
      const v = this.player.video;
      if (!v || !v.videoWidth || !Number.isFinite(v.duration) || v.duration <= 0.2) {
        throw new Error('请先加载有效视频后再截取短视频');
      }
      if (this.player.corsRestricted) {
        throw new Error('当前远端视频未开启 CORS，浏览器禁止录制画布，请改用内置源或本地视频');
      }
      if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) {
        throw new Error('当前浏览器不支持 MediaRecorder 短视频录制（iPhone 需 iOS 14.5 及以上）');
      }
      if (this.isRecordingClip || this.isSampling) {
        throw new Error('已有录制或抽帧任务进行中');
      }

      const start = Math.max(0, Math.min(v.duration - 0.1, Number(startSec) || 0));
      const end = Math.max(start + 0.3, Math.min(v.duration, Number(endSec) || Math.min(v.duration, start + 3)));
      const clipDuration = end - start;

      // Compute export resolution
      let width = v.videoWidth;
      let height = v.videoHeight;
      if (qualityOption === '720' || qualityOption === '480') {
        const maxSide = Number(qualityOption);
        const longest = Math.max(width, height);
        if (longest > maxSide) {
          const ratio = maxSide / longest;
          width = Math.round((width * ratio) / 2) * 2;
          height = Math.round((height * ratio) / 2) * 2;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(160, width);
      canvas.height = Math.max(120, height);
      const ctx = canvas.getContext('2d');

      const mimeCandidates = isIOS
        ? ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']
        : ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
      const mimeType = typeof MediaRecorder.isTypeSupported === 'function'
        ? (mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '')
        : '';

      const canvasStream = canvas.captureStream(30);
      const tracks = [...canvasStream.getVideoTracks()];
      let hasAudio = false;
      try {
        const vStream = typeof v.captureStream === 'function'
          ? v.captureStream()
          : (typeof v.mozCaptureStream === 'function' ? v.mozCaptureStream() : null);
        if (vStream) {
          const audioTracks = vStream.getAudioTracks();
          if (audioTracks && audioTracks.length) {
            tracks.push(audioTracks[0]);
            hasAudio = true;
          }
        }
      } catch (_) {
        // Audio capture optional
      }

      const combinedStream = new MediaStream(tracks);
      const bitrate = Math.max(canvas.width, canvas.height) >= 1280 ? 3600000 : 2000000;
      const recorder = new MediaRecorder(
        combinedStream,
        mimeType ? { mimeType, videoBitsPerSecond: bitrate } : undefined
      );
      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const prevRate = this.player.playbackRate;
      const prevTime = v.currentTime;
      const wasPaused = v.paused;

      this.isRecordingClip = true;
      v.pause();
      this.player.applySpeed(1.0);

      // Seek to start A
      await new Promise((resolve) => {
        const onSeeked = () => {
          v.removeEventListener('seeked', onSeeked);
          requestAnimationFrame(resolve);
        };
        v.addEventListener('seeked', onSeeked);
        v.currentTime = start;
      });

      return new Promise((resolve, reject) => {
        let rafId = 0;
        let stopped = false;

        const finish = () => {
          if (stopped) return;
          stopped = true;
          cancelAnimationFrame(rafId);
          v.pause();
          if (recorder.state !== 'inactive') {
            try { recorder.stop(); } catch (_) {}
          }
        };

        this._stopClipFn = finish;

        recorder.onerror = (e) => {
          finish();
          this.isRecordingClip = false;
          this._stopClipFn = null;
          this.player.applySpeed(prevRate);
          reject(e.error || new Error('短视频录制失败'));
        };

        recorder.onstop = () => {
          this.isRecordingClip = false;
          this._stopClipFn = null;
          this.player.applySpeed(prevRate);
          v.currentTime = prevTime;
          if (!wasPaused) v.play().catch(() => {});

          const actualMime = recorder.mimeType || mimeType || (isIOS ? 'video/mp4' : 'video/webm');
          const ext = actualMime.includes('mp4') ? 'mp4' : 'webm';
          const blob = new Blob(chunks, { type: actualMime });
          if (!blob.size) {
            reject(new Error('录制的短视频为空，请确认视频处于可播放状态'));
            return;
          }

          this.clipCounter += 1;
          const title = this.player.currentTitle || 'short_clip';
          const rangeTag = `${formatTime(start, false).replace(/:/g, '-')}_${formatTime(end, false).replace(/:/g, '-')}`;
          const filename = `${sanitizeFilename(title)}_clip_${rangeTag}.${ext}`;

          const clip = {
            id: `clip-${Date.now()}-${this.clipCounter}`,
            title,
            start,
            end,
            duration: Math.max(0.1, end - start),
            rangeLabel: `${formatTime(start, true)} → ${formatTime(end, true)}`,
            width: canvas.width,
            height: canvas.height,
            mimeType: actualMime,
            ext: ext.toUpperCase(),
            hasAudio,
            blob,
            objectUrl: URL.createObjectURL(blob),
            sizeBytes: blob.size,
            sizeLabel: formatSize(blob.size),
            filename
          };
          this.clips.unshift(clip);
          resolve(clip);
        };

        const drawLoop = () => {
          if (stopped) return;
          const cssFilter = this.player.getCanvasFilterString();
          if (cssFilter !== 'none' && 'filter' in ctx) ctx.filter = cssFilter;
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          if ('filter' in ctx) ctx.filter = 'none';

          if (this.config.watermark) {
            const cur = Number.isFinite(v.currentTime) ? v.currentTime : start;
            const wm = `${(this.player.currentTitle || 'clip').slice(0, 20)} | ${formatTime(cur, true)}`;
            this._drawWatermark(ctx, canvas.width, canvas.height, wm);
          }

          const elapsed = Math.max(0, (v.currentTime || start) - start);
          const pct = Math.min(100, Math.round((elapsed / clipDuration) * 100));
          if (typeof onProgress === 'function') {
            onProgress(elapsed, clipDuration, pct);
          }

          if (v.currentTime >= end - 0.03 || v.ended) {
            finish();
            return;
          }
          rafId = requestAnimationFrame(drawLoop);
        };

        recorder.start(250);
        v.play().then(() => {
          rafId = requestAnimationFrame(drawLoop);
        }).catch((err) => {
          finish();
          reject(new Error(`无法开始播放录制：${err.message || '请点击播放后再试'}`));
        });
      });
    }

    downloadShot(shot) {
      if (!shot) return;
      const a = document.createElement('a');
      a.href = shot.objectUrl;
      a.download = shot.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    removeShot(id) {
      const idx = this.shots.findIndex((s) => s.id === id);
      if (idx >= 0) {
        URL.revokeObjectURL(this.shots[idx].objectUrl);
        this.shots.splice(idx, 1);
      }
    }

    clearAll() {
      this.shots.forEach((s) => URL.revokeObjectURL(s.objectUrl));
      this.shots = [];
    }

    startInterval(intervalSec, maxCount, onCapture, onStop) {
      this.stopInterval();
      const ms = Math.max(500, (Number(intervalSec) || 3) * 1000);
      const limit = Math.max(0, Number(maxCount) || 0);
      this.intervalCaptured = 0;

      const runOne = async () => {
        if (this.player.video.paused || this.player.video.ended) return;
        try {
          const shot = await this.captureCurrentFrame();
          this.intervalCaptured += 1;
          if (typeof onCapture === 'function') onCapture(shot, this.intervalCaptured, limit);
          if (limit > 0 && this.intervalCaptured >= limit) {
            this.stopInterval();
            if (typeof onStop === 'function') onStop('已达到设定最大截图张数');
          }
        } catch (err) {
          this.stopInterval();
          if (typeof onStop === 'function') onStop(err.message || '定时截图已中止');
        }
      };

      this.intervalTimer = setInterval(runOne, ms);
      // Grab first frame immediately if playing
      if (!this.player.video.paused) runOne();
    }

    stopInterval() {
      if (this.intervalTimer) {
        clearInterval(this.intervalTimer);
        this.intervalTimer = null;
      }
    }

    isIntervalRunning() {
      return Boolean(this.intervalTimer);
    }

    async runUniformSample(count, onProgress) {
      const v = this.player.video;
      if (!v || !v.videoWidth || !Number.isFinite(v.duration) || v.duration <= 0.5) {
        throw new Error('请先加载一个具备有效总时长的视频后再执行全片均匀采样');
      }
      if (this.player.corsRestricted) {
        throw new Error('当前远端视频不支持 CORS 跨域截图，无法进行自动抽帧');
      }
      if (this.isSampling) throw new Error('正在执行采样，请稍候');

      this.isSampling = true;
      const wasPlaying = !v.paused;
      const originTime = v.currentTime;
      v.pause();

      const total = Math.max(2, Math.min(24, Number(count) || 9));
      const start = v.duration * 0.04;
      const end = v.duration * 0.96;
      const captured = [];

      try {
        for (let i = 0; i < total; i++) {
          const targetTime = total === 1 ? v.duration * 0.5 : start + ((end - start) * i) / (total - 1);
          await new Promise((resolve) => {
            const onSeeked = () => {
              v.removeEventListener('seeked', onSeeked);
              requestAnimationFrame(() => requestAnimationFrame(resolve));
            };
            v.addEventListener('seeked', onSeeked);
            v.currentTime = targetTime;
          });
          const shot = await this.captureCurrentFrame({ autoDownload: false });
          captured.push(shot);
          if (typeof onProgress === 'function') onProgress(i + 1, total, shot);
        }
      } finally {
        v.currentTime = originTime;
        if (wasPlaying) v.play().catch(() => {});
        this.isSampling = false;
      }
      return captured;
    }

    async exportStoryboard(columns) {
      if (!this.shots.length) throw new Error('画廊为空，请先截取画面');
      const ordered = [...this.shots].sort((a, b) => a.timestamp - b.timestamp);
      const cols = Math.max(2, Math.min(4, Number(columns) || 3));
      const rows = Math.ceil(ordered.length / cols);

      const tileW = 480;
      const aspect = ordered[0].height / ordered[0].width || (9 / 16);
      const tileH = Math.round(tileW * aspect);
      const gap = 14;
      const headerH = 74;
      const pad = 18;

      const canvas = document.createElement('canvas');
      canvas.width = pad * 2 + cols * tileW + (cols - 1) * gap;
      canvas.height = headerH + pad + rows * tileH + (rows - 1) * gap + pad;
      const ctx = canvas.getContext('2d');

      // Studio dark background
      ctx.fillStyle = '#0b0e14';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Header
      ctx.fillStyle = '#121722';
      ctx.fillRect(0, 0, canvas.width, headerH);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, headerH - 2, canvas.width, 2);

      const title = ordered[0].title || this.player.currentTitle || '媒体拼图';
      ctx.fillStyle = '#eef2f8';
      ctx.font = '700 22px "Microsoft YaHei UI", sans-serif';
      ctx.fillText(title.slice(0, 60), pad, 34);

      ctx.fillStyle = '#9aa7bd';
      ctx.font = '14px Consolas, monospace';
      const nowStr = new Date().toLocaleString('zh-CN');
      ctx.fillText(
        `Storyboard: ${ordered.length} frames (${cols}×${rows})  |  Source: ${ordered[0].width}×${ordered[0].height}  |  Generated: ${nowStr}`,
        pad,
        58
      );

      // Load images and draw grid
      const loadImg = (url) => new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
      });

      for (let i = 0; i < ordered.length; i++) {
        const shot = ordered[i];
        const img = await loadImg(shot.objectUrl);
        const r = Math.floor(i / cols);
        const c = i % cols;
        const x = pad + c * (tileW + gap);
        const y = headerH + pad + r * (tileH + gap);

        ctx.drawImage(img, x, y, tileW, tileH);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, tileW - 1, tileH - 1);

        // Timestamp pill
        const badge = `#${i + 1}  ${shot.formattedTime}`;
        ctx.font = '600 13px Consolas, monospace';
        const tw = ctx.measureText(badge).width + 14;
        ctx.fillStyle = 'rgba(4, 7, 12, 0.78)';
        ctx.fillRect(x + 8, y + 8, tw, 22);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(badge, x + 15, y + 23);
      }

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${sanitizeFilename(title)}_storyboard_${ordered.length}frames.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
  }

  global.MediaPlayerEngine = {
    OnlineDecoderPlayer,
    ScreenshotStudio,
    formatTime,
    parseTimeInput,
    formatSize,
    isIOS
  };
})(window);
