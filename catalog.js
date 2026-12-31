/**
 * catalog.js
 * 合规媒体检索与片单管理引擎
 * 支持：
 * 1. 内置开源 / 公共领域演示片单（含多清晰度 HLS、MP4、离线合成测试流与合规磁力链）
 * 2. 维基共享、Internet Archive 和 Dailymotion 实时视频检索
 * 3. 用户自定义片单（本地增删、JSON/M3U8 导入导出、可选自建 JSON 检索 API）
 */
(function (global) {
  'use strict';

  const STORAGE_ITEMS_KEY = 'mediadeck_custom_catalog_v1';
  const STORAGE_API_KEY = 'mediadeck_custom_api_v1';

  const BUILTIN_CATALOG = [
    {
      id: 'builtin-bbb',
      title: 'Big Buck Bunny（大雄兔 · 多清晰度 HLS 演示）',
      aliases: ['big buck bunny', 'bbb', '大雄兔', '兔子', 'blender', 'hls', '1080p', '开源动画', '演示'],
      source: 'builtin',
      sourceLabel: '开源演示库',
      license: 'CC BY 3.0',
      year: '2008',
      description: 'Blender 基金会开源动画短片。提供多码率 HLS 自适应流（可在线切换清晰度）与 MP4 直链，适合测试在线解码、倍速与高清截图。',
      streams: [
        {
          label: 'HLS 自适应 (多清晰度)',
          url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
          type: 'hls'
        },
        {
          label: '720P MP4（Blender）',
          url: 'https://video.blender.org/object-storage/web_videos/bf1f3fb5-b119-4f9f-9930-8e20e892b898-720.mp4',
          type: 'mp4'
        }
      ],
      magnet: '',
      archiveId: 'BigBuckBunny_124',
      downloadUrl: 'https://peach.blender.org/download/',
      downloadLabel: '官方开源下载页'
    },
    {
      id: 'builtin-sintel',
      title: 'Sintel（辛特尔 · Blender 开源电影）',
      aliases: ['sintel', '辛特尔', 'blender', '开源电影', '奇幻', '磁力', 'magnet', 'mp4', '720p'],
      source: 'builtin',
      sourceLabel: '开源演示库',
      license: 'CC BY 3.0',
      year: '2010',
      description: 'Blender 开源 3D 奇幻动画短片。提供 Blender 官方 720P MP4、WebTorrent 备用直链及开源磁力链。',
      streams: [
        {
          label: '720P MP4（Blender）',
          url: 'https://video.blender.org/object-storage/web_videos/0eb052d0-fd51-43e6-aa33-ecdbf77a5d40-720.mp4',
          type: 'mp4'
        },
        {
          label: '备用 MP4（WebTorrent）',
          url: 'https://webtorrent.io/torrents/Sintel/Sintel.mp4',
          type: 'mp4'
        }
      ],
      magnet: 'magnet:?xt=urn:btih:08ada5a7a6183aae1e09d831df6748d566095a10&dn=Sintel&tr=wss%3A%2F%2Ftracker.openwebtorrent.com&tr=udp%3A%2F%2Ftracker.leechers-paradise.org%3A6969&ws=https%3A%2F%2Fwebtorrent.io%2Ftorrents%2F',
      archiveId: 'Sintel',
      downloadUrl: 'https://durian.blender.org/download/',
      downloadLabel: '官方开源下载页'
    },
    {
      id: 'builtin-tos',
      title: 'Tears of Steel（钢铁之泪 · 开源科幻短片）',
      aliases: ['tears of steel', '钢铁之泪', '科幻', 'blender', '4k', 'hls', '实拍'],
      source: 'builtin',
      sourceLabel: '开源演示库',
      license: 'CC BY 3.0',
      year: '2012',
      description: 'Blender 基金会实拍 + CG 开源科幻短片，含 Unified Streaming 官方多清晰度 HLS 自适应流与 MP4 直链。',
      streams: [
        {
          label: 'HLS 自适应 (多清晰度)',
          url: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
          type: 'hls'
        },
        {
          label: '720P MP4（Blender）',
          url: 'https://video.blender.org/object-storage/web_videos/8533ea43-4271-4a57-9694-e9d0b35e1aa1-720.mp4',
          type: 'mp4'
        }
      ],
      magnet: '',
      archiveId: 'Tears-of-Steel',
      downloadUrl: 'https://mango.blender.org/download/',
      downloadLabel: '官方开源下载页'
    },
    {
      id: 'builtin-ed',
      title: 'Elephants Dream（大象之梦 · Blender 开源动画）',
      aliases: ['elephants dream', '大象之梦', 'blender', '开源动画', '短片'],
      source: 'builtin',
      sourceLabel: '开源演示库',
      license: 'CC BY 2.5',
      year: '2006',
      description: '全球首部开源 3D 动画电影，适合测试标准 MP4 浏览器解码、逐帧定位与截图拼图。',
      streams: [
        {
          label: '720P MP4（Blender）',
          url: 'https://video.blender.org/object-storage/web_videos/cccc3e60-0291-4ecc-aa56-39b2e2c7d0d5-720.mp4',
          type: 'mp4'
        },
        {
          label: '备用 MP4（Internet Archive）',
          url: 'https://archive.org/download/ElephantsDream/ed_hd.mp4',
          type: 'mp4'
        }
      ],
      magnet: '',
      archiveId: 'ElephantsDream',
      downloadUrl: 'https://orange.blender.org/download/',
      downloadLabel: '官方开源下载页'
    },
    {
      id: 'builtin-synthetic',
      title: '本地实时合成多清晰度测试流（零网络离线可用）',
      aliases: ['测试', '离线', 'test', 'synthetic', '1080p', '720p', '480p', '演示', '本地'],
      source: 'builtin',
      sourceLabel: '离线内置引擎',
      license: 'Local Generated',
      year: 'Live',
      description: '直接在浏览器内实时渲染生成含动态时间码、广播彩条、运动色块和帧号的多清晰度视频流，断网环境下也能完整验证清晰度切换、倍速播放与截图导出。',
      streams: [
        { label: '1080P 离线流', url: 'synthetic://1080p', type: 'synthetic', width: 1920, height: 1080 },
        { label: '720P 离线流', url: 'synthetic://720p', type: 'synthetic', width: 1280, height: 720 },
        { label: '480P 离线流', url: 'synthetic://480p', type: 'synthetic', width: 854, height: 480 }
      ],
      magnet: '',
      downloadUrl: '',
      downloadLabel: ''
    }
  ];

  const PUBLIC_TRACKERS = [
    'udp://tracker.opentrackr.org:1337/announce',
    'udp://open.stealth.si:80/announce',
    'wss://tracker.openwebtorrent.com'
  ];

  let hasLocalRelay = false;
  let serverHealthInfo = { ok: false, lanMode: false, lanUrls: [], port: 8790, staticHost: false };

  function isLikelyLocalServerHost(hostname) {
    const h = String(hostname || '').toLowerCase();
    if (!h) return false;
    if (h === 'localhost' || h === '127.0.0.1' || h === '[::1]') return true;
    // IPv4 numeric host (local LAN server)
    return /^\d{1,3}(\.\d{1,3}){3}$/.test(h);
  }

  async function detectLocalRelay() {
    if (window.location.protocol === 'file:') {
      hasLocalRelay = false;
      serverHealthInfo = { ok: false, lanMode: false, lanUrls: [], port: 8790, staticHost: false };
      return serverHealthInfo;
    }
    if (!isLikelyLocalServerHost(window.location.hostname)) {
      // Static public host (e.g. GitHub Pages): do not probe /api/health to avoid 404
      hasLocalRelay = false;
      serverHealthInfo = { ok: false, lanMode: false, lanUrls: [], port: 0, staticHost: true };
      return serverHealthInfo;
    }
    try {
      const resp = await fetchWithTimeout('/api/health', 1800);
      if (resp.ok) {
        const data = await resp.json();
        hasLocalRelay = Boolean(data && data.ok);
        serverHealthInfo = {
          ok: hasLocalRelay,
          lanMode: Boolean(data && data.lanMode),
          lanUrls: Array.isArray(data && data.lanUrls) ? data.lanUrls : [],
          port: (data && data.port) || 8790,
          staticHost: false
        };
        return serverHealthInfo;
      }
    } catch (_) {
      // ignore
    }
    hasLocalRelay = false;
    serverHealthInfo = { ok: false, lanMode: false, lanUrls: [], port: 8790, staticHost: false };
    return serverHealthInfo;
  }

  function fetchWithTimeout(url, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || 8000);
    return fetch(url, { signal: controller.signal }).finally(() => clearTimeout(timer));
  }

  function normalizeText(str) {
    return String(str || '').toLowerCase().trim();
  }

  function matchesQuery(item, query) {
    const q = normalizeText(query);
    if (!q) return true;
    const tokens = q.split(/\s+/).filter(Boolean);
    const haystack = normalizeText([
      item.title,
      item.description,
      item.year,
      item.license,
      ...(item.aliases || [])
    ].join(' '));
    return tokens.every((t) => haystack.includes(t));
  }

  /* ================= Custom Catalog Persistence ================= */
  function loadCustomItems() {
    try {
      const raw = localStorage.getItem(STORAGE_ITEMS_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.map(normalizeCustomItem).filter(Boolean) : [];
    } catch (_) {
      return [];
    }
  }

  function saveCustomItems(items) {
    localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(items));
  }

  function getCustomApiEndpoint() {
    try {
      return localStorage.getItem(STORAGE_API_KEY) || '';
    } catch (_) {
      return '';
    }
  }

  function setCustomApiEndpoint(url) {
    const cleaned = String(url || '').trim();
    if (!cleaned) {
      localStorage.removeItem(STORAGE_API_KEY);
    } else {
      localStorage.setItem(STORAGE_API_KEY, cleaned);
    }
  }

  function guessStreamType(url) {
    const u = String(url || '').toLowerCase();
    if (u.startsWith('synthetic://')) return 'synthetic';
    if (u.includes('.m3u8')) return 'hls';
    if (u.includes('.mpd')) return 'dash';
    if (u.includes('.webm')) return 'webm';
    if (u.includes('.ogv')) return 'ogv';
    return 'mp4';
  }

  function normalizeCustomItem(raw, idx) {
    if (!raw || !raw.title) return null;
    const streams = [];
    if (Array.isArray(raw.streams)) {
      raw.streams.forEach((s, i) => {
        if (s && s.url) {
          streams.push({
            label: s.label || `线路 ${i + 1}`,
            url: String(s.url).trim(),
            type: s.type || guessStreamType(s.url)
          });
        }
      });
    } else if (raw.url || raw.streamUrl) {
      const u = String(raw.url || raw.streamUrl).trim();
      streams.push({
        label: raw.quality || raw.label || '在线播放',
        url: u,
        type: guessStreamType(u)
      });
    }

    return {
      id: raw.id || `custom-${Date.now()}-${idx || Math.random().toString(36).slice(2, 7)}`,
      title: String(raw.title).trim(),
      aliases: Array.isArray(raw.aliases) ? raw.aliases : [],
      source: 'custom',
      sourceLabel: raw.sourceLabel || '自定义片单',
      license: raw.license || 'Custom',
      year: raw.year ? String(raw.year) : '',
      description: String(raw.description || '').trim(),
      streams,
      magnet: String(raw.magnet || '').trim(),
      torrentUrl: String(raw.torrentUrl || '').trim(),
      downloadUrl: String(raw.downloadUrl || '').trim(),
      downloadLabel: raw.downloadLabel || '直链下载'
    };
  }

  function addCustomItem(itemInput) {
    const list = loadCustomItems();
    const normalized = normalizeCustomItem(itemInput, list.length);
    if (!normalized) throw new Error('资源名称不能为空');
    list.unshift(normalized);
    saveCustomItems(list);
    return normalized;
  }

  function parseM3UPlaylist(text) {
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const items = [];
    let pendingTitle = '';
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.startsWith('#EXTINF')) {
        const commaIdx = line.indexOf(',');
        pendingTitle = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : '';
      } else if (!line.startsWith('#')) {
        if (/^https?:\/\//i.test(line) || /^magnet:\?/i.test(line)) {
          const isMagnet = /^magnet:\?/i.test(line);
          const fallbackTitle = pendingTitle || `导入条目 ${items.length + 1}`;
          items.push(normalizeCustomItem({
            title: fallbackTitle,
            streams: isMagnet ? [] : [{ label: guessStreamType(line).toUpperCase(), url: line, type: guessStreamType(line) }],
            magnet: isMagnet ? line : '',
            description: '通过 M3U/M3U8 列表导入'
          }, items.length));
          pendingTitle = '';
        }
      }
    }
    return items.filter(Boolean);
  }

  function importCatalogText(filename, text) {
    const lower = String(filename || '').toLowerCase();
    let parsed = [];
    if (lower.endsWith('.json') || text.trim().startsWith('[') || text.trim().startsWith('{')) {
      const data = JSON.parse(text);
      const rawList = Array.isArray(data) ? data : (Array.isArray(data.items) ? data.items : []);
      parsed = rawList.map(normalizeCustomItem).filter(Boolean);
    } else {
      parsed = parseM3UPlaylist(text);
    }
    if (!parsed.length) {
      throw new Error('未在文件中解析到有效媒体条目');
    }
    const existing = loadCustomItems();
    const merged = [...parsed, ...existing];
    saveCustomItems(merged);
    return parsed.length;
  }

  function getTemplateJson() {
    return JSON.stringify({
      items: [
        {
          title: '示例：自建演示视频（多清晰度）',
          year: '2026',
          license: 'Internal / CC',
          description: '支持配置多个清晰度在线播放流以及合规磁力链或下载地址',
          streams: BUILTIN_CATALOG[0].streams,
          magnet: '',
          downloadUrl: 'https://peach.blender.org/download/'
        }
      ]
    }, null, 2);
  }

  /* ================= Internet Archive Public-Domain Search ================= */
  function buildArchiveMagnet(identifier, title, btih) {
    if (!btih) return '';
    const params = [
      `xt=urn:btih:${encodeURIComponent(btih)}`,
      `dn=${encodeURIComponent(title || identifier)}`
    ];
    PUBLIC_TRACKERS.forEach((tr) => {
      params.push(`tr=${encodeURIComponent(tr)}`);
    });
    params.push(`ws=${encodeURIComponent(`https://archive.org/download/${identifier}/`)}`);
    return `magnet:?${params.join('&')}`;
  }

  function inferHeightLabel(fileObj) {
    const h = Number(fileObj.height || 0);
    const name = String(fileObj.name || '');
    if (h >= 2000 || /2160|4k/i.test(name)) return '4K';
    if (h >= 1000 || /1080/i.test(name)) return '1080P';
    if (h >= 680 || /720/i.test(name)) return '720P';
    if (h >= 440 || /480|512/i.test(name)) return '480P';
    if (h > 0) return `${h}P`;
    return '标清';
  }

  function formatBytes(bytes) {
    const n = Number(bytes || 0);
    if (!n || Number.isNaN(n)) return '';
    if (n >= 1024 * 1024 * 1024) return `${(n / (1024 ** 3)).toFixed(2)} GB`;
    if (n >= 1024 * 1024) return `${(n / (1024 ** 2)).toFixed(1)} MB`;
    return `${Math.round(n / 1024)} KB`;
  }

  async function resolveArchiveItemDetails(identifier, fallbackTitle) {
    const safeId = encodeURIComponent(identifier);
    const url = hasLocalRelay
      ? `/api/archive-meta?id=${safeId}`
      : `https://archive.org/metadata/${safeId}`;

    const resp = await fetchWithTimeout(url, 9000);
    if (!resp.ok) throw new Error(`Archive 元数据获取失败 (${resp.status})`);
    const data = await resp.json();
    const files = (Array.isArray(data.files) ? data.files : [])
      .filter((f) => f && f.name && !/^(true|1|yes)$/i.test(f.private));

    // Extract direct playable MP4 / WebM / OGV streams
    const playable = files
      .filter((f) => {
        const lower = f.name.toLowerCase();
        return (lower.endsWith('.mp4') || lower.endsWith('.webm') || lower.endsWith('.ogv')) && !lower.includes('_thumb');
      })
      .map((f) => {
        const lower = f.name.toLowerCase();
        const ext = lower.endsWith('.webm') ? 'WebM' : (lower.endsWith('.ogv') ? 'OGV' : 'MP4');
        const height = Number(f.height || 0);
        const size = Number(f.size || 0);
        const encodedPath = f.name.split('/').map(encodeURIComponent).join('/');
        return {
          label: `${inferHeightLabel(f)} ${ext}${size ? ` (${formatBytes(size)})` : ''}`,
          url: `https://archive.org/download/${safeId}/${encodedPath}`,
          type: ext.toLowerCase(),
          height,
          size
        };
      })
      .sort((a, b) => Number(b.type === 'mp4') - Number(a.type === 'mp4') || b.height - a.height || b.size - a.size)
      .slice(0, 5);

    // Extract official .torrent and btih infohash for public-domain magnet
    const torrentFile = files.find((f) => f.name.toLowerCase().endsWith('.torrent'));
    const btih = (torrentFile && torrentFile.btih) || (data.metadata && data.metadata.btih) || '';
    const torrentUrl = torrentFile
      ? `https://archive.org/download/${safeId}/${torrentFile.name.split('/').map(encodeURIComponent).join('/')}`
      : '';
    const title = (data.metadata && data.metadata.title) || fallbackTitle || identifier;
    const magnet = buildArchiveMagnet(identifier, title, btih);

    return {
      title: Array.isArray(title) ? title[0] : title,
      streams: playable,
      torrentUrl,
      magnet,
      resolved: true
    };
  }

  /* ================= Network video search ================= */
  const PAGE_SIZE = 8;

  async function readSearchJson(url, signal) {
    const controller = new AbortController();
    const cancel = () => controller.abort();
    if (signal?.aborted) cancel();
    signal?.addEventListener('abort', cancel, { once: true });
    const timer = setTimeout(cancel, 11500);
    try {
      const resp = await fetch(url, { signal: controller.signal });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      if (data.error) throw new Error(data.error.code || '接口暂不可用');
      return data;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
    }
  }

  async function searchInternetArchive(query, page, signal) {
    const words = query.replace(/["\\]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return { items: [] };
    const terms = words.map((word) => `"${word}"`).join(' AND ');
    const params = new URLSearchParams({ q: query, rows: PAGE_SIZE, page });
    if (!hasLocalRelay) {
      params.set('q', `mediatype:movies AND -access-restricted-item:true AND (title:(${terms}) OR subject:(${terms}))`);
      for (const field of ['identifier', 'title', 'year', 'description']) params.append('fl[]', field);
      params.append('sort[]', 'downloads desc');
      params.append('sort[]', 'identifier asc');
      params.set('output', 'json');
    }
    const base = hasLocalRelay ? '/api/archive-search' : 'https://archive.org/advancedsearch.php';
    const { response } = await readSearchJson(`${base}?${params}`, signal);
    const items = response.docs.filter((doc) => doc.identifier).map((doc) => {
      const desc = Array.isArray(doc.description) ? doc.description[0] : doc.description;
      return {
        id: `archive-${doc.identifier}`, archiveId: doc.identifier,
        title: (Array.isArray(doc.title) ? doc.title[0] : doc.title) || doc.identifier,
        source: 'archive', sourceLabel: 'Internet Archive', year: doc.year,
        description: String(desc || '').replace(/<[^>]+>|(?:Source:\s*)?https?:\/\/\S+/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 260)
          || '可用的视频文件和访问权限以馆藏页为准。',
        streams: [],
        downloadUrl: `https://archive.org/details/${encodeURIComponent(doc.identifier)}`,
        downloadLabel: '馆藏页'
      };
    });
    return { items, next: page * PAGE_SIZE < response.numFound ? page + 1 : null };
  }

  function durationLabel(seconds) {
    const n = Math.round(Number(seconds));
    if (!n || n < 0) return '';
    const hh = Math.floor(n / 3600);
    return [hh || null, Math.floor(n / 60) % 60, n % 60]
      .filter((v) => v !== null).map((v) => String(v).padStart(2, '0')).join(':');
  }

  async function searchDailymotion(query, page, signal) {
    const params = new URLSearchParams({
      search: query, family_filter: 'true', sort: 'relevance', page, limit: PAGE_SIZE,
      fields: 'id,title,duration,owner.screenname,explicit'
    });
    const data = await readSearchJson(`https://api.dailymotion.com/videos?${params}`, signal);
    const items = data.list.filter((v) => !v.explicit && /^[a-z0-9]+$/i.test(v.id)).map((v) => ({
      id: `dm-${v.id}`, source: 'dailymotion', sourceLabel: 'Dailymotion', title: v.title,
      description: [v['owner.screenname'], durationLabel(v.duration)].filter(Boolean).join(' · '),
      watchUrl: `https://www.dailymotion.com/video/${v.id}`
    }));
    return { items, next: data.has_more ? page + 1 : null };
  }

  function commonsItem(page) {
    const info = page.videoinfo?.[0];
    if (!info) return null;
    const streams = [];
    const variants = (info.derivatives || []).filter((v) =>
      /^video\/(webm|mp4)/i.test(v.type) && /^https:\/\/upload\.wikimedia\.org\//.test(v.src));
    // Prefer a small, playable rendition, then offer the original and a lower bitrate.
    const standard = variants.find((v) => v.height === 480) || variants.find((v) => v.height === 360);
    const low = variants.find((v) => v.height === 240);
    function add(url, label) {
      if (!/^https:\/\/upload\.wikimedia\.org\//.test(url) || streams.some((s) => s.url === url)) return;
      streams.push({ url, label, type: guessStreamType(url) });
    }
    if (standard) add(standard.src, `${standard.height}P 在线播放`);
    if (/\.(webm|ogv|mp4)(?:$|\?)/i.test(info.url)) add(info.url, '原画');
    if (low) add(low.src, '240P');
    if (!streams.length && variants.length) add(variants[0].src, '在线播放');
    const pageUrl = `https://commons.wikimedia.org/wiki/Special:Redirect/page/${page.pageid}`;
    return {
      id: `commons-${page.pageid}`, source: 'commons', sourceLabel: '维基共享',
      title: page.title.replace(/^File:/, '').replace(/\.[^.]{2,5}$/, ''),
      description: [durationLabel(info.duration), info.width && `${info.width} × ${info.height}`, formatBytes(info.size)].filter(Boolean).join(' · '),
      streams, downloadUrl: streams.length ? pageUrl : '', downloadLabel: '来源和许可',
      watchUrl: streams.length ? '' : pageUrl
    };
  }

  async function searchCommons(query, page, signal) {
    const params = new URLSearchParams({
      action: 'query', format: 'json', formatversion: 2, origin: '*',
      generator: 'search', gsrnamespace: 6, gsrsearch: `${query} filetype:video`,
      gsrlimit: PAGE_SIZE, gsroffset: (page - 1) * PAGE_SIZE,
      prop: 'videoinfo', viprop: 'url|mime|size|derivatives'
    });
    const data = await readSearchJson(`https://commons.wikimedia.org/w/api.php?${params}`, signal);
    const pages = data.query?.pages || [];
    const items = pages.sort((a, b) => a.index - b.index).map(commonsItem).filter(Boolean);
    return { items, next: data.continue?.gsroffset ? page + 1 : null };
  }

  async function searchCustomApi(query, page, signal) {
    const tpl = getCustomApiEndpoint();
    const endpoint = tpl.includes('{query}')
      ? tpl.replace(/\{query\}/g, encodeURIComponent(query))
      : `${tpl}${tpl.includes('?') ? '&' : '?'}q=${encodeURIComponent(query)}`;
    const data = await readSearchJson(endpoint, signal);
    const items = (Array.isArray(data) ? data : data.items || []).map(normalizeCustomItem).filter(Boolean);
    items.forEach((item) => { item.sourceLabel = '自建 API'; });
    return { items };
  }

  const providers = {
    archive: ['Internet Archive', searchInternetArchive],
    commons: ['维基共享', searchCommons],
    dailymotion: ['Dailymotion', searchDailymotion],
    custom: ['自建 API', searchCustomApi]
  };

  async function searchAll(query, filter = 'all', { signal, pages, onBatch } = {}) {
    const items = [];
    const warnings = [];
    const next = {};
    const include = (source) => filter === 'all' || source === filter;
    function publish(batch) {
      if (signal?.aborted || !batch.length) return;
      items.push(...batch);
      if (onBatch) onBatch(batch);
    }
    if (!pages) {
      if (include('builtin')) publish(BUILTIN_CATALOG.filter((item) => matchesQuery(item, query))
        .map((item) => ({ ...item, streams: item.streams.map((s) => ({ ...s })) })));
      if (include('custom')) publish(loadCustomItems().filter((item) => matchesQuery(item, query)));
    }
    if (normalizeText(query)) {
      await Promise.all(Object.entries(providers).map(async ([key, [name, search]]) => {
        if (!include(key) || (pages && !pages[key])) return;
        if (key === 'custom' && !getCustomApiEndpoint()) return;
        const page = pages ? pages[key] : 1;
        try {
          const result = await search(query, page, signal);
          const keyword = normalizeText(query);
          result.items.sort((a, b) => Number(normalizeText(b.title).includes(keyword)) - Number(normalizeText(a.title).includes(keyword)));
          publish(result.items);
          if (result.next) next[key] = result.next;
        } catch (err) {
          if (signal?.aborted) return;
          const reason = err.name === 'AbortError' ? '超时' : (/^HTTP /.test(err.message) ? err.message : '暂不可用');
          warnings.push(`${name} ${reason}`);
        }
      }));
    }
    return { items, warnings, next };
  }

  global.MediaCatalog = {
    BUILTIN_CATALOG,
    detectLocalRelay,
    isRelayActive: () => hasLocalRelay,
    getServerHealth: () => serverHealthInfo,
    searchAll,
    resolveArchiveItemDetails,
    loadCustomItems,
    addCustomItem,
    clearCustomItems: () => saveCustomItems([]),
    importCatalogText,
    exportCustomJson: () => JSON.stringify({ items: loadCustomItems() }, null, 2),
    getTemplateJson,
    getCustomApiEndpoint,
    setCustomApiEndpoint,
    guessStreamType
  };
})(window);
