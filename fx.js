'use strict';
/* Hiệu ứng giao diện kiểu VS Code Power Mode: Gõ chữ (7 kiểu) + Rê chuột / Click (6 kiểu) + Combo */

const TYPING_FX = [
  ['off', 'Tắt', 'Không hiệu ứng khi gõ'],
  ['sparks', 'Hạt lấp lánh', 'Tia hạt phát sáng theo màu chủ đề'],
  ['fireworks', 'Pháo hoa mini', 'Bùng nổ chùm sao đa sắc tại con trỏ'],
  ['smoke', 'Khói nhẹ', 'Làn khói mờ dịu mắt bay lên'],
  ['matrix', 'Ký tự SQL', 'Ký tự code & biểu tượng nổi lên'],
  ['ripple', 'Sóng lan', 'Vòng sóng tròn lan tỏa mỗi nhịp gõ'],
  ['confetti', 'Hoa giấy', 'Ruy băng nhỏ xoay nhẹ rơi xuống'],
  ['ember', 'Tia lửa', 'Đốm sáng ấm bay lượn mượt mà'],
  ['lightning', 'Tia sét', 'Tia chớp mini phân nhánh tại con trỏ'],
  ['snow', 'Đom đóm / Tuyết', 'Hạt sáng dịu bay lơ lửng chậm rãi'],
  ['laser', 'Tia quét', 'Vệt sáng ngang lướt nhanh theo nhịp gõ']
];

const MOUSE_FX = [
  ['off', 'Tắt', 'Không hiệu ứng con trỏ'],
  ['spotlight', 'Đèn rọi Fluent', 'Ánh sáng dịu rọi theo con trỏ trên UI'],
  ['aurora', 'Cực quang', 'Vầng sáng đa sắc dịu chuyển động mượt'],
  ['comet', 'Đuôi sao băng', 'Dải lụa sáng mượt uốn theo chuột'],
  ['stardust', 'Bụi tiên', 'Ngôi sao nhỏ lấp lánh rơi phía sau'],
  ['ripple', 'Hào quang & Sóng click', 'Vòng sáng quanh trỏ + sóng khi bấm'],
  ['bubbles', 'Bong bóng nổi', 'Bong bóng trong suốt bay lên nhẹ'],
  ['network', 'Mạng tinh thể', 'Các hạt kết nối tơ mảnh gần con trỏ'],
  ['magnetic', 'Xoáy hút từ', 'Các hạt nhỏ xoay quỹ đạo quanh con trỏ']
];

const FX = (() => {
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cfg = {
    typing: LS.get('sqlab_fx_type', reduced ? 'off' : 'sparks'),
    mouse: LS.get('sqlab_fx_mouse', reduced ? 'off' : 'spotlight'),
    level: LS.get('sqlab_fx_level', 'soft'),
    combo: LS.get('sqlab_fx_combo', '1') === '1',
    caretGlow: LS.get('sqlab_fx_caret', '1') === '1',
    eco: LS.get('sqlab_fx_eco', '0') === '1'
  };

  let cv = null, ctx = null, raf = 0, comboEl = null, comboTimer = 0, comboCount = 0;
  let mx = -999, my = -999, lastMx = -999, lastMy = -999, lastMoveTs = 0, mouseBound = false;
  let pal = ['#3794ff', '#4ec9b0', '#dcdcaa', '#ce9178', '#c586c0'];
  const parts = [], rings = [], trail = [], net = [], bolts = [], beams = [], mag = [];
  const GLYPHS = ['*', ';', 'λ', '◈', '0', '1', '✦', '→', '∑', 'π'];

  const mult = () => cfg.level === 'vivid' ? 1.5 : cfg.level === 'mid' ? 1.0 : 0.65;
  const alphaScale = () => cfg.level === 'vivid' ? 0.95 : cfg.level === 'mid' ? 0.72 : 0.48;
  const hasActiveCanvas = () => !cfg.eco && (cfg.typing !== 'off' || cfg.mouse !== 'off');
  const hasLiveItems = () => parts.length || rings.length || trail.length || bolts.length || beams.length;

  function clearFxState() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    parts.length = rings.length = trail.length = bolts.length = beams.length = 0;
    net.length = mag.length = 0;
    mx = my = lastMx = lastMy = -999;
    clearTimeout(comboTimer);
    comboCount = 0;
    if (comboEl) comboEl.hidden = true;
  }

  function refreshPalette() {
    try {
      const s = getComputedStyle(document.documentElement);
      const get = k => s.getPropertyValue(k).trim();
      const c = [get('--accent'), get('--syn-k'), get('--syn-t'), get('--syn-fn'), get('--syn-s'), get('--syn-n')].filter(Boolean);
      if (c.length) pal = c;
    } catch (e) {}
  }

  function resize() {
    if (!cv) return;
    if (!hasActiveCanvas()) {
      cv.hidden = true;
      if (cv.width || cv.height) { cv.width = 0; cv.height = 0; }
      cv.style.width = '0px';
      cv.style.height = '0px';
      return;
    }
    cv.hidden = false;
    const dpr = cfg.level === 'soft' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = Math.floor(innerWidth * dpr);
    cv.height = Math.floor(innerHeight * dpr);
    cv.style.width = innerWidth + 'px';
    cv.style.height = innerHeight + 'px';
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function clearCanvas() {
    if (cv && ctx && cv.width && cv.height) ctx.clearRect(0, 0, innerWidth, innerHeight);
  }

  function syncListeners() {
    const wantMouse = !cfg.eco && cfg.mouse !== 'off';
    if (wantMouse && !mouseBound) {
      document.addEventListener('mousemove', handleMouseMove, { passive: true });
      document.addEventListener('mousedown', handleMouseDown, { passive: true });
      document.addEventListener('mouseleave', handleMouseLeave);
      mouseBound = true;
    } else if (!wantMouse && mouseBound) {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mouseleave', handleMouseLeave);
      mouseBound = false;
    }
  }

  function ensureNet() {
    if (net.length) return;
    for (let i = 0; i < 36; i++) {
      net.push({
        x: Math.random() * innerWidth,
        y: Math.random() * innerHeight,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: 1.5 + Math.random() * 1.5
      });
    }
  }

  function ensureLoop() {
    if (document.hidden || !hasActiveCanvas()) return;
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function pickCol() { return pal[(Math.random() * pal.length) | 0] || '#3794ff'; }

  function addPart(p) {
    if (parts.length > 220) parts.shift();
    parts.push(p);
  }

  function burstAt(x, y, ch) {
    if (cfg.eco || cfg.typing === 'off' || !cv || document.hidden) {
      if (!cfg.eco && cfg.combo && cfg.typing !== 'off') bumpCombo(x, y);
      return;
    }
    if (cfg.combo) bumpCombo(x, y);
    const k = cfg.typing, m = mult();

    if (k === 'sparks') {
      const n = Math.round(7 * m);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = 1.2 + Math.random() * 3.2;
        addPart({ t: 'dot', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.2, g: 0.12, r: 1.5 + Math.random() * 2, life: 1, dec: 0.032 + Math.random() * 0.02, col: pickCol() });
      }
    } else if (k === 'fireworks') {
      const n = Math.round(12 * m), base = pickCol();
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.3, sp = 1.8 + Math.random() * 3.5;
        addPart({ t: 'star', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5, g: 0.09, r: 2 + Math.random() * 2, life: 1, dec: 0.024 + Math.random() * 0.015, col: i % 2 ? base : pickCol() });
      }
    } else if (k === 'smoke') {
      const n = Math.round(4 * m);
      for (let i = 0; i < n; i++) {
        addPart({ t: 'smoke', x: x + (Math.random() - 0.5) * 8, y: y - 4, vx: (Math.random() - 0.5) * 0.7, vy: -0.6 - Math.random() * 1.1, g: -0.015, r: 5 + Math.random() * 7, life: 1, dec: 0.02 + Math.random() * 0.012, col: pickCol() });
      }
    } else if (k === 'matrix') {
      const n = Math.round(3 * m);
      for (let i = 0; i < n; i++) {
        const txt = (i === 0 && ch && ch.trim()) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        addPart({ t: 'glyph', txt, x: x + (Math.random() - 0.5) * 14, y: y - 4, vx: (Math.random() - 0.5) * 0.8, vy: -1.4 - Math.random() * 1.4, g: 0.04, r: 12 + Math.random() * 4, life: 1, dec: 0.022, col: pickCol() });
      }
    } else if (k === 'ripple') {
      rings.push({ x, y, r: 2, max: 24 + 14 * m, life: 1, dec: 0.04, col: pickCol() });
    } else if (k === 'confetti') {
      const n = Math.round(6 * m);
      for (let i = 0; i < n; i++) {
        addPart({ t: 'conf', x, y, vx: (Math.random() - 0.5) * 3.8, vy: -1.8 - Math.random() * 2.5, g: 0.14, r: 3 + Math.random() * 3, ang: Math.random() * 6, spin: (Math.random() - 0.5) * 0.28, life: 1, dec: 0.018 + Math.random() * 0.01, col: pickCol() });
      }
    } else if (k === 'ember') {
      const n = Math.round(5 * m);
      for (let i = 0; i < n; i++) {
        addPart({ t: 'ember', x: x + (Math.random() - 0.5) * 6, y, vx: (Math.random() - 0.5) * 1.1, vy: -1.2 - Math.random() * 2.2, g: -0.02, r: 1.8 + Math.random() * 2.2, phase: Math.random() * 6, life: 1, dec: 0.022 + Math.random() * 0.015, col: i % 2 ? '#ff9a3c' : pickCol() });
      }
    } else if (k === 'lightning') {
      const n = Math.max(1, Math.round(2 * m));
      for (let b = 0; b < n; b++) {
        const pts = [[x, y]];
        let cx = x, cy = y, ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
        for (let s = 0; s < 4; s++) {
          ang += (Math.random() - 0.5) * 1.1;
          cx += Math.cos(ang) * (7 + Math.random() * 7);
          cy += Math.sin(ang) * (7 + Math.random() * 7);
          pts.push([cx, cy]);
        }
        bolts.push({ pts, life: 1, col: pickCol() });
      }
    } else if (k === 'snow') {
      const n = Math.round(4 * m);
      for (let i = 0; i < n; i++) {
        addPart({ t: 'ember', x: x + (Math.random() - 0.5) * 18, y: y - 4, vx: (Math.random() - 0.5) * 0.6, vy: -0.35 - Math.random() * 0.7, g: 0.012, r: 2 + Math.random() * 2.2, phase: Math.random() * 6, life: 1, dec: 0.014, col: pickCol() });
      }
    } else if (k === 'laser') {
      beams.push({ x, y, w: 38 * m, life: 1, col: pickCol() });
      rings.push({ x, y, r: 1, max: 14 * m, life: 1, dec: 0.07, col: pickCol() });
    }
    ensureLoop();
  }

  function bumpCombo(x, y) {
    if (!comboEl) return;
    comboCount++;
    clearTimeout(comboTimer);
    if (comboCount >= 3) {
      comboEl.hidden = false;
      comboEl.innerHTML = `<b>${comboCount}×</b><span>COMBO</span>`;
      if (typeof comboEl.animate === 'function') {
        comboEl.animate(
          [{ transform: 'scale(.82)' }, { transform: 'scale(1.12)', offset: 0.6 }, { transform: 'scale(1)' }],
          { duration: 160, easing: 'ease' }
        );
      } else {
        comboEl.classList.remove('pop');
        comboEl.classList.add('pop');
      }
      if (x && y) {
        comboEl.style.left = clamp(x + 18, 12, innerWidth - 110) + 'px';
        comboEl.style.top = clamp(y - 34, 48, innerHeight - 54) + 'px';
      }
    }
    comboTimer = setTimeout(() => {
      comboCount = 0;
      if (comboEl) comboEl.hidden = true;
    }, 1500);
  }

  function handleMouseMove(e) { onMouseMove(e.clientX, e.clientY); }
  function handleMouseDown(e) { onMouseClick(e.clientX, e.clientY); }
  function handleMouseLeave() {
    mx = my = -999;
    if (!hasLiveItems()) clearCanvas();
  }

  function onMouseMove(x, y) {
    mx = x; my = y; lastMoveTs = performance.now();
    const k = cfg.mouse;
    if (cfg.eco || k === 'off' || !cv || document.hidden) return;
    if (k === 'spotlight' || k === 'aurora') {
      ensureLoop(); return;
    }
    const dx = x - lastMx, dy = y - lastMy, dist = Math.hypot(dx, dy);
    if (dist < 2) return;
    lastMx = x; lastMy = y;
    const m = mult();
    if (k === 'comet') {
      trail.push({ x, y, life: 1, col: pal[0] });
      if (trail.length > Math.round(22 * m)) trail.shift();
    } else if (k === 'stardust' && dist > 5) {
      const n = Math.max(1, Math.round(2 * m));
      for (let i = 0; i < n; i++) {
        addPart({ t: 'star', x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 0.6, vy: 0.4 + Math.random() * 0.8, g: 0.015, r: 1.5 + Math.random() * 2, life: 1, dec: 0.028, col: pickCol() });
      }
    } else if (k === 'bubbles' && dist > 10) {
      addPart({ t: 'bubble', x: x + (Math.random() - 0.5) * 10, y, vx: (Math.random() - 0.5) * 0.6, vy: -0.7 - Math.random() * 0.9, g: -0.01, r: 3 + Math.random() * 5, life: 1, dec: 0.018, col: pickCol() });
    } else if (k === 'network') {
      ensureNet();
    } else if (k === 'magnetic') {
      if (!mag.length) {
        for (let i = 0; i < 12; i++) mag.push({ ang: (Math.PI * 2 * i) / 12, dist: 14 + (i % 3) * 8, sp: 0.06 + (i % 4) * 0.02, r: 1.6 + (i % 2) * 0.8, col: pal[i % pal.length] });
      }
    }
    ensureLoop();
  }

  function onMouseClick(x, y) {
    if (cfg.eco || document.hidden || !cv) return;
    lastMoveTs = performance.now();
    if (cfg.mouse === 'ripple') {
      rings.push({ x, y, r: 3, max: 38 * mult(), life: 1, dec: 0.032, col: pal[0] });
      ensureLoop();
    } else if (cfg.mouse === 'stardust') {
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        addPart({ t: 'star', x, y, vx: Math.cos(a) * 1.8, vy: Math.sin(a) * 1.8, g: 0.04, r: 2.2, life: 1, dec: 0.035, col: pickCol() });
      }
      ensureLoop();
    }
  }

  function tick() {
    raf = 0;
    if (!ctx || document.hidden || !hasActiveCanvas()) return;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const aScale = alphaScale();

    // 1. Mouse ambient layer
    if (cfg.mouse === 'spotlight' && mx >= 0) {
      const r = 170 * mult();
      const grad = ctx.createRadialGradient(mx, my, 0, mx, my, r);
      grad.addColorStop(0, hexAlpha(pal[0], 0.12 * aScale));
      grad.addColorStop(0.5, hexAlpha(pal[1] || pal[0], 0.05 * aScale));
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(mx, my, r, 0, Math.PI * 2); ctx.fill();
    } else if (cfg.mouse === 'aurora' && mx >= 0) {
      const r = 240 * mult();
      const t = Date.now() * 0.002;
      const g1 = ctx.createRadialGradient(mx + Math.cos(t) * 24, my + Math.sin(t) * 18, 0, mx, my, r);
      g1.addColorStop(0, hexAlpha(pal[0], 0.14 * aScale));
      g1.addColorStop(0.45, hexAlpha(pal[2] || pal[1] || pal[0], 0.08 * aScale));
      g1.addColorStop(1, 'transparent');
      ctx.fillStyle = g1;
      ctx.beginPath(); ctx.arc(mx, my, r, 0, Math.PI * 2); ctx.fill();
    } else if (cfg.mouse === 'magnetic' && mx >= 0 && mag.length) {
      ctx.save();
      for (const p of mag) {
        p.ang += p.sp;
        const px = mx + Math.cos(p.ang) * p.dist * mult(), py = my + Math.sin(p.ang) * p.dist * mult();
        ctx.globalAlpha = 0.65 * aScale;
        ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(px, py, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (cfg.mouse === 'ripple' && mx >= 0) {
      ctx.save();
      ctx.globalAlpha = 0.28 * aScale;
      ctx.strokeStyle = pal[0];
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(mx, my, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else if (cfg.mouse === 'network') {
      ensureNet();
      ctx.save();
      for (const n of net) {
        n.x += n.vx; n.y += n.vy;
        if (n.x < 0 || n.x > innerWidth) n.vx *= -1;
        if (n.y < 0 || n.y > innerHeight) n.vy *= -1;
        ctx.globalAlpha = 0.25 * aScale;
        ctx.fillStyle = pal[0];
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
        if (mx >= 0) {
          const d = Math.hypot(n.x - mx, n.y - my);
          if (d < 140) {
            ctx.globalAlpha = (1 - d / 140) * 0.45 * aScale;
            ctx.strokeStyle = pal[0]; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(mx, my); ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    // 2. Comet trail
    if (trail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < trail.length; i++) {
        const p0 = trail[i - 1], p1 = trail[i];
        ctx.globalAlpha = p1.life * 0.55 * aScale;
        ctx.strokeStyle = pal[i % pal.length] || pal[0];
        ctx.lineWidth = Math.max(1, (i / trail.length) * 5.5);
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      }
      ctx.restore();
    }
    for (let i = trail.length - 1; i >= 0; i--) {
      trail[i].life -= 0.055;
      if (trail[i].life <= 0) trail.splice(i, 1);
    }

    // 3. Expanding rings
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.r += (r.max - r.r) * 0.16;
      r.life -= r.dec;
      if (r.life <= 0) { rings.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = r.life * 0.7 * aScale;
      ctx.strokeStyle = r.col;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // 3b. Lightning bolts & laser beams
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.life -= 0.11;
      if (b.life <= 0) { bolts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = b.life * aScale;
      ctx.strokeStyle = b.col; ctx.lineWidth = 1.6;
      ctx.beginPath();
      b.pts.forEach(([px, py], idx) => idx ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
      ctx.stroke();
      ctx.restore();
    }
    for (let i = beams.length - 1; i >= 0; i--) {
      const bm = beams[i];
      bm.life -= 0.09;
      if (bm.life <= 0) { beams.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = bm.life * 0.7 * aScale;
      const g = ctx.createLinearGradient(bm.x - bm.w, bm.y, bm.x + bm.w, bm.y);
      g.addColorStop(0, 'transparent'); g.addColorStop(0.5, bm.col); g.addColorStop(1, 'transparent');
      ctx.strokeStyle = g; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(bm.x - bm.w, bm.y); ctx.lineTo(bm.x + bm.w, bm.y); ctx.stroke();
      ctx.restore();
    }

    // 4. Particles
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= p.dec;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += p.g || 0;
      if (p.t === 'ember') p.vx += Math.sin(p.life * 12 + p.phase) * 0.08;
      p.x += p.vx; p.y += p.vy;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life) * aScale;
      ctx.fillStyle = p.col;
      ctx.strokeStyle = p.col;

      if (p.t === 'dot' || p.t === 'ember') {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * p.life), 0, Math.PI * 2); ctx.fill();
      } else if (p.t === 'smoke') {
        p.r += 0.35;
        ctx.globalAlpha *= 0.35;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      } else if (p.t === 'bubble') {
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
      } else if (p.t === 'star') {
        const s = p.r * (0.5 + 0.6 * p.life);
        ctx.beginPath();
        ctx.moveTo(p.x - s, p.y); ctx.lineTo(p.x + s, p.y);
        ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x, p.y + s);
        ctx.lineWidth = 1.4; ctx.stroke();
      } else if (p.t === 'conf') {
        p.ang += p.spin;
        ctx.translate(p.x, p.y); ctx.rotate(p.ang);
        ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9);
      } else if (p.t === 'glyph') {
        ctx.font = `700 ${Math.round(p.r)}px var(--mono)`;
        ctx.fillText(p.txt, p.x, p.y);
      }
      ctx.restore();
    }

    const ambientActive = (cfg.mouse === 'network' || (cfg.mouse === 'magnetic' && mx >= 0)) && (performance.now() - lastMoveTs < 3000);
    if (!document.hidden && (hasLiveItems() || ambientActive)) {
      raf = requestAnimationFrame(tick);
    }
  }

  function hexAlpha(hex, a) {
    if (!hex || hex[0] !== '#') return `rgba(55,148,255,${a})`;
    const h = hex.length === 4 ? hex.replace(/([^#])/g, '$1$1') : hex;
    const n = parseInt(h.slice(1, 7), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function renderPop() {
    const pop = $('#fxPop'); if (!pop) return;
    const mk = (list, cur, attr) => list.map(([id, name, desc]) =>
      `<button class="${id === cur ? 'on' : ''}" data-${attr}="${id}" title="${esc(desc)}"><span>${esc(name)}</span></button>`
    ).join('');
    pop.innerHTML =
      '<div class="fx-head"><h4>Hiệu ứng giao diện (VS Code FX)</h4><button type="button" id="fxEco" class="sm' + (cfg.eco ? ' on' : '') + '" title="Tắt sạch hiệu ứng & giảm hoạt ảnh để nhẹ máy">🍃 Eco</button></div>' +
      '<div class="tgrp">Khi gõ chữ (Power Mode)</div><div class="fx-grid">' + mk(TYPING_FX, cfg.eco ? 'off' : cfg.typing, 'ft') + '</div>' +
      '<div class="tgrp">Khi rê chuột / Click</div><div class="fx-grid">' + mk(MOUSE_FX, cfg.eco ? 'off' : cfg.mouse, 'fm') + '</div>' +
      '<div class="fx-opts">' +
        '<label class="hint">Mức độ <select id="fxLevel"><option value="soft">Dịu nhẹ</option><option value="mid">Vừa</option><option value="vivid">Rực rỡ</option></select></label>' +
        '<label class="chk" style="color:var(--text)"><input type="checkbox" id="fxCombo"> Combo</label>' +
        '<label class="chk" style="color:var(--text)"><input type="checkbox" id="fxCaret"> Dòng sáng</label>' +
      '</div>';
    $('#fxLevel', pop).value = cfg.level;
    $('#fxCombo', pop).checked = !cfg.eco && cfg.combo;
    $('#fxCaret', pop).checked = !cfg.eco && cfg.caretGlow;
  }

  function applyBodyClasses() {
    document.body.classList.toggle('eco-mode', cfg.eco);
    document.body.classList.toggle('fx-spot', !cfg.eco && cfg.mouse === 'spotlight');
    document.body.classList.toggle('fx-caret', !cfg.eco && cfg.caretGlow);
  }
  function syncRuntime() {
    applyBodyClasses();
    if (!hasActiveCanvas()) clearFxState();
    resize();
    syncListeners();
    renderPop();
    syncSb();
  }
  function setEco(on) {
    const next = !!on;
    if (next && !cfg.eco) {
      LS.set('sqlab_fx_prev', JSON.stringify({ typing: cfg.typing, mouse: cfg.mouse, combo: cfg.combo, caretGlow: cfg.caretGlow }));
    } else if (!next && cfg.eco) {
      try {
        const prev = JSON.parse(LS.get('sqlab_fx_prev', 'null'));
        if (prev) {
          cfg.typing = prev.typing || 'sparks';
          cfg.mouse = prev.mouse || 'spotlight';
          cfg.combo = prev.combo !== false;
          cfg.caretGlow = prev.caretGlow !== false;
          LS.set('sqlab_fx_type', cfg.typing);
          LS.set('sqlab_fx_mouse', cfg.mouse);
          LS.set('sqlab_fx_combo', cfg.combo ? '1' : '0');
          LS.set('sqlab_fx_caret', cfg.caretGlow ? '1' : '0');
        }
      } catch (e) {}
    }
    cfg.eco = next;
    LS.set('sqlab_fx_eco', next ? '1' : '0');
    syncRuntime();
    if (!next && (cfg.mouse === 'network' || cfg.mouse === 'magnetic')) { lastMoveTs = performance.now(); ensureLoop(); }
  }
  function toggleEco() { setEco(!cfg.eco); }
  function exitEcoIfManual() {
    if (!cfg.eco) return;
    cfg.eco = false;
    LS.set('sqlab_fx_eco', '0');
  }
  function setTyping(t) { if (t !== 'off') exitEcoIfManual(); cfg.typing = t; LS.set('sqlab_fx_type', t); syncRuntime(); }
  function setMouse(m) {
    if (m !== 'off') exitEcoIfManual();
    cfg.mouse = m; LS.set('sqlab_fx_mouse', m);
    if (m !== 'network') net.length = 0;
    if (m !== 'magnetic') mag.length = 0;
    syncRuntime();
    if (!cfg.eco && (m === 'network' || m === 'magnetic')) { lastMoveTs = performance.now(); ensureLoop(); }
  }
  function setLevel(l) { cfg.level = l; LS.set('sqlab_fx_level', l); resize(); renderPop(); }
  function setCombo(v) { if (v) exitEcoIfManual(); cfg.combo = !!v; LS.set('sqlab_fx_combo', v ? '1' : '0'); if (!v && comboEl) comboEl.hidden = true; syncRuntime(); }
  function setCaretGlow(v) { if (v) exitEcoIfManual(); cfg.caretGlow = !!v; LS.set('sqlab_fx_caret', v ? '1' : '0'); syncRuntime(); }
  function syncSb() {
    const el = $('#sbFx');
    if (el) {
      if (cfg.eco) el.textContent = 'FX: Eco';
      else {
        const t = TYPING_FX.find(x => x[0] === cfg.typing)?.[1] || 'Tắt';
        const m = MOUSE_FX.find(x => x[0] === cfg.mouse)?.[1] || 'Tắt';
        el.textContent = `FX: ${t === 'Tắt' && m === 'Tắt' ? 'Tắt' : (t !== 'Tắt' ? t : m)}`;
      }
    }
    const ecoBtn = $('#sbEco');
    if (ecoBtn) {
      ecoBtn.classList.toggle('on', cfg.eco);
      ecoBtn.textContent = cfg.eco ? 'Eco: Bật' : 'Eco';
    }
  }

  function init() {
    cv = document.createElement('canvas');
    cv.className = 'fx-canvas';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    ctx = cv.getContext('2d');

    comboEl = document.createElement('div');
    comboEl.className = 'fx-combo';
    comboEl.hidden = true;
    document.body.appendChild(comboEl);

    refreshPalette();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      } else if (hasActiveCanvas() && hasLiveItems()) {
        ensureLoop();
      }
    });

    syncRuntime();
    if (!cfg.eco && cfg.mouse === 'network') { lastMoveTs = performance.now(); ensureLoop(); }

    const pop = $('#fxPop');
    if (pop) {
      pop.addEventListener('click', e => {
        if (e.target.closest('#fxEco')) { toggleEco(); return; }
        const bt = e.target.closest('[data-ft]'); if (bt) { setTyping(bt.dataset.ft); return; }
        const bm = e.target.closest('[data-fm]'); if (bm) { setMouse(bm.dataset.fm); return; }
      });
      pop.addEventListener('change', e => {
        if (e.target.id === 'fxLevel') setLevel(e.target.value);
        if (e.target.id === 'fxCombo') setCombo(e.target.checked);
        if (e.target.id === 'fxCaret') setCaretGlow(e.target.checked);
      });
    }
  }

  return { init, burstAt, refreshPalette, setTyping, setMouse, setLevel, setCombo, setCaretGlow, setEco, toggleEco, isEco: () => cfg.eco, getConfig: () => ({ ...cfg }) };
})();
