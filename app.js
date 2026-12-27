/* CodeFilm — Minimal 35mm Before/After Hero & Live Photo/Video-to-Code Studio */
(function () {
  'use strict';

  // ── Easy Contact Config ──
  const CONTACT = {
    email: 'contact@arun.qzz.io',
    instagramHandle: '@Arunn047',
    instagramUrl: 'https://instagram.com/Arunn047'
  };

  // Authentic normal-looking live running code generator (no single repeated letter)
  const VARS = [
    'px','vx','vy','dx','dy','idx','row','col','buf','ptr','lum','val','mem',
    'reg','sum','acc','cnt','len','pos','err','sig','raw','out','tmp','cur',
    'nxt','ref','cfg','ctx','node','mask','grid','cell','seed','hash','rate',
    'step','sync','frame','alpha','delta','depth','norm','bias','edge','kern'
  ];
  const FUNCS = [
    'scan','eval','map','mix','load','calc','push','emit','read','sync','step',
    'mask','fold','wrap','hash','pack','draw','bind','exec','init','seek','clip'
  ];
  const OPS = ['+','-','*','^','|','&','<<','>>','%'];

  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  function randNum() {
    const k = (Math.random() * 5) | 0;
    if (k === 0) return '0x' + ((16 + Math.random() * 4000) | 0).toString(16);
    if (k === 1) return (Math.random() * 9.9).toFixed(2);
    if (k === 2) return String((Math.random() * 999) | 0);
    if (k === 3) return '0b' + ((Math.random() * 15) | 0).toString(2).padStart(4, '0');
    return String((10 + Math.random() * 89) | 0);
  }
  function makeCodeLine(minLen) {
    let s = '';
    while (s.length < minLen) {
      const v1 = pick(VARS), v2 = pick(VARS), fn = pick(FUNCS), op = pick(OPS);
      const n1 = randNum(), n2 = randNum();
      const p = (Math.random() * 6) | 0;
      if (p === 0) s += `${v1}=${fn}(${v2},${n1});`;
      else if (p === 1) s += `${v1}[${(Math.random()*99)|0}]${op}=${n1};`;
      else if (p === 2) s += `if(${v1}>${n2}){${v2}=${n1};}`;
      else if (p === 3) s += `for(i=0;i<${4+(Math.random()*48)|0};i++)${v1}+=${v2}[i];`;
      else if (p === 4) s += `ret=(${v1}${op}${v2})+${n1};`;
      else s += `${fn}(${v1}+${n1},${v2}*${2+(Math.random()*7)|0});`;
    }
    return s;
  }

  const $ = (id) => document.getElementById(id);

  // Wire Contact links cleanly
  if (CONTACT.instagramHandle) {
    $('insta-label').textContent = CONTACT.instagramHandle;
    $('footer-insta').href = `https://instagram.com/${CONTACT.instagramHandle.replace(/^@/, '')}`;
    $('nav-insta').href = $('footer-insta').href;
    $('nav-insta').target = '_blank';
    $('nav-insta').rel = 'noopener noreferrer';
  }

  let toastTimer = null;
  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), 2100);
  }

  $('btn-copy-mail').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(CONTACT.email);
      showToast('Copied ' + CONTACT.email);
    } catch {
      showToast(CONTACT.email);
    }
  });

  // ── Live Studio: Photo & Video -> Running Code inside 35mm Film Frame ────
  const canvas = $('studio-canvas');
  const ctx = canvas.getContext('2d');
  const sampleCanvas = document.createElement('canvas');
  const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
  const procVideo = $('proc-video');
  const origLayer = $('studio-orig-layer');
  const origImg = $('studio-orig-img');
  const origVideo = $('studio-orig-video');
  const dropZone = $('studio-drop-zone');
  const dropHint = $('drop-hint');

  const POOL_COUNT = 120;
  const codePool = Array.from({ length: POOL_COUNT }, () => makeCodeLine(240));
  const rowOffsets = Array.from({ length: POOL_COUNT }, () => Math.random() * 200);
  const rowSpeeds = Array.from({ length: POOL_COUNT }, () => 0.4 + Math.random() * 1.1);

  const defaultImg = new Image();
  defaultImg.src = 'assets/before.jpg';

  const st = {
    isVideo: false,
    photoEl: defaultImg,
    videoUrl: null,
    mode: 'color',      // color | mono | dog | blend | hybrid | atkinson | ascii | dots
    tint: 'none',       // none | green | amber
    fontSize: 8,
    contrast: 1.18,
    glow: 0.52,
    speed: 0.8,
    invert: false,
    playing: true,
    peek: false,
    vScroll: 0,
    lastTs: performance.now(),
    fpsFrames: 0,
    fpsLast: performance.now(),
    recorder: null,
    W: 440,
    H: 586,
    cols: 90,
    rows: 65,
    charW: 4.9,
    lineH: 9
  };

  const ASCII_RAMP = ' .\'`^",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$';

  function tintRGB(r, g, b, lum) {
    if (st.tint === 'green') {
      const v = Math.max(0, Math.min(255, Math.round(lum * 255)));
      return [Math.round(v * 0.24), v, Math.round(v * 0.42)];
    }
    if (st.tint === 'amber') {
      const v = Math.max(0, Math.min(255, Math.round(lum * 255)));
      return [v, Math.round(v * 0.72), Math.round(v * 0.16)];
    }
    return [r, g, b];
  }

  function resizeStudio() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    st.W = Math.max(240, Math.round(rect.width));
    st.H = Math.max(320, Math.round(rect.height));
    canvas.width = Math.round(st.W * dpr);
    canvas.height = Math.round(st.H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    updateGrid();
  }

  function updateGrid() {
    const fs = st.fontSize;
    st.charW = Math.max(4.4, fs * 0.61);
    st.lineH = Math.max(7.2, fs * 1.12);
    st.cols = Math.max(36, Math.floor(st.W / st.charW));
    st.rows = Math.max(24, Math.floor(st.H / st.lineH));
    sampleCanvas.width = st.cols;
    sampleCanvas.height = st.rows;
    $('studio-grid-label').textContent = `${st.cols}×${st.rows} · CONSOLAS`;
  }

  function drawCover(tCtx, src, tw, th) {
    const sw = src.videoWidth || src.naturalWidth || src.width || 1;
    const sh = src.videoHeight || src.naturalHeight || src.height || 1;
    const sc = Math.max(tw / sw, th / sh);
    const dw = sw * sc;
    const dh = sh * sc;
    tCtx.drawImage(src, (tw - dw) * 0.5, (th - dh) * 0.5, dw, dh);
  }

  function tickCode(dt) {
    if (!st.playing || st.speed <= 0.01) return;
    st.vScroll = (st.vScroll + dt * st.speed * 2.4) % POOL_COUNT;
    for (let i = 0; i < POOL_COUNT; i++) {
      rowOffsets[i] = (rowOffsets[i] + dt * st.speed * 6.5 * rowSpeeds[i]) % 220;
    }
    // Mutate a few live digits/hex tokens per tick
    const muts = Math.max(1, Math.floor(st.speed * 4));
    for (let m = 0; m < muts; m++) {
      const li = (Math.random() * POOL_COUNT) | 0;
      const line = codePool[li];
      const pos = (Math.random() * line.length) | 0;
      const c = line[pos];
      if (c >= '0' && c <= '9') {
        codePool[li] = line.slice(0, pos) + ((Math.random() * 10) | 0) + line.slice(pos + 1);
      }
    }
  }

  function getRowText(y, cols) {
    const idx = (((y + Math.floor(st.vScroll)) % POOL_COUNT) + POOL_COUNT) % POOL_COUNT;
    const line = codePool[idx] || '';
    const off = ((Math.floor(rowOffsets[idx]) % line.length) + line.length) % Math.max(1, line.length);
    const dbl = line + line;
    return dbl.slice(off, off + cols);
  }

  function renderStudio(now) {
    requestAnimationFrame(renderStudio);
    const dt = Math.max(0, Math.min(0.06, (now - st.lastTs) / 1000));
    st.lastTs = now;
    tickCode(dt);

    // FPS indicator
    st.fpsFrames++;
    if (now - st.fpsLast >= 500) {
      const fps = Math.round((st.fpsFrames * 1000) / (now - st.fpsLast));
      $('studio-fps').textContent = `${fps} FPS`;
      st.fpsFrames = 0;
      st.fpsLast = now;
    }

    const src = st.isVideo ? (procVideo.readyState >= 2 ? procVideo : null) : (st.photoEl && st.photoEl.complete ? st.photoEl : null);
    ctx.fillStyle = '#050609';
    ctx.fillRect(0, 0, st.W, st.H);
    if (!src) return;

    const cols = st.cols, rows = st.rows;
    sampleCtx.clearRect(0, 0, cols, rows);
    drawCover(sampleCtx, src, cols, rows);
    const px = sampleCtx.getImageData(0, 0, cols, rows).data;

    // Optional soft image underlay ONLY in Film Blend mode
    if (st.mode === 'blend') {
      ctx.save();
      ctx.globalAlpha = 0.56;
      drawCover(ctx, src, st.W, st.H);
      ctx.restore();
      ctx.fillStyle = 'rgba(5, 6, 9, 0.34)';
      ctx.fillRect(0, 0, st.W, st.H);
    }

    ctx.font = `700 ${st.fontSize}px "JetBrains Mono", Consolas, monospace`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    const contrast = st.contrast;
    const glowBoost = st.glow;

    if (st.mode === 'dog') {
      // Pure 1-bit blank-space contour lines (classic CMD portrait feel!)
      const lumArr = new Float32Array(cols * rows);
      for (let i = 0; i < cols * rows; i++) {
        const o = i * 4;
        lumArr[i] = 0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2];
      }
      const [tr, tg, tb] = tintRGB(236, 234, 228, 0.94);
      ctx.fillStyle = `rgb(${tr},${tg},${tb})`;
      for (let y = 0; y < rows; y++) {
        const line = getRowText(y, cols);
        let rowStr = '';
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          let lum = ((lumArr[i] / 255 - 0.5) * contrast + 0.5) * 255;
          if (st.invert) lum = 255 - lum;
          let edge = 0;
          if (x > 0 && x < cols - 1 && y > 0 && y < rows - 1) {
            const gx = lumArr[i + 1] - lumArr[i - 1];
            const gy = lumArr[i + cols] - lumArr[i - cols];
            edge = Math.hypot(gx, gy);
          }
          const blank = lum > 170 || edge > 48;
          rowStr += blank ? ' ' : line[x];
        }
        ctx.fillText(rowStr, 0, y * st.lineH);
      }
      return;
    }

    if (st.mode === 'atkinson') {
      // Classic 1-bit Atkinson error-diffusion blank-space portrait (pure code vs empty space!)
      const buf = new Float32Array(cols * rows);
      for (let i = 0; i < cols * rows; i++) {
        const o = i * 4;
        let lum = (0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2]);
        lum = Math.max(0, Math.min(255, ((lum / 255 - 0.5) * contrast + 0.5) * 255));
        buf[i] = lum;
      }
      const [tr, tg, tb] = tintRGB(238, 236, 232, 0.95);
      ctx.fillStyle = `rgb(${tr},${tg},${tb})`;
      for (let y = 0; y < rows; y++) {
        const line = getRowText(y, cols);
        let rowStr = '';
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          const old = buf[i];
          const nw = old >= 132 ? 255 : 0;
          const err = (old - nw) * 0.125;
          if (x + 1 < cols) buf[i + 1] += err;
          if (x + 2 < cols) buf[i + 2] += err;
          if (y + 1 < rows) {
            if (x > 0) buf[i + cols - 1] += err;
            buf[i + cols] += err;
            if (x + 1 < cols) buf[i + cols + 1] += err;
          }
          if (y + 2 < rows) buf[i + cols * 2] += err;
          const isBright = nw > 127;
          const show = st.invert ? isBright : !isBright;
          rowStr += show ? line[x] : ' ';
        }
        ctx.fillText(rowStr, 0, y * st.lineH);
      }
      return;
    }

    if (st.mode === 'hybrid') {
      // Dense white running code background + carved blank highlights & shaded midtones
      for (let y = 0; y < rows; y++) {
        const line = getRowText(y, cols);
        const py = y * st.lineH;
        const base = y * cols;
        for (let x = 0; x < cols; x++) {
          const i = (base + x) * 4;
          let lum = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
          lum = Math.max(0, Math.min(1, (lum - 0.5) * contrast + 0.5));
          if (st.invert) lum = 1 - lum;
          if (lum > 0.72) continue; // crisp blank cutout!
          const shade = Math.max(0.16, 1 - lum * 1.12);
          const v = Math.round(shade * 246);
          const [tr, tg, tb] = tintRGB(v, v, Math.min(255, v + 4), shade);
          ctx.fillStyle = `rgb(${tr},${tg},${tb})`;
          ctx.fillText(line[x], x * st.charW, py);
        }
      }
      return;
    }

    if (st.mode === 'ascii') {
      // Classic Telnet ASCII luminance ramp (@#%*+=-:. )
      const maxRamp = ASCII_RAMP.length - 1;
      for (let y = 0; y < rows; y++) {
        const py = y * st.lineH;
        const base = y * cols;
        for (let x = 0; x < cols; x++) {
          const i = (base + x) * 4;
          let r = px[i], g = px[i + 1], b = px[i + 2];
          let lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          lum = Math.max(0, Math.min(1, (lum - 0.5) * contrast + 0.5));
          if (st.invert) lum = 1 - lum;
          if (lum < 0.05) continue;
          const ch = ASCII_RAMP[Math.min(maxRamp, Math.floor(lum * maxRamp))];
          if (ch === ' ') continue;
          if (st.tint === 'none') {
            const gain = 0.65 + lum * (0.65 + glowBoost * 0.4);
            ctx.fillStyle = `rgb(${Math.min(255, Math.round(r * gain + 14))},${Math.min(255, Math.round(g * gain + 14))},${Math.min(255, Math.round(b * gain + 16))})`;
          } else {
            const [tr, tg, tb] = tintRGB(255, 255, 255, Math.max(0.18, lum));
            ctx.fillStyle = `rgb(${tr},${tg},${tb})`;
          }
          ctx.fillText(ch, x * st.charW, py);
        }
      }
      return;
    }

    if (st.mode === 'dots') {
      // Halftone luminance-sized glowing dots
      const cell = Math.max(4, st.fontSize * 0.85);
      const dCols = Math.max(20, Math.floor(st.W / cell));
      const dRows = Math.max(20, Math.floor(st.H / cell));
      sampleCanvas.width = dCols;
      sampleCanvas.height = dRows;
      sampleCtx.clearRect(0, 0, dCols, dRows);
      drawCover(sampleCtx, src, dCols, dRows);
      const dp = sampleCtx.getImageData(0, 0, dCols, dRows).data;
      const ox = (st.W - dCols * cell) * 0.5;
      const oy = (st.H - dRows * cell) * 0.5;
      for (let y = 0; y < dRows; y++) {
        for (let x = 0; x < dCols; x++) {
          const i = (y * dCols + x) * 4;
          let r = dp[i], g = dp[i + 1], b = dp[i + 2];
          let lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          lum = Math.max(0, Math.min(1, (lum - 0.5) * contrast + 0.5));
          if (st.invert) lum = 1 - lum;
          const rad = cell * 0.48 * (0.12 + lum * 0.88);
          if (rad < 0.6) continue;
          if (st.tint === 'none') {
            ctx.fillStyle = `rgb(${r},${g},${b})`;
          } else {
            const [tr, tg, tb] = tintRGB(255, 255, 255, Math.max(0.2, lum));
            ctx.fillStyle = `rgb(${tr},${tg},${tb})`;
          }
          ctx.beginPath();
          ctx.arc(ox + (x + 0.5) * cell, oy + (y + 0.5) * cell, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      sampleCanvas.width = st.cols;
      sampleCanvas.height = st.rows;
      return;
    }

    if (st.mode === 'mono' || st.mode === 'blend') {
      // Fast span-batched luminance rendering (~10x fewer drawText calls -> silky 60fps!)
      for (let y = 0; y < rows; y++) {
        const line = getRowText(y, cols);
        const py = y * st.lineH;
        const base = y * cols;
        let x = 0;
        while (x < cols) {
          const i = (base + x) * 4;
          let lum = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
          lum = Math.max(0, Math.min(1, (lum - 0.5) * contrast + 0.5));
          if (st.invert) lum = 1 - lum;
          const bucket = Math.min(15, Math.floor(lum * 16));
          let end = x + 1;
          while (end < cols) {
            const ni = (base + end) * 4;
            let nl = (0.299 * px[ni] + 0.587 * px[ni + 1] + 0.114 * px[ni + 2]) / 255;
            nl = Math.max(0, Math.min(1, (nl - 0.5) * contrast + 0.5));
            if (st.invert) nl = 1 - nl;
            if (Math.min(15, Math.floor(nl * 16)) !== bucket) break;
            end++;
          }
          const bl = (bucket + 0.5) / 16;
          if (st.mode === 'mono') {
            const v = Math.max(22, Math.min(255, Math.round((0.10 + bl * 0.96) * 255)));
            const [tr, tg, tb] = tintRGB(v, v, Math.min(255, v + 5), Math.max(0.09, bl));
            ctx.fillStyle = `rgb(${tr},${tg},${tb})`;
          } else {
            const v = Math.max(70, Math.min(255, Math.round(92 + bl * 163)));
            const [tr, tg, tb] = tintRGB(v, Math.round(v * 0.98), Math.round(v * 0.92), Math.max(0.32, bl));
            ctx.fillStyle = `rgba(${tr},${tg},${tb},${(0.28 + bl * 0.58).toFixed(2)})`;
          }
          ctx.fillText(line.slice(x, end), x * st.charW, py);
          x = end;
        }
      }
      return;
    }

    // Exact Color Code luxury phosphor look matching hero after.jpg!
    const gainBase = 0.94 + glowBoost * 0.36;
    for (let y = 0; y < rows; y++) {
      const line = getRowText(y, cols);
      const py = y * st.lineH;
      const base = y * cols;
      for (let x = 0; x < cols; x++) {
        const ch = line[x];
        const i = (base + x) * 4;
        let r = px[i], g = px[i + 1], b = px[i + 2];
        let lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        lum = Math.max(0, Math.min(1, (lum - 0.5) * contrast + 0.5));
        if (st.invert) {
          lum = 1 - lum;
          r = 255 - r; g = 255 - g; b = 255 - b;
        }
        if (st.tint !== 'none') {
          const [tr, tg, tb] = tintRGB(r, g, b, Math.max(0.1, lum));
          ctx.fillStyle = `rgb(${tr},${tg},${tb})`;
        } else {
          const gamma = Math.pow(lum, 0.86);
          const gain = 0.24 + gamma * gainBase;
          const rr = Math.min(255, Math.max(24, Math.round(r * gain + 8 * (1 - lum))));
          const gg = Math.min(255, Math.max(28, Math.round(g * gain + 10 * (1 - lum))));
          const bb = Math.min(255, Math.max(34, Math.round(b * gain + 16 * (1 - lum))));
          ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
        }
        ctx.fillText(ch, x * st.charW, py);
      }
    }

    // Gentle phosphor glow vignette inside studio frame
    if (glowBoost > 0.05 && st.mode === 'color') {
      const vg = ctx.createRadialGradient(st.W * 0.5, st.H * 0.45, st.W * 0.28, st.W * 0.5, st.H * 0.5, st.H * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, `rgba(3,4,7,${(0.24 + glowBoost * 0.2).toFixed(2)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, st.W, st.H);
    }
  }

  // ── Media Upload & Drag/Drop ─────────────────────────────────────────────
  function handleFile(file) {
    if (!file) return;
    if (st.videoUrl) { URL.revokeObjectURL(st.videoUrl); st.videoUrl = null; }
    const name = file.name.length > 18 ? file.name.slice(0, 15) + '…' : file.name;

    if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        st.isVideo = false;
        st.photoEl = img;
        origImg.src = url;
        origImg.classList.remove('hidden');
        origVideo.classList.add('hidden');
        $('studio-rail-left').textContent = name.toUpperCase();
        $('studio-rail-right').textContent = 'PHOTO';
        showToast('Photo compiled live');
      };
      img.src = url;
    } else if (file.type.startsWith('video/')) {
      const url = URL.createObjectURL(file);
      st.videoUrl = url;
      procVideo.src = url;
      origVideo.src = url;
      procVideo.onloadeddata = () => {
        st.isVideo = true;
        origImg.classList.add('hidden');
        origVideo.classList.remove('hidden');
        if (st.playing) {
          procVideo.play().catch(() => {});
          origVideo.play().catch(() => {});
        }
        $('studio-rail-left').textContent = name.toUpperCase();
        $('studio-rail-right').textContent = 'VIDEO';
        showToast('Video compiling live');
      };
    } else {
      showToast('Upload a photo or video file');
    }
  }

  origImg.src = 'assets/before.jpg';
  origImg.classList.remove('hidden');

  $('media-input').addEventListener('change', (e) => {
    handleFile(e.target.files && e.target.files[0]);
    e.target.value = '';
  });

  ['dragenter', 'dragover'].forEach((ev) => {
    dropZone.addEventListener(ev, (e) => {
      e.preventDefault();
      dropHint.classList.remove('hidden');
    });
  });
  ['dragleave', 'drop'].forEach((ev) => {
    dropZone.addEventListener(ev, (e) => {
      e.preventDefault();
      dropHint.classList.add('hidden');
    });
  });
  dropZone.addEventListener('drop', (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleFile(file);
  });

  // ── Studio Controls ──────────────────────────────────────────────────────
  const modePills = Array.from(document.querySelectorAll('.m-pill'));
  const selMoreMode = $('sel-more-mode');
  const selTint = $('sel-tint');
  modePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      st.mode = pill.dataset.mode;
      modePills.forEach((p) => p.classList.toggle('active', p === pill));
      selMoreMode.value = '';
      selMoreMode.classList.remove('active');
    });
  });
  selMoreMode.addEventListener('change', () => {
    if (!selMoreMode.value) return;
    st.mode = selMoreMode.value;
    modePills.forEach((p) => p.classList.remove('active'));
    selMoreMode.classList.add('active');
  });
  selTint.addEventListener('change', () => { st.tint = selTint.value; });

  $('btn-peek').addEventListener('click', () => {
    st.peek = !st.peek;
    origLayer.classList.toggle('hidden', !st.peek);
    $('btn-peek').classList.toggle('active', st.peek);
  });

  $('btn-play').addEventListener('click', () => {
    st.playing = !st.playing;
    $('btn-play').textContent = st.playing ? 'Pause' : 'Play';
    if (st.isVideo) {
      if (st.playing) { procVideo.play().catch(() => {}); origVideo.play().catch(() => {}); }
      else { procVideo.pause(); origVideo.pause(); }
    }
  });

  $('sl-size').addEventListener('input', (e) => { st.fontSize = Number(e.target.value); updateGrid(); });
  $('sl-contrast').addEventListener('input', (e) => { st.contrast = Number(e.target.value) / 100; });
  $('sl-glow').addEventListener('input', (e) => { st.glow = Number(e.target.value) / 100; });
  $('sl-speed').addEventListener('input', (e) => { st.speed = Number(e.target.value); });
  $('sl-film').addEventListener('input', (e) => {
    document.documentElement.style.setProperty('--studio-film-opacity', String(Number(e.target.value) / 100));
  });
  $('chk-invert').addEventListener('change', (e) => { st.invert = e.target.checked; });

  // Export crisp PNG of the live 35mm filmstrip frame!
  $('btn-save-png').addEventListener('click', () => {
    const out = document.createElement('canvas');
    const railH = 56;
    const fw = canvas.width;
    const fh = canvas.height + railH * 2;
    out.width = fw;
    out.height = fh;
    const octx = out.getContext('2d');

    octx.fillStyle = '#0b0c0f';
    octx.fillRect(0, 0, fw, fh);

    // Draw top & bottom 35mm sprocket holes
    const drawSprockets = (ry) => {
      octx.fillStyle = '#010102';
      const step = 48;
      for (let x = 22; x < fw - 22; x += step) {
        octx.beginPath();
        octx.roundRect(x, ry + 14, 24, 28, 5);
        octx.fill();
      }
    };
    drawSprockets(0);
    drawSprockets(railH + canvas.height);

    // Draw live code canvas
    octx.drawImage(canvas, 0, railH);

    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `arun-codefilm-${st.mode}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('Saved 35mm PNG snapshot');
  });

  // Record Video (.webm / .mp4) of the live code canvas!
  $('btn-record').addEventListener('click', () => {
    const btn = $('btn-record');
    if (st.recorder) {
      st.recorder.stop();
      return;
    }
    if (typeof MediaRecorder === 'undefined') {
      showToast('Video recording not supported in this browser');
      return;
    }
    const candidates = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
    const mime = candidates.find((m) => MediaRecorder.isTypeSupported(m));
    if (!mime) {
      showToast('No supported video codec found');
      return;
    }

    const stream = canvas.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6000000 });
    const chunks = [];
    const ext = mime.includes('mp4') ? 'mp4' : 'webm';
    rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) chunks.push(ev.data); };
    rec.onstop = () => {
      st.recorder = null;
      btn.textContent = 'Record Video';
      btn.classList.remove('recording');
      const blob = new Blob(chunks, { type: mime.split(';')[0] });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `arun-codefilm.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast(`Exported ${ext.toUpperCase()} clip`);
    };
    rec.start(200);
    st.recorder = rec;
    btn.textContent = 'Stop & Save';
    btn.classList.add('recording');
    showToast('Recording live code frame…');
  });

  window.addEventListener('resize', resizeStudio);
  resizeStudio();
  requestAnimationFrame(renderStudio);
})();
