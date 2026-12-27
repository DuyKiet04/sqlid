'use strict';
/* Bản đồ xem trước (Leaflet, nhúng sẵn trong thư mục vendor/): mỗi cột hình học một màu, đè lớp lên nhau */
const MAP_COLORS = ['#e63946', '#1d6fe0', '#16a085', '#f39c12', '#8e44ad', '#00a8cc', '#d62f87', '#6a994e'];
const BASEMAPS = {
  'OpenStreetMap': { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attr: '© OpenStreetMap', max: 19 },
  'Sáng (Carto)': { url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', attr: '© OpenStreetMap © CARTO', max: 20 },
  'Tối (Carto)': { url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', attr: '© OpenStreetMap © CARTO', max: 20 },
  'Vệ tinh (Esri)': { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', attr: 'Tiles © Esri', max: 19 },
  'Địa hình (OpenTopoMap)': { url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', attr: '© OpenTopoMap', max: 17 },
  'Không nền (làm việc offline)': null
};
let _leafletP = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (!_leafletP) _leafletP = new Promise((res, rej) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'vendor/leaflet.css'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = 'vendor/leaflet.js'; s.onload = () => res(window.L); s.onerror = () => { _leafletP = null; rej(new Error('không nạp được Leaflet')); };
    document.head.appendChild(s);
  });
  return _leafletP;
}

function makeMap(host) {
  host.innerHTML =
    '<div class="maptool">' +
      '<select class="mapbase" aria-label="Lớp nền bản đồ"></select>' +
      '<button class="ghost sm mapfit">Căn khung</button>' +
      '<span class="mapsep"></span>' +
      '<button class="ghost sm mapdraw" data-dm="point" title="Click bản đồ để lấy ST_MakePoint(lon, lat)">Lấy điểm</button>' +
      '<button class="ghost sm mapdraw" data-dm="line" title="Click nhiều điểm trên bản đồ để tạo LINESTRING">Vẽ Line</button>' +
      '<button class="ghost sm mapdraw" data-dm="poly" title="Click ≥3 điểm để tạo POLYGON">Vẽ Vùng</button>' +
      '<button class="ghost sm mapclear" hidden title="Xóa hình tạm vừa chấm">Xóa nét</button>' +
      '<span class="hint mapinfo"></span>' +
    '</div>' +
    '<div class="mapwrap"><div class="mapcv"></div><div class="mappick" hidden><code class="mappick-sql"></code><button class="sm primary mappick-copy">Copy SQL</button><button class="sm mappick-ins">Chèn</button><button class="icon mappick-x" title="Đóng">×</button></div><div class="maplegend" hidden></div><div class="mapmsg"></div></div>';
  const sel = $('.mapbase', host), cv = $('.mapcv', host), legend = $('.maplegend', host), msg = $('.mapmsg', host), info = $('.mapinfo', host);
  const pickBar = $('.mappick', host), pickSql = $('.mappick-sql', host), clearBtn = $('.mapclear', host);
  sel.innerHTML = Object.keys(BASEMAPS).map(k => `<option>${esc(k)}</option>`).join('');
  let map = null, base = null, layers = [], cur = null, tileErr = 0;
  let drawMode = '', drawPts = [], drawLayer = null, lastSql = '';
  const dark = () => isDarkTheme();
  sel.value = LS.get('sqlab_base', '') in BASEMAPS ? LS.get('sqlab_base', '') : (dark() ? 'Tối (Carto)' : 'Sáng (Carto)');
  function setBase(name) {
    LS.set('sqlab_base', name);
    if (!map) return;
    if (base) { map.removeLayer(base); base = null; }
    const b = BASEMAPS[name];
    tileErr = 0;
    if (b) {
      base = L.tileLayer(b.url, { attribution: b.attr, maxZoom: b.max, subdomains: 'abc' }).addTo(map).bringToBack();
      base.on('tileerror', () => { if (++tileErr === 3) info.textContent = '⚠ Không tải được nền bản đồ (cần Internet). Hình vẫn được vẽ; chọn "Không nền" để dùng offline.'; });
      base.on('tileload', () => { tileErr = 0; });
    }
    cv.style.background = b ? '' : (dark() ? '#0d1220' : '#f2f4f8');
  }
  const fmtLL = p => `${p[0].toFixed(5)} ${p[1].toFixed(5)}`;
  function buildDrawSql() {
    if (!drawPts.length) return '';
    if (drawMode === 'point' || drawPts.length === 1) {
      const [lon, lat] = drawPts[drawPts.length - 1];
      return `ST_SetSRID(ST_MakePoint(${lon.toFixed(5)}, ${lat.toFixed(5)}), 4326)`;
    }
    if (drawMode === 'line') {
      return `ST_GeomFromText('LINESTRING(${drawPts.map(fmtLL).join(', ')})', 4326)`;
    }
    if (drawMode === 'poly' && drawPts.length >= 3) {
      const ring = drawPts.concat([drawPts[0]]);
      return `ST_GeomFromText('POLYGON((${ring.map(fmtLL).join(', ')}))', 4326)`;
    }
    return `-- Chấm thêm ${3 - drawPts.length} điểm nữa để khép đa giác...`;
  }
  function paintDraw() {
    if (drawLayer && map) { map.removeLayer(drawLayer); drawLayer = null; }
    if (!map || !drawPts.length) { pickBar.hidden = true; clearBtn.hidden = true; return; }
    const g = L.layerGroup();
    const lls = drawPts.map(([lon, lat]) => [lat, lon]);
    if (drawMode === 'line' && lls.length >= 2) L.polyline(lls, { color: '#f59e0b', weight: 3, dashArray: '6 4' }).addTo(g);
    if (drawMode === 'poly' && lls.length >= 3) L.polygon(lls, { color: '#f59e0b', weight: 2.5, fillColor: '#f59e0b', fillOpacity: 0.2 }).addTo(g);
    else if (drawMode === 'poly' && lls.length === 2) L.polyline(lls, { color: '#f59e0b', weight: 2.5, dashArray: '5 4' }).addTo(g);
    lls.forEach(ll => L.circleMarker(ll, { radius: 5, color: '#fff', weight: 1.5, fillColor: '#f59e0b', fillOpacity: 1 }).addTo(g));
    drawLayer = g.addTo(map);
    lastSql = buildDrawSql();
    pickSql.textContent = lastSql;
    pickBar.hidden = false;
    clearBtn.hidden = false;
  }
  function setDrawMode(m) {
    drawMode = drawMode === m ? '' : m;
    drawPts = [];
    host.querySelectorAll('.mapdraw').forEach(b => b.classList.toggle('on', b.dataset.dm === drawMode));
    cv.style.cursor = drawMode ? 'crosshair' : '';
    paintDraw();
    if (drawMode) info.textContent = drawMode === 'point' ? 'Click bản đồ để lấy ST_MakePoint(lon, lat)' : 'Click nhiều điểm trên bản đồ để dựng WKT (4326)';
  }
  async function ensure() {
    const L = await loadLeaflet();
    if (!map) {
      let canvasOk = false; try { canvasOk = !!document.createElement('canvas').getContext('2d'); } catch (e) {}
      map = L.map(cv, { preferCanvas: canvasOk, worldCopyJump: true }).setView([10.7769, 106.7009], 13);
      setBase(sel.value);
      map.on('click', e => {
        if (!drawMode) return;
        const pt = [e.latlng.lng, e.latlng.lat];
        if (drawMode === 'point') drawPts = [pt];
        else drawPts.push(pt);
        paintDraw();
      });
    }
    return L;
  }
  const countVerts = g => {
    if (!g) return 0;
    const c = g.coordinates;
    if (g.type === 'Point') return 1;
    if (g.type === 'LineString' || g.type === 'MultiPoint') return c.length;
    if (g.type === 'Polygon' || g.type === 'MultiLineString') return c.reduce((s, r) => s + r.length, 0);
    if (g.type === 'MultiPolygon') return c.reduce((s, p) => s + p.reduce((a, r) => a + r.length, 0), 0);
    if (g.type === 'GeometryCollection') return (g.geometries || []).reduce((s, x) => s + countVerts(x), 0);
    return 0;
  };
  const popup = (res, ri, skip, featGeom, geoColIdx) => {
    const rawGeo = typeof geoColIdx === 'number' ? String(res.values[ri][geoColIdx] || '') : '';
    const sridM = /SRID=(\d+)/i.exec(rawGeo);
    const gBadge = featGeom ? `<tr><th>Hình học</th><td>${esc(featGeom.type)} · ${countVerts(featGeom)} đỉnh${sridM ? ` · SRID ${sridM[1]}` : ''}</td></tr>` : '';
    const rows = res.columns.map((c, i) => skip.has(i) ? '' : `<tr><th>${esc(c)}</th><td>${esc(res.values[ri][i] === null ? 'NULL' : String(res.values[ri][i]).slice(0, 80))}</td></tr>`).filter(Boolean).slice(0, 12);
    return `<table class="mappop">${gBadge}${rows.join('') || '<tr><td>(không có thuộc tính)</td></tr>'}</table>`;
  };
  async function draw() {
    const res = cur; if (!res) return;
    msg.hidden = true; legend.hidden = true;
    layers.forEach(l => map && map.removeLayer(l.layer)); layers = [];
    if (!res.geo || !res.geo.length) { msg.hidden = false; msg.innerHTML = 'Kết quả chưa có cột hình học (<b>geometry / geography</b>, hoặc chữ WKT/GeoJSON như <code>ST_AsText(geom)</code>).<br>Thử: <code>SELECT ten, geom FROM diem;</code> hoặc <code>SELECT geom, ST_Buffer(geom::geography, 500)::geometry FROM diem;</code>'; info.textContent = ''; return; }
    const L = await ensure(), skip = new Set(res.geo.map(g => g.ci));
    res.geo.forEach((g, k) => {
      const color = MAP_COLORS[k % MAP_COLORS.length], feats = [];
      for (let ri = 0; ri < res.values.length && feats.length < 5000; ri++) {
        if (!g.gj[ri]) continue; let geom; try { geom = JSON.parse(g.gj[ri]); } catch (e) { continue; }
        feats.push({ type: 'Feature', geometry: geom, properties: { ri } });
      }
      const layer = L.geoJSON({ type: 'FeatureCollection', features: feats }, {
        style: () => ({ color, weight: 2.5, fillColor: color, fillOpacity: 0.25 }),
        pointToLayer: (f, ll) => L.circleMarker(ll, { radius: 6, color: '#fff', weight: 1.5, fillColor: color, fillOpacity: 0.95 }),
        onEachFeature: (f, l) => l.bindPopup(() => popup(res, f.properties.ri, skip, f.geometry, g.ci))
      }).addTo(map);
      layers.push({ name: g.name, color, layer, n: feats.length });
    });
    legend.hidden = false;
    legend.innerHTML = layers.map((l, i) => `<label><input type="checkbox" data-i="${i}" checked><i style="background:${l.color}"></i>${esc(l.name)} <small>(${l.n})</small></label>`).join('');
    fit(); info.textContent = `${layers.reduce((a, l) => a + l.n, 0)} hình · ${layers.length} lớp`;
  }
  function fit() {
    if (!map || !layers.length) return;
    const b = L.featureGroup(layers.filter(l => map.hasLayer(l.layer)).map(l => l.layer)).getBounds();
    if (b.isValid()) map.fitBounds(b.pad(0.15), { maxZoom: 17 });
  }
  sel.onchange = () => setBase(sel.value);
  $('.mapfit', host).onclick = fit;
  host.querySelectorAll('.mapdraw').forEach(b => { b.onclick = async () => { await ensure(); setDrawMode(b.dataset.dm); }; });
  clearBtn.onclick = () => { drawPts = []; paintDraw(); };
  $('.mappick-copy', host).onclick = async () => { if (lastSql && !lastSql.startsWith('--')) toast(await copyText(lastSql) ? 'Đã copy SQL hình học' : 'Không copy được', 'ok'); };
  $('.mappick-ins', host).onclick = () => { if (lastSql && !lastSql.startsWith('--') && typeof editors !== 'undefined' && editors.query) { editors.query.insert(lastSql); editors.query.ta.focus(); toast('Đã chèn SQL vào khung Truy vấn', 'ok'); } };
  $('.mappick-x', host).onclick = () => setDrawMode('');
  legend.onchange = e => { const i = +e.target.dataset.i; if (e.target.checked) layers[i].layer.addTo(map); else map.removeLayer(layers[i].layer); };
  return {
    async show(res) {
      cur = res;
      try { await draw(); } catch (e) { msg.hidden = false; msg.textContent = 'Không vẽ được bản đồ: ' + e.message; }
    },
    async refresh() { if (!map) return; map.invalidateSize(); if (layers.length) fit(); },
    notice(html, cta) {
      layers.forEach(l => map && map.removeLayer(l.layer)); layers = []; legend.hidden = true; info.textContent = '';
      msg.hidden = false; msg.innerHTML = '<div>' + html + '</div>';
      if (cta) { const b = document.createElement('button'); b.className = 'primary'; b.textContent = cta.label; b.onclick = cta.fn; msg.firstChild.appendChild(document.createElement('br')); msg.firstChild.appendChild(b); }
    },
    hasMap: () => !!map,
    destroy() {
      if (drawLayer) { try { map && map.removeLayer(drawLayer); } catch (e) {} drawLayer = null; }
      drawMode = ''; drawPts = []; lastSql = ''; pickBar.hidden = true; clearBtn.hidden = true;
      host.querySelectorAll('.mapdraw').forEach(b => b.classList.remove('on'));
      cv.style.cursor = '';
      if (base) { try { base.off(); map && map.removeLayer(base); } catch (e) {} base = null; }
      layers.forEach(l => { try { map && map.removeLayer(l.layer); } catch (e) {} });
      layers = []; cur = null; tileErr = 0;
      if (map) { try { map.remove(); } catch (e) {} map = null; }
      legend.hidden = true; legend.innerHTML = ''; info.textContent = ''; msg.innerHTML = ''; msg.hidden = true;
    }
  };
}
