'use strict';
/* Trực quan hóa: Biểu đồ nhanh (Bar / Line / Pie SVG) & Sơ đồ quan hệ bảng (ERD tương tác) */
const VIZ_PAL = ['#3794ff', '#3fb950', '#d29922', '#f778ba', '#a371f7', '#56d4dd', '#f0883e', '#db61a2', '#79c0ff', '#7ee787'];

function makeChart(host) {
  host.innerHTML =
    '<div class="tool viz-bar">' +
      '<label class="hint">Loại <select class="c-type"><option value="bar">Cột (Bar)</option><option value="line">Đường (Line)</option><option value="pie">Tròn / Donut</option></select></label>' +
      '<label class="hint">Nhãn (X) <select class="c-x"></select></label>' +
      '<label class="hint">Giá trị (Y) <select class="c-y"></select></label>' +
      '<label class="hint">Gộp <select class="c-agg"><option value="none">Không gộp</option><option value="sum">Tổng (SUM)</option><option value="avg">Trung bình (AVG)</option><option value="cnt">Đếm (COUNT)</option></select></label>' +
      '<span class="sp"></span><span class="hint c-info"></span>' +
      '<button class="ghost sm c-dl">' + ic('dl') + 'Tải SVG</button>' +
    '</div>' +
    '<div class="viz-cv"><div class="viz-empty empty">Chạy một truy vấn SELECT có dữ liệu để vẽ biểu đồ.</div><div class="viz-tip" hidden></div></div>';

  const sType = $('.c-type', host), sX = $('.c-x', host), sY = $('.c-y', host), sAgg = $('.c-agg', host);
  const cv = $('.viz-cv', host), info = $('.c-info', host);
  let cur = null, lastSvg = '';

  const toNum = v => {
    if (typeof v === 'number' && isFinite(v)) return v;
    if (typeof v === 'string' && v.trim() !== '' && /^-?\d+(?:\.\d+)?$/.test(v.trim())) return Number(v.trim());
    return null;
  };
  const fmtNum = n => {
    const a = Math.abs(n);
    if (a >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, '') + 'B';
    if (a >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (a >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
  };

  function populateCols(res) {
    if (!res || !res.columns.length || !res.values.length) { sX.innerHTML = ''; sY.innerHTML = ''; return; }
    const cols = res.columns;
    const isNumCol = cols.map((_, ci) => {
      let hit = 0, tot = 0;
      for (const r of res.values.slice(0, 60)) { if (r[ci] !== null && r[ci] !== undefined) { tot++; if (toNum(r[ci]) !== null) hit++; } }
      return tot > 0 && hit / tot >= 0.7;
    });
    const prevX = sX.value, prevY = sY.value;
    sX.innerHTML = cols.map((c, i) => `<option value="${i}">${esc(c)}</option>`).join('');
    sY.innerHTML = cols.map((c, i) => `<option value="${i}">${esc(c)}${isNumCol[i] ? '' : ' (đếm)'}</option>`).join('');
    const defX = isNumCol.findIndex(x => !x);
    const defY = isNumCol.findIndex((x, i) => x && i !== (defX >= 0 ? defX : 0));
    sX.value = cols[+prevX] !== undefined ? prevX : String(defX >= 0 ? defX : 0);
    sY.value = cols[+prevY] !== undefined ? prevY : String(defY >= 0 ? defY : Math.min(1, cols.length - 1));
    if (!isNumCol[+sY.value]) sAgg.value = 'cnt';
  }

  function series() {
    if (!cur || !cur.values.length) return [];
    const xi = +sX.value || 0, yi = +sY.value || 0, agg = sAgg.value;
    if (agg === 'none') {
      return cur.values.slice(0, 60).map(r => ({
        x: r[xi] === null || r[xi] === undefined ? 'NULL' : String(r[xi]),
        y: toNum(r[yi]) ?? 0
      }));
    }
    const map = new Map();
    for (const r of cur.values) {
      const k = r[xi] === null || r[xi] === undefined ? 'NULL' : String(r[xi]);
      if (!map.has(k)) map.set(k, { sum: 0, cnt: 0 });
      const g = map.get(k);
      g.cnt++;
      const v = toNum(r[yi]);
      if (v !== null) g.sum += v;
    }
    return [...map.entries()].slice(0, 50).map(([k, g]) => ({
      x: k,
      y: agg === 'cnt' ? g.cnt : agg === 'avg' ? g.sum / g.cnt : g.sum
    }));
  }

  function render() {
    const empty = $('.viz-empty', cv), tip = $('.viz-tip', cv);
    const oldSvg = cv.querySelector('svg');
    if (oldSvg) oldSvg.remove();
    const oldLeg = cv.querySelector('.viz-leg');
    if (oldLeg) oldLeg.remove();
    if (!cur || !cur.values.length || !cur.columns.length) {
      if (empty) empty.hidden = false;
      info.textContent = ''; lastSvg = ''; return;
    }
    if (empty) empty.hidden = true;
    const data = series();
    const type = sType.value;
    const W = Math.max(480, cv.clientWidth - 16), H = Math.max(210, cv.clientHeight - 12);
    info.textContent = `${data.length} điểm dữ liệu`;

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'viz-svg');
    const total = data.reduce((a, d) => a + Math.max(0, d.y), 0);

    const bindTip = (el, label, val) => {
      el.addEventListener('mouseenter', e => {
        const pct = total > 0 ? ` (${((Math.max(0, val) / total) * 100).toFixed(1)}%)` : '';
        tip.innerHTML = `<b>${esc(label)}</b>: ${esc(fmtNum(val))}${pct}`;
        tip.hidden = false;
        const r = cv.getBoundingClientRect();
        tip.style.left = clamp(e.clientX - r.left + 12, 8, W - 180) + 'px';
        tip.style.top = clamp(e.clientY - r.top - 28, 6, H - 36) + 'px';
      });
      el.addEventListener('mousemove', e => {
        const r = cv.getBoundingClientRect();
        tip.style.left = clamp(e.clientX - r.left + 12, 8, W - 180) + 'px';
        tip.style.top = clamp(e.clientY - r.top - 28, 6, H - 36) + 'px';
      });
      el.addEventListener('mouseleave', () => { tip.hidden = true; });
    };

    if (type === 'pie') {
      const cx = Math.min(W * 0.34, H * 0.55), cy = H / 2, R = Math.max(40, Math.min(cx - 20, cy - 18)), rIn = R * 0.52;
      let ang = -Math.PI / 2;
      const sum = Math.max(1e-9, total);
      data.slice(0, 14).forEach((d, i) => {
        const v = Math.max(0, d.y);
        const da = (v / sum) * Math.PI * 2;
        if (da <= 0) return;
        const col = VIZ_PAL[i % VIZ_PAL.length];
        const a0 = ang, a1 = ang + da; ang = a1;
        const path = document.createElementNS(svgNS, 'path');
        if (da >= Math.PI * 2 - 0.001) {
          path.setAttribute('d', `M ${cx} ${cy - R} A ${R} ${R} 0 1 1 ${cx - 0.01} ${cy - R} Z M ${cx} ${cy - rIn} A ${rIn} ${rIn} 0 1 0 ${cx - 0.01} ${cy - rIn} Z`);
          path.setAttribute('fill-rule', 'evenodd');
        } else {
          const x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0);
          const x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
          const ix1 = cx + rIn * Math.cos(a1), iy1 = cy + rIn * Math.sin(a1);
          const ix0 = cx + rIn * Math.cos(a0), iy0 = cy + rIn * Math.sin(a0);
          const lg = da > Math.PI ? 1 : 0;
          path.setAttribute('d', `M ${x0} ${y0} A ${R} ${R} 0 ${lg} 1 ${x1} ${y1} L ${ix1} ${iy1} A ${rIn} ${rIn} 0 ${lg} 0 ${ix0} ${iy0} Z`);
        }
        path.setAttribute('fill', col);
        path.setAttribute('class', 'viz-slice');
        bindTip(path, d.x, d.y);
        svg.appendChild(path);
      });
      const txt = document.createElementNS(svgNS, 'text');
      txt.setAttribute('x', cx); txt.setAttribute('y', cy + 4);
      txt.setAttribute('text-anchor', 'middle'); txt.setAttribute('class', 'viz-center');
      txt.textContent = fmtNum(total);
      svg.appendChild(txt);
      const leg = document.createElement('div');
      leg.className = 'viz-leg';
      leg.innerHTML = data.slice(0, 14).map((d, i) => `<div><i style="background:${VIZ_PAL[i % VIZ_PAL.length]}"></i><span>${esc(d.x)}</span><b>${fmtNum(d.y)}</b></div>`).join('');
      cv.appendChild(svg); cv.appendChild(leg);
    } else {
      const padL = 56, padR = 18, padT = 18, padB = data.length > 8 ? 48 : 30;
      const cw = W - padL - padR, ch = H - padT - padB;
      const ys = data.map(d => d.y);
      let yMin = Math.min(0, ...ys), yMax = Math.max(0, ...ys);
      if (yMin === yMax) yMax = yMin + 1;
      const yPos = v => padT + ch - ((v - yMin) / (yMax - yMin)) * ch;

      for (let g = 0; g <= 4; g++) {
        const val = yMin + ((yMax - yMin) * g) / 4, yy = yPos(val);
        const ln = document.createElementNS(svgNS, 'line');
        ln.setAttribute('x1', padL); ln.setAttribute('x2', W - padR);
        ln.setAttribute('y1', yy); ln.setAttribute('y2', yy);
        ln.setAttribute('class', 'viz-grid');
        svg.appendChild(ln);
        const lb = document.createElementNS(svgNS, 'text');
        lb.setAttribute('x', padL - 7); lb.setAttribute('y', yy + 4);
        lb.setAttribute('text-anchor', 'end'); lb.setAttribute('class', 'viz-ax');
        lb.textContent = fmtNum(val);
        svg.appendChild(lb);
      }

      const step = cw / Math.max(1, data.length);
      if (type === 'bar') {
        const bw = Math.max(4, Math.min(44, step * 0.68)), y0 = yPos(0);
        data.forEach((d, i) => {
          const x = padL + i * step + (step - bw) / 2, yv = yPos(d.y);
          const rect = document.createElementNS(svgNS, 'rect');
          rect.setAttribute('x', x); rect.setAttribute('y', Math.min(y0, yv));
          rect.setAttribute('width', bw); rect.setAttribute('height', Math.max(2, Math.abs(yv - y0)));
          rect.setAttribute('rx', 3); rect.setAttribute('fill', VIZ_PAL[i % VIZ_PAL.length]);
          rect.setAttribute('class', 'viz-bar-el');
          bindTip(rect, d.x, d.y);
          svg.appendChild(rect);
        });
      } else {
        const pts = data.map((d, i) => [padL + (i + 0.5) * step, yPos(d.y)]);
        const area = document.createElementNS(svgNS, 'path');
        const y0 = yPos(0);
        area.setAttribute('d', `M ${pts[0][0]} ${y0} ` + pts.map(p => `L ${p[0]} ${p[1]}`).join(' ') + ` L ${pts[pts.length - 1][0]} ${y0} Z`);
        area.setAttribute('class', 'viz-area');
        svg.appendChild(area);
        const line = document.createElementNS(svgNS, 'path');
        line.setAttribute('d', 'M ' + pts.map(p => p.join(' ')).join(' L '));
        line.setAttribute('class', 'viz-line');
        svg.appendChild(line);
        pts.forEach(([px, py], i) => {
          const c = document.createElementNS(svgNS, 'circle');
          c.setAttribute('cx', px); c.setAttribute('cy', py); c.setAttribute('r', 4.5);
          c.setAttribute('class', 'viz-dot');
          bindTip(c, data[i].x, data[i].y);
          svg.appendChild(c);
        });
      }

      const maxLbl = Math.max(1, Math.floor(cw / 58));
      const skipN = Math.ceil(data.length / maxLbl);
      data.forEach((d, i) => {
        if (i % skipN !== 0) return;
        const x = padL + (i + 0.5) * step;
        const lb = document.createElementNS(svgNS, 'text');
        lb.setAttribute('x', x); lb.setAttribute('y', H - padB + 15);
        lb.setAttribute('text-anchor', data.length > 8 ? 'end' : 'middle');
        if (data.length > 8) lb.setAttribute('transform', `rotate(-25 ${x} ${H - padB + 15})`);
        lb.setAttribute('class', 'viz-ax');
        lb.textContent = d.x.length > 14 ? d.x.slice(0, 12) + '…' : d.x;
        svg.appendChild(lb);
      });
      cv.appendChild(svg);
    }
    lastSvg = new XMLSerializer().serializeToString(svg);
  }

  [sType, sX, sY, sAgg].forEach(el => { el.onchange = render; });
  $('.c-dl', host).onclick = () => {
    if (!lastSvg) return toast('Chưa có biểu đồ để tải', 'bad');
    download('bieu-do.svg', lastSvg, 'image/svg+xml');
    toast('Đã tải biểu đồ SVG', 'ok');
  };

  return {
    update(res) { cur = res; populateCols(res); render(); },
    refresh() { if (cur) render(); }
  };
}

function makeErd(host) {
  host.innerHTML =
    '<div class="tool viz-bar">' +
      '<button class="ghost sm e-auto">' + ic('erd') + 'Tự sắp xếp</button>' +
      '<button class="ghost sm e-cols">Chỉ hiện khóa</button>' +
      '<label class="chk" style="font-size:12px"><input type="checkbox" class="e-inf" checked> Gợi ý liên kết theo tên cột</label>' +
      '<span class="sp"></span>' +
      '<button class="icon e-zm" title="Thu nhỏ">-</button>' +
      '<span class="hint e-zval">100%</span>' +
      '<button class="icon e-zp" title="Phóng to">+</button>' +
      '<button class="ghost sm e-dl">' + ic('dl') + 'Tải SVG</button>' +
    '</div>' +
    '<div class="erd-vp"><div class="erd-stage"><svg class="erd-svg"></svg></div><div class="viz-empty empty" hidden>Chưa có bảng nào. Hãy chạy script tạo bảng hoặc nạp Dữ liệu mẫu.</div></div>';

  const vp = $('.erd-vp', host), stage = $('.erd-stage', host), svg = $('.erd-svg', host);
  const empty = $('.viz-empty', host), zVal = $('.e-zval', host), bCols = $('.e-cols', host), chkInf = $('.e-inf', host);
  let pos = new Map(), zoom = 1, keysOnly = false, cards = new Map();

  function autoLayout(tables) {
    pos.clear();
    const cols = Math.max(2, Math.ceil(Math.sqrt(tables.length)));
    tables.forEach((m, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      pos.set(m.name, { x: 28 + col * 270, y: 24 + row * 230 });
    });
  }

  function edges(tables) {
    const out = [], names = new Map(tables.map(t => [t.name.toLowerCase(), t]));
    const seen = new Set();
    for (const t of tables) {
      for (const f of (t.fks || [])) {
        const k = `${t.name}.${f.col}->${f.refTable}.${f.refCol}`;
        if (!seen.has(k) && names.has(f.refTable.toLowerCase())) {
          seen.add(k);
          out.push({ from: t.name, fromCol: f.col, to: names.get(f.refTable.toLowerCase()).name, toCol: f.refCol, inferred: false });
        }
      }
      if (chkInf.checked) {
        for (const c of t.cols) {
          const m = /^(.+)_id$/i.exec(c.n);
          if (!m) continue;
          const target = names.get(m[1].toLowerCase()) || names.get(m[1].toLowerCase() + 's');
          if (target && target.name !== t.name) {
            const pk = (target.cols.find(x => x.pk) || target.cols[0])?.n || 'id';
            const k = `${t.name}.${c.n}->${target.name}.${pk}`;
            if (!seen.has(k)) { seen.add(k); out.push({ from: t.name, fromCol: c.n, to: target.name, toCol: pk, inferred: true }); }
          }
        }
      }
    }
    return out;
  }

  function drawEdges() {
    const tables = schema.filter(m => m.type === 'table' || m.type === 'view');
    const list = edges(tables);
    let maxW = 900, maxH = 520;
    cards.forEach(el => {
      maxW = Math.max(maxW, el.offsetLeft + el.offsetWidth + 80);
      maxH = Math.max(maxH, el.offsetTop + el.offsetHeight + 80);
    });
    stage.style.width = maxW + 'px'; stage.style.height = maxH + 'px';
    svg.setAttribute('viewBox', `0 0 ${maxW} ${maxH}`);
    svg.setAttribute('width', maxW); svg.setAttribute('height', maxH);

    const defs = '<defs><marker id="erdArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 1 1 L 9 5 L 1 9 z" fill="currentColor"/></marker></defs>';
    let paths = '';
    for (const e of list) {
      const cA = cards.get(e.from), cB = cards.get(e.to);
      if (!cA || !cB) continue;
      const rA = cA.querySelector(`[data-col="${CSS.escape(e.fromCol)}"]`) || cA;
      const rB = cB.querySelector(`[data-col="${CSS.escape(e.toCol)}"]`) || cB;
      const y1 = cA.offsetTop + (rA === cA ? 24 : rA.offsetTop + rA.offsetHeight / 2);
      const y2 = cB.offsetTop + (rB === cB ? 24 : rB.offsetTop + rB.offsetHeight / 2);
      const leftToRight = cA.offsetLeft + cA.offsetWidth / 2 <= cB.offsetLeft + cB.offsetWidth / 2;
      const x1 = leftToRight ? cA.offsetLeft + cA.offsetWidth : cA.offsetLeft;
      const x2 = leftToRight ? cB.offsetLeft : cB.offsetLeft + cB.offsetWidth;
      const dx = Math.max(40, Math.abs(x2 - x1) * 0.45);
      const cx1 = leftToRight ? x1 + dx : x1 - dx, cx2 = leftToRight ? x2 - dx : x2 + dx;
      paths += `<path class="erd-edge${e.inferred ? ' inf' : ''}" d="M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}" marker-end="url(#erdArr)"><title>${esc(e.from)}.${esc(e.fromCol)} → ${esc(e.to)}.${esc(e.toCol)}${e.inferred ? ' (gợi ý)' : ''}</title></path>`;
    }
    svg.innerHTML = defs + paths;
  }

  function render() {
    stage.querySelectorAll('.erd-card').forEach(x => x.remove());
    cards.clear();
    const tables = schema.filter(m => m.type === 'table' || m.type === 'view');
    empty.hidden = tables.length > 0;
    if (!tables.length) { svg.innerHTML = ''; return; }
    if (!pos.size || tables.some(t => !pos.has(t.name))) autoLayout(tables);

    const fkSetOf = t => new Set((t.fks || []).map(f => f.col));
    for (const t of tables) {
      const p = pos.get(t.name) || { x: 30, y: 30 };
      const fks = fkSetOf(t);
      const showCols = keysOnly ? t.cols.filter(c => c.pk || fks.has(c.n) || /_id$/i.test(c.n)) : t.cols;
      const el = document.createElement('div');
      el.className = 'erd-card';
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
      el.innerHTML =
        `<div class="erd-head">${ic('table')}<b>${esc(t.name)}</b><span>${t.n ?? ''}</span><button class="icon erd-act" title="SELECT *">${ic('play')}</button></div>` +
        `<div class="erd-cols">${showCols.map(c => `<div class="erd-col" data-col="${esc(c.n)}"><span class="cn">${esc(c.n)}</span>${c.pk ? '<b>PK</b>' : ''}${fks.has(c.n) ? '<b class="fk">FK</b>' : ''}<small>${esc(c.t || '')}</small></div>`).join('') || '<div class="erd-col"><small>(không có cột khóa)</small></div>'}</div>`;

      const head = $('.erd-head', el);
      head.addEventListener('pointerdown', ev => {
        if (ev.target.closest('button')) return;
        ev.preventDefault(); head.setPointerCapture(ev.pointerId);
        const sx = ev.clientX, sy = ev.clientY, ox = p.x, oy = p.y;
        const mv = e2 => {
          p.x = Math.max(8, ox + (e2.clientX - sx) / zoom);
          p.y = Math.max(8, oy + (e2.clientY - sy) / zoom);
          el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
          drawEdges();
        };
        const up = () => { head.removeEventListener('pointermove', mv); head.removeEventListener('pointerup', up); };
        head.addEventListener('pointermove', mv); head.addEventListener('pointerup', up);
      });
      $('.erd-act', el).onclick = () => selectFrom(t.name, t.schema || (ENG.kind === 'pg' ? 'public' : 'main'), true);
      head.ondblclick = () => openInspector(t.name, t.schema || (ENG.kind === 'pg' ? 'public' : 'main'));
      stage.appendChild(el);
      cards.set(t.name, el);
    }
    stage.style.transform = `scale(${zoom})`;
    zVal.textContent = Math.round(zoom * 100) + '%';
    drawEdges();
  }

  $('.e-auto', host).onclick = () => { autoLayout(schema); render(); };
  bCols.onclick = () => { keysOnly = !keysOnly; bCols.textContent = keysOnly ? 'Hiện tất cả cột' : 'Chỉ hiện khóa'; render(); };
  chkInf.onchange = () => drawEdges();
  $('.e-zm', host).onclick = () => { zoom = clamp(zoom - 0.15, 0.5, 1.6); render(); };
  $('.e-zp', host).onclick = () => { zoom = clamp(zoom + 0.15, 0.5, 1.6); render(); };
  $('.e-dl', host).onclick = () => {
    if (!cards.size) return toast('Chưa có bảng nào để xuất ERD', 'bad');
    const w = parseInt(stage.style.width, 10) || 900, h = parseInt(stage.style.height, 10) || 520;
    let body = svg.innerHTML;
    cards.forEach((el, nm) => {
      const x = el.offsetLeft, y = el.offsetTop, cw = el.offsetWidth, ch = el.offsetHeight;
      body += `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="6" fill="#1e222a" stroke="#3b4252"/><text x="${x + 10}" y="${y + 20}" fill="#e5e7eb" font-family="sans-serif" font-size="13" font-weight="bold">${esc(nm)}</text>`;
    });
    const out = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><style>.erd-edge{fill:none;stroke:#3794ff;stroke-width:2}.erd-edge.inf{stroke:#8e9299;stroke-dasharray:5 4}</style>${body}</svg>`;
    download('so-do-erd.svg', out, 'image/svg+xml');
    toast('Đã tải sơ đồ ERD (.svg)', 'ok');
  };

  return { render };
}
