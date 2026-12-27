'use strict';
/* Không gian làm bài tập SQL: Chế độ A (Khung trái), B (Cửa sổ nổi PiP), C (Sidebar), tự tách câu, dán ảnh Ctrl+V, liên kết code & highlight bảng/cột */

const EX = (() => {
  const mkEmpty = () => ({ items: [], active: 0, view: 'one', autoLink: false, globalImgs: [] });
  let state = mkEmpty();
  let mode = LS.get('sqlab_ex_mode', 'side'); // 'split' (A) | 'float' (B) | 'side' (C)
  let floatOpen = false;
  let floatCollapsed = false;
  let floatRect = (() => {
    try { return JSON.parse(LS.get('sqlab_ex_rect', 'null')); } catch (e) { return null; }
  })() || { x: 0, y: 64, w: 390, h: 460 };
  let curProjId = null;
  let saveTimer = 0;
  let imgZoom = 1;
  let box = null;

  /* ---------- Lưu trữ IndexedDB theo từng database ---------- */
  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (curProjId) idb.set('ex:' + curProjId, state).catch(() => {});
    }, 800);
  }
  async function loadProject(pid) {
    clearTimeout(saveTimer);
    if (curProjId) { try { await idb.set('ex:' + curProjId, state); } catch (e) {} }
    curProjId = pid;
    try {
      const saved = await idb.get('ex:' + pid);
      state = (saved && Array.isArray(saved.items)) ? { ...mkEmpty(), ...saved } : mkEmpty();
    } catch (e) { state = mkEmpty(); }
    if (state.active >= state.items.length) state.active = Math.max(0, state.items.length - 1);
    render();
  }

  /* ---------- Tự tách đề bài thông minh ---------- */
  function stripSqlCom(line) {
    return line.replace(/^[ \t]*--[ \t]?/, '');
  }
  function parseQuestions(raw) {
    const src = String(raw || '').replace(/\r\n/g, '\n').trim();
    if (!src) return [];
    const lines = src.split('\n');
    const qStartRe = /^[ \t]*(?:--[ \t]*|#+[ \t]*|\*\*[ \t]*)?((?:Câu|Bài|Question|Problem|Ex|Q)[ \t]*\d+|\d+[.)\/])(?:[ \t]*[:.\-\)]|\s)(.*)$/i;
    const grpRe = /^[ \t]*(?:--[ \t]*|#+[ \t]*)?(Mức[ \t]*\d+[^\n]*|Phần[ \t]*\d+[^\n]*|Part[ \t]*\d+[^\n]*|Level[ \t]*\d+[^\n]*)$/i;

    const hasExplicit = lines.some(l => qStartRe.test(l));
    const out = [];
    let curGroup = '', cur = null;

    const pushCur = () => {
      if (!cur) return;
      const body = cur.lines.join('\n').trim();
      if (body || cur.title) out.push({ id: uid(), title: cur.title || ('Câu ' + (out.length + 1)), group: cur.group, text: body, done: false, sql: '', imgs: [] });
      cur = null;
    };

    if (hasExplicit) {
      for (const rawLine of lines) {
        const gm = grpRe.exec(rawLine);
        if (gm && !qStartRe.test(rawLine)) {
          curGroup = stripSqlCom(gm[1]).trim();
          continue;
        }
        const qm = qStartRe.exec(rawLine);
        if (qm) {
          pushCur();
          const num = qm[1].replace(/[.)\/]+$/, '').trim();
          const title = /^(câu|bài|question|problem|ex|q)/i.test(num) ? num.replace(/\s+/g, ' ') : ('Câu ' + num);
          const rest = (qm[2] || '').trim();
          cur = { title, group: curGroup, lines: rest ? [rest] : [] };
        } else {
          const clean = stripSqlCom(rawLine);
          if (cur) cur.lines.push(clean);
          else if (clean.trim()) cur = { title: 'Câu 1', group: curGroup, lines: [clean] };
        }
      }
      pushCur();
      return out;
    }

    // Kiểm tra dạng comment SQL theo cụm (như -- Mức 1: ... \n -- Lọc danh sách...:) hoặc đoạn cách nhau dòng trống
    const cleanLines = lines.map(l => {
      const gm = grpRe.exec(l);
      if (gm) return { type: 'grp', text: stripSqlCom(gm[1]).trim() };
      return { type: 'txt', text: stripSqlCom(l) };
    });

    let buf = [];
    const flushBuf = () => {
      const txt = buf.join('\n').trim();
      buf = [];
      if (!txt) return;
      out.push({ id: uid(), title: 'Câu ' + (out.length + 1), group: curGroup, text: txt, done: false, sql: '', imgs: [] });
    };

    for (const item of cleanLines) {
      if (item.type === 'grp') {
        flushBuf();
        curGroup = item.text;
      } else if (!item.text.trim()) {
        flushBuf();
      } else {
        buf.push(item.text);
      }
    }
    flushBuf();
    return out;
  }

  /* ---------- Tô sáng tên Bảng & Cột trong đề bài ---------- */
  function colOwners(colLc) {
    const owners = [];
    for (const m of schema) {
      if (m.cols.some(c => c.n.toLowerCase() === colLc)) owners.push(m.name);
    }
    return owners;
  }
  function renderRichText(text) {
    const parts = String(text || '').split(/([A-Za-z_][A-Za-z0-9_]*)/g);
    return parts.map((p, i) => {
      if (i % 2 === 0) return esc(p).replace(/\n/g, '<br>');
      const lc = p.toLowerCase();
      if (typeof NAMES !== 'undefined' && NAMES.t.has(lc)) {
        const tbl = schema.find(m => m.name.toLowerCase() === lc);
        const info = tbl ? `${tbl.name} (${tbl.cols.map(c => c.n).slice(0, 6).join(', ')})` : p;
        return `<button type="button" class="ex-tok tbl" data-ins="${esc(p)}" title="Bảng ${esc(info)} — bấm để chèn vào editor">${esc(p)}</button>`;
      }
      if (typeof NAMES !== 'undefined' && NAMES.c.has(lc)) {
        const own = colOwners(lc);
        const info = own.length ? `Cột của: ${own.join(', ')}` : 'Cột';
        return `<button type="button" class="ex-tok col" data-ins="${esc(p)}" title="${esc(info)} — bấm để chèn vào editor">${esc(p)}</button>`;
      }
      return esc(p);
    }).join('');
  }

  /* ---------- Xử lý ảnh dán (Ctrl+V) hoặc chọn file ---------- */
  function readImageFile(file) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => {
        const raw = r.result;
        const needCompress = file.size > 120000 || /image\/(png|bmp|tiff)/i.test(file.type || '');
        const img = new Image();
        img.onload = () => {
          const maxW = 1400;
          if (!needCompress && img.width <= maxW) { img.src = ''; return res(raw); }
          const scale = img.width > maxW ? maxW / img.width : 1;
          const cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(img.width * scale));
          cv.height = Math.max(1, Math.round(img.height * scale));
          const ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0, cv.width, cv.height);
          const out = cv.toDataURL('image/webp', 0.82);
          cv.width = cv.height = 0;
          img.src = '';
          res(out && out.length < raw.length ? out : raw);
        };
        img.onerror = () => res(raw);
        img.src = raw;
      };
      r.onerror = rej;
      r.readAsDataURL(file);
    });
  }

  async function addImageFiles(files, toGlobal = false) {
    const imgs = [...files].filter(f => f && f.type && f.type.startsWith('image/'));
    if (!imgs.length) return false;
    for (const f of imgs) {
      const url = await readImageFile(f);
      if (!toGlobal && state.items[state.active]) state.items[state.active].imgs.push(url);
      else state.globalImgs.push(url);
    }
    saveSoon(); render();
    toast(`Đã đính kèm ${imgs.length} ảnh đề bài`, 'ok');
    return true;
  }

  function openLightbox(src, owner, idx) {
    imgZoom = 1;
    $('#exImgEl').src = src;
    $('#exImgEl').style.transform = 'scale(1)';
    $('#exImgZoom').textContent = '100%';
    $('#exImgModal')._del = () => {
      if (owner === 'global') state.globalImgs.splice(idx, 1);
      else if (state.items[owner]) state.items[owner].imgs.splice(idx, 1);
      saveSoon(); render();
    };
    $('#exImgModal').hidden = false;
  }

  /* ---------- Liên kết câu hỏi <-> Code SQL ---------- */
  function saveCurQueryToItem(idx) {
    const it = state.items[idx];
    if (!it || !editors.query) return;
    it.sql = editors.query.ta.value;
    saveSoon();
  }
  function selectQuestion(nextIdx) {
    if (nextIdx < 0 || nextIdx >= state.items.length) return;
    if (state.autoLink && nextIdx !== state.active) saveCurQueryToItem(state.active);
    state.active = nextIdx;
    if (state.autoLink && editors.query) {
      const it = state.items[nextIdx];
      const fallback = `-- ${it.title}${it.group ? ' (' + it.group + ')' : ''}: ${it.text.replace(/\s+/g, ' ').slice(0, 140)}\n`;
      editors.query.load(it.sql || fallback);
    }
    saveSoon(); render();
  }
  function insertQuestionComment(idx) {
    const it = state.items[idx]; if (!it || !editors.query) return;
    const summary = it.text.split('\n').map(l => '-- ' + l).join('\n');
    const snip = `-- ${it.title}${it.group ? ' · ' + it.group : ''}\n${summary}\n`;
    editors.query.appendSelect(snip);
    toast(`Đã chèn ${it.title} vào khung Truy vấn`, 'ok');
  }
  function exportSolutionsSql() {
    if (!state.items.length) return toast('Chưa có câu hỏi nào để xuất', 'bad');
    if (state.autoLink) saveCurQueryToItem(state.active);
    const lines = ['-- ============================================', '-- BÀI LÀM SQLab (' + (curProject()?.name || 'Database') + ')', '-- ============================================\n'];
    state.items.forEach(it => {
      lines.push(`-- [${it.done ? 'x' : ' '}] ${it.title}${it.group ? ' (' + it.group + ')' : ''}`);
      it.text.split('\n').forEach(l => lines.push('-- ' + l));
      lines.push(it.sql && it.sql.trim() ? it.sql.trim() : '-- (Chưa có code lưu cho câu này)');
      lines.push('');
    });
    download(safeName(curProject()?.name || 'bai-tap') + '_bai_lam.sql', lines.join('\n'), 'text/plain');
    toast('Đã xuất file .sql gồm đề và bài làm', 'ok');
  }

  /* ---------- Chuyển đổi 3 chế độ hiển thị (Kiểu A, Kiểu B, Kiểu C) ---------- */
  function applyFloatRect() {
    const fl = $('#exFloat'); if (!fl) return;
    const w = clamp(floatRect.w || 390, 270, Math.max(300, innerWidth - 24));
    const h = clamp(floatRect.h || 460, 180, Math.max(220, innerHeight - 60));
    const x = floatRect.x > 0 ? clamp(floatRect.x, 8, Math.max(8, innerWidth - w - 8)) : Math.max(12, innerWidth - w - 22);
    const y = clamp(floatRect.y || 54, 46, Math.max(46, innerHeight - 90));
    Object.assign(floatRect, { x, y, w, h });
    fl.style.left = x + 'px'; fl.style.top = y + 'px';
    fl.style.width = w + 'px';
    fl.style.height = floatCollapsed ? 'auto' : h + 'px';
    fl.classList.toggle('collapsed', floatCollapsed);
  }
  function setMode(next, opts = {}) {
    if (next === 'float') {
      mode = 'float'; floatOpen = true;
      LS.set('sqlab_ex_mode', 'float');
      if (curLayout === 'ex') setLayout('std');
      const fl = $('#exFloat'), fb = $('#exFloatBody');
      if (fb && box && box.parentNode !== fb) fb.appendChild(box);
      applyFloatRect();
      if (fl) fl.hidden = false;
    } else if (next === 'split') {
      mode = 'split'; floatOpen = false;
      LS.set('sqlab_ex_mode', 'split');
      if ($('#exFloat')) $('#exFloat').hidden = true;
      const slot = $('#pEx');
      if (slot && box && box.parentNode !== slot) slot.appendChild(box);
      if (curLayout !== 'ex' && !opts.fromLayout) setLayout('ex');
    } else {
      mode = 'side'; floatOpen = false;
      LS.set('sqlab_ex_mode', 'side');
      if ($('#exFloat')) $('#exFloat').hidden = true;
      if (curLayout === 'ex' && !opts.fromLayout) setLayout('std');
      const slot = $('#sEx');
      if (slot && box && box.parentNode !== slot) slot.appendChild(box);
      if (!opts.silent) { setMin(false); setSideTab('ex'); }
    }
    render();
  }
  function addFromText(raw, opts = {}) {
    const added = parseQuestions(raw);
    if (!added.length) return 0;
    if (opts.answerSql && added[0]) added[0].answerSql = opts.answerSql;
    state.items.push(...added);
    state.active = state.items.length - added.length;
    saveSoon();
    if (opts.mode) setMode(opts.mode); else render();
    return added.length;
  }
  function toggleFloat() {
    if (floatOpen && !$('#exFloat').hidden) {
      floatOpen = false; $('#exFloat').hidden = true;
      setMode('side', { silent: true });
    } else setMode('float');
  }

  /* ---------- Render UI Đề bài ---------- */
  function renderCard(it, i, total) {
    const active = i === state.active;
    const imgs = (it.imgs || []).map((src, ii) => `<div class="ex-thumb"><img src="${src}" data-img="${i}:${ii}" alt="Ảnh đề ${esc(it.title)}"><button class="icon ex-imgdel" data-delimg="${i}:${ii}" title="Xóa ảnh">${ic('x')}</button></div>`).join('');
    return `
      <div class="ex-card${active ? ' on' : ''}${it.done ? ' done' : ''}" data-qi="${i}">
        <div class="ex-ch">
          <label class="ex-chk" title="Đánh dấu đã hoàn thành"><input type="checkbox" data-done="${i}" ${it.done ? 'checked' : ''}><span>${esc(it.title)}</span></label>
          ${it.group ? `<span class="ex-grp">${esc(it.group)}</span>` : ''}
          ${it.sql && it.sql.trim() ? `<span class="ex-saved" title="Đã lưu code SQL cho câu này">SQL</span>` : ''}
          <span class="sp"></span>
          <button class="icon" data-editq="${i}" title="Sửa nội dung câu">${ic('edit')}</button>
          <button class="icon" data-delq="${i}" title="Xóa câu này">${ic('trash')}</button>
        </div>
        <div class="ex-body">${renderRichText(it.text)}</div>
        ${imgs ? `<div class="ex-imgs">${imgs}</div>` : ''}
        <div class="ex-cacts">
          <button class="ghost sm" data-insc="${i}" title="Chèn chú thích câu hỏi vào khung Truy vấn">${ic('insert')}Chèn -- Câu</button>
          <button class="ghost sm" data-savecode="${i}" title="Lưu code đang viết ở khung Truy vấn cho câu này">Lưu code</button>
          ${it.sql && it.sql.trim() ? `<button class="ghost sm" data-loadcode="${i}" title="Nạp lại code đã lưu của câu này">Mở code</button>` : ''}
          ${it.answerSql ? `<button class="ghost sm" data-gradeq="${i}" title="Chạy &amp; chấm tự động bài trong khung Truy vấn với đáp án chuẩn">✔ Chấm bài</button>` : ''}
        </div>
        ${it._gradeHtml ? `<div class="ex-gout">${it._gradeHtml}</div>` : ''}
      </div>`;
  }

  function render() {
    if (!box) return;
    const items = state.items, total = items.length, done = items.filter(x => x.done).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const cur = items[state.active];

    // Cập nhật thanh thu gọn của cửa sổ nổi PiP (Mode B)
    const fTitle = $('#exFloatTitle');
    if (fTitle) fTitle.textContent = cur ? `${cur.title} (${state.active + 1}/${total}): ${cur.text.replace(/\s+/g, ' ').slice(0, 48)}` : 'Đề bài SQL';

    const gImgs = (state.globalImgs || []).map((src, ii) =>
      `<div class="ex-thumb"><img src="${src}" data-img="global:${ii}" alt="Ảnh đề bài"><button class="icon ex-imgdel" data-delimg="global:${ii}" title="Xóa ảnh">${ic('x')}</button></div>`
    ).join('');

    let bodyHtml = '';
    if (!total && !state.globalImgs.length) {
      bodyHtml = `
        <div class="empty-start" style="margin:12px 4px">
          <p>Chưa có câu hỏi nào.<br>Dán đề bài dạng chữ (<code>Câu 1...</code>, <code>-- Mức 1...</code>) hoặc bấm <b>Ctrl+V</b> để dán thẳng ảnh chụp màn hình đề!</p>
          <div class="es-acts">
            <button class="sm primary" data-exa="paste">${ic('plus')}Dán / Nhập đề bài</button>
            <button class="sm" data-exa="pickimg">${ic('img')}Chọn ảnh đề</button>
            <button class="sm" data-exa="demo">${ic('spark')}Nạp đề mẫu thử</button>
          </div>
        </div>`;
    } else {
      const list = state.view === 'one' && cur ? [[cur, state.active]] : items.map((x, i) => [x, i]);
      bodyHtml =
        (gImgs ? `<div class="ex-gimgs"><div class="ex-gtitle">Ảnh đề bài chung <small>(bấm để phóng to)</small></div><div class="ex-imgs">${gImgs}</div></div>` : '') +
        (state.view === 'one' && total ? `
          <div class="ex-nav">
            <button class="sm" data-exa="prev" ${state.active <= 0 ? 'disabled' : ''}>${ic('prev')}Trước</button>
            <span><b>${state.active + 1}</b> / ${total}</span>
            <button class="sm" data-exa="next" ${state.active >= total - 1 ? 'disabled' : ''}>Sau${ic('next')}</button>
          </div>` : '') +
        `<div class="ex-list">${list.map(([it, idx]) => renderCard(it, idx, total)).join('')}</div>`;
    }

    box.innerHTML = `
      <div class="ex-top">
        <div class="ex-modes" title="Chọn vị trí hiển thị Đề bài (Kiểu A, B, C)">
          <button class="${mode === 'split' ? 'on' : ''}" data-exm="split" title="Kiểu A: Thế chỗ khung Script (Đề bài | Truy vấn)">A · Khung trái</button>
          <button class="${mode === 'float' ? 'on' : ''}" data-exm="float" title="Kiểu B: Cửa sổ nổi kéo thả tự do">B · Nổi</button>
          <button class="${mode === 'side' ? 'on' : ''}" data-exm="side" title="Kiểu C: Nằm gọn trong Sidebar trái">C · Sidebar</button>
        </div>
        <div class="ex-bar">
          <button class="sm primary" data-exa="paste" title="Dán đề bài mới hoặc thêm câu">${ic('plus')}Dán đề</button>
          <button class="sm" data-exa="add" title="Thêm 1 câu hỏi thủ công">+ Câu</button>
          <button class="sm" data-exa="pickimg" title="Hoặc bấm Ctrl+V dán ảnh chụp màn hình">${ic('img')}Ảnh</button>
          <button class="sm" data-exa="view">${state.view === 'one' ? 'Xem tất cả' : 'Xem 1 câu'}</button>
          <button class="icon" data-exa="export" title="Xuất toàn bộ đề + bài làm ra file .sql">${ic('dl')}</button>
          <button class="icon" data-exa="clear" title="Xóa hết đề bài hiện tại">${ic('trash')}</button>
        </div>
        <div class="ex-meta">
          <div class="ex-prog"><div style="width:${pct}%"></div></div>
          <span>${done}/${total} xong</span>
          <label class="chk" style="color:var(--text);font-size:11.5px" title="Khi chuyển câu hỏi tự động lưu & nạp bài làm của từng câu"><input type="checkbox" id="exAutoLink" ${state.autoLink ? 'checked' : ''}> Tự lưu code theo câu</label>
        </div>
      </div>
      <div class="ex-scroll" tabindex="0">${bodyHtml}</div>
      <input type="file" id="exImgFile" accept="image/*" multiple hidden>`;
  }

  /* ---------- Modal dán / sửa đề ---------- */
  function openPasteModal(editIdx = -1) {
    const m = $('#exPasteModal'), ta = $('#exPasteTxt'), ok = $('#exPasteOk'), rep = $('#exPasteReplace');
    m._editIdx = editIdx;
    if (editIdx >= 0 && state.items[editIdx]) {
      $('#exPasteTitle').textContent = `Chỉnh sửa ${state.items[editIdx].title}`;
      ta.value = state.items[editIdx].text;
      rep.parentElement.hidden = true;
      ok.textContent = 'Lưu câu hỏi';
    } else {
      $('#exPasteTitle').textContent = 'Dán đề bài SQL (tự tách nhiều câu)';
      ta.value = '';
      rep.parentElement.hidden = false;
      rep.checked = state.items.length === 0;
      ok.textContent = 'Tách & Thêm vào đề';
    }
    m.hidden = false;
    setTimeout(() => { ta.focus(); }, 20);
  }

  function submitPasteModal() {
    const m = $('#exPasteModal'), txt = $('#exPasteTxt').value.trim();
    if (!txt) return toast('Hãy dán nội dung đề bài trước', 'bad');
    if (m._editIdx >= 0 && state.items[m._editIdx]) {
      state.items[m._editIdx].text = txt;
      m.hidden = true; saveSoon(); render(); return;
    }
    const parsed = parseQuestions(txt);
    if (!parsed.length) return toast('Không tách được câu hỏi nào', 'bad');
    if ($('#exPasteReplace').checked) state.items = parsed, state.active = 0;
    else {
      const start = state.items.length;
      parsed.forEach((p, idx) => { if (/^Câu \d+$/.test(p.title)) p.title = 'Câu ' + (start + idx + 1); });
      state.items.push(...parsed);
      state.active = start;
    }
    m.hidden = true; saveSoon(); render();
    toast(`Đã thêm ${parsed.length} câu hỏi`, 'ok');
  }

  function loadDemoQuestions() {
    const demo = [
      '-- Mức 1: Dễ (Lọc dữ liệu, sắp xếp, loại trùng cơ bản)',
      '-- Câu 1: Liệt kê các mặt hàng thuộc danh mục Phụ kiện có giá dưới 2000, sắp xếp theo giá tăng dần.',
      '-- Câu 2: Lấy danh sách tên khách hàng ở TP.HCM không bị trùng.',
      '',
      '-- Mức 2: Trung bình (JOIN & GROUP BY)',
      '-- Câu 3: Tính tổng doanh thu (so_luong * gia) theo từng danh mục sản phẩm.',
      '-- Câu 4: Tìm khách hàng có tổng chi tiêu cao nhất.'
    ].join('\n');
    state.items = parseQuestions(demo);
    state.active = 0;
    saveSoon(); render();
    toast('Đã nạp 4 câu hỏi mẫu để bạn thử ngay', 'ok');
  }

  function init() {
    box = document.createElement('div');
    box.className = 'ex-box';

    box.addEventListener('click', async e => {
      const tok = e.target.closest('.ex-tok');
      if (tok) {
        (lastEd || editors.query).insert(ident(tok.dataset.ins) + ' ');
        (lastEd || editors.query).ta.focus();
        return;
      }
      const mBtn = e.target.closest('[data-exm]');
      if (mBtn) { setMode(mBtn.dataset.exm); return; }

      const act = e.target.closest('[data-exa]');
      if (act) {
        const a = act.dataset.exa;
        if (a === 'paste') openPasteModal(-1);
        else if (a === 'add') {
          state.items.push({ id: uid(), title: 'Câu ' + (state.items.length + 1), group: '', text: 'Nhập nội dung câu hỏi...', done: false, sql: '', imgs: [] });
          state.active = state.items.length - 1;
          saveSoon(); render(); openPasteModal(state.active);
        } else if (a === 'pickimg') { $('#exImgFile', box).click(); }
        else if (a === 'demo') loadDemoQuestions();
        else if (a === 'view') { state.view = state.view === 'one' ? 'all' : 'one'; saveSoon(); render(); }
        else if (a === 'prev') selectQuestion(state.active - 1);
        else if (a === 'next') selectQuestion(state.active + 1);
        else if (a === 'export') exportSolutionsSql();
        else if (a === 'clear') {
          if ((state.items.length || state.globalImgs.length) && (await askConfirm('Xóa toàn bộ câu hỏi và ảnh đề bài hiện tại?', { title: 'Xóa đề bài', okText: 'Xóa hết', danger: true }))) {
            state = mkEmpty(); saveSoon(); render();
          }
        }
        return;
      }

      const delImg = e.target.closest('[data-delimg]');
      if (delImg) {
        e.stopPropagation();
        const [owner, idx] = delImg.dataset.delimg.split(':');
        if (owner === 'global') state.globalImgs.splice(+idx, 1);
        else if (state.items[+owner]) state.items[+owner].imgs.splice(+idx, 1);
        saveSoon(); render(); return;
      }
      const img = e.target.closest('img[data-img]');
      if (img) {
        const [owner, idx] = img.dataset.img.split(':');
        openLightbox(img.src, owner === 'global' ? 'global' : +owner, +idx);
        return;
      }
      const eq = e.target.closest('[data-editq]');
      if (eq) { e.stopPropagation(); openPasteModal(+eq.dataset.editq); return; }
      const dq = e.target.closest('[data-delq]');
      if (dq) {
        e.stopPropagation();
        const idx = +dq.dataset.delq;
        state.items.splice(idx, 1);
        if (state.active >= state.items.length) state.active = Math.max(0, state.items.length - 1);
        saveSoon(); render(); return;
      }
      const insc = e.target.closest('[data-insc]');
      if (insc) { e.stopPropagation(); insertQuestionComment(+insc.dataset.insc); return; }
      const sc = e.target.closest('[data-savecode]');
      if (sc) { e.stopPropagation(); saveCurQueryToItem(+sc.dataset.savecode); render(); toast('Đã lưu code vào câu hỏi', 'ok'); return; }
      const lc = e.target.closest('[data-loadcode]');
      if (lc) { e.stopPropagation(); const it = state.items[+lc.dataset.loadcode]; if (it && editors.query) { editors.query.load(it.sql); toast('Đã nạp code của ' + it.title, 'ok'); } return; }
      const gq = e.target.closest('[data-gradeq]');
      if (gq) {
        e.stopPropagation();
        const it = state.items[+gq.dataset.gradeq];
        if (it && it.answerSql && typeof DE_STUDIO !== 'undefined' && editors.query) {
          DE_STUDIO.autoGrade(editors.query.ta.value, it.answerSql).then(diff => {
            it._gradeHtml = DE_STUDIO.renderDiffHtml(diff);
            if (diff.pass) it.done = true;
            saveSoon(); render();
          }).catch(err => {
            it._gradeHtml = `<div class="de-diff bad"><b>⚠ Chưa chấm được:</b> ${esc(err.message)}</div>`;
            render();
          });
        }
        return;
      }
      const card = e.target.closest('.ex-card');
      if (card && !e.target.closest('input,button')) {
        const idx = +card.dataset.qi;
        if (idx !== state.active) selectQuestion(idx);
      }
    });

    box.addEventListener('change', e => {
      if (e.target.id === 'exAutoLink') {
        state.autoLink = e.target.checked;
        if (state.autoLink) saveCurQueryToItem(state.active);
        saveSoon();
      } else if (e.target.dataset.done !== undefined) {
        const i = +e.target.dataset.done;
        if (state.items[i]) { state.items[i].done = e.target.checked; saveSoon(); render(); }
      } else if (e.target.id === 'exImgFile') {
        addImageFiles(e.target.files, false);
        e.target.value = '';
      }
    });

    // Dán ảnh Ctrl+V trực tiếp vào khung đề bài hoặc modal dán đề
    const onPasteImg = async e => {
      if (e.clipboardData && e.clipboardData.items) {
        const files = [...e.clipboardData.items].filter(it => it.type.startsWith('image/')).map(it => it.getAsFile());
        if (files.length) { e.preventDefault(); await addImageFiles(files, false); }
      }
    };
    box.addEventListener('paste', onPasteImg);
    $('#exPasteModal').addEventListener('paste', onPasteImg);

    // Kéo thả & đổi kích thước Cửa sổ nổi (Kiểu B)
    const fl = $('#exFloat'), fHead = $('#exFloatHead'), fGrip = $('#exFloatGrip');
    fHead.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      e.preventDefault(); fHead.setPointerCapture(e.pointerId);
      const sx = e.clientX, sy = e.clientY, ox = floatRect.x, oy = floatRect.y;
      const mv = ev => {
        floatRect.x = clamp(ox + (ev.clientX - sx), 8, Math.max(8, innerWidth - floatRect.w - 8));
        floatRect.y = clamp(oy + (ev.clientY - sy), 44, Math.max(44, innerHeight - 60));
        fl.style.left = floatRect.x + 'px'; fl.style.top = floatRect.y + 'px';
      };
      const up = () => {
        fHead.removeEventListener('pointermove', mv); fHead.removeEventListener('pointerup', up);
        LS.set('sqlab_ex_rect', JSON.stringify(floatRect));
      };
      fHead.addEventListener('pointermove', mv); fHead.addEventListener('pointerup', up);
    });
    fGrip.addEventListener('pointerdown', e => {
      e.preventDefault(); fGrip.setPointerCapture(e.pointerId);
      const sx = e.clientX, sy = e.clientY, ow = floatRect.w, oh = floatRect.h;
      const mv = ev => {
        floatRect.w = clamp(ow + (ev.clientX - sx), 270, innerWidth - floatRect.x - 8);
        floatRect.h = clamp(oh + (ev.clientY - sy), 180, innerHeight - floatRect.y - 24);
        fl.style.width = floatRect.w + 'px'; fl.style.height = floatRect.h + 'px';
      };
      const up = () => {
        fGrip.removeEventListener('pointermove', mv); fGrip.removeEventListener('pointerup', up);
        LS.set('sqlab_ex_rect', JSON.stringify(floatRect));
      };
      fGrip.addEventListener('pointermove', mv); fGrip.addEventListener('pointerup', up);
    });
    $('#exFloatMin').onclick = () => { floatCollapsed = !floatCollapsed; applyFloatRect(); };
    $('#exFloatClose').onclick = () => { floatOpen = false; fl.hidden = true; setMode('side', { silent: true }); };
    $('#exFloatPrev').onclick = () => selectQuestion(state.active - 1);
    $('#exFloatNext').onclick = () => selectQuestion(state.active + 1);
    $('#exFloatAlpha').onclick = () => fl.classList.toggle('translucent');

    // Modal dán đề & phóng to ảnh
    $('#exPasteOk').onclick = submitPasteModal;
    $('#exImgPlus').onclick = () => { imgZoom = clamp(imgZoom + 0.25, 0.5, 3); $('#exImgEl').style.transform = `scale(${imgZoom})`; $('#exImgZoom').textContent = Math.round(imgZoom * 100) + '%'; };
    $('#exImgMinus').onclick = () => { imgZoom = clamp(imgZoom - 0.25, 0.5, 3); $('#exImgEl').style.transform = `scale(${imgZoom})`; $('#exImgZoom').textContent = Math.round(imgZoom * 100) + '%'; };
    $('#exImgReset').onclick = () => { imgZoom = 1; $('#exImgEl').style.transform = 'scale(1)'; $('#exImgZoom').textContent = '100%'; };
    $('#exImgDelBtn').onclick = () => { if ($('#exImgModal')._del) $('#exImgModal')._del(); $('#exImgModal').hidden = true; };

    setMode(mode === 'split' && curLayout !== 'ex' ? 'side' : mode, { silent: true, fromLayout: true });
    if (curLayout === 'ex') setMode('split', { fromLayout: true });
  }

  return {
    init, render, loadProject, parseQuestions, addFromText, setMode, toggleFloat, openPasteModal, exportSolutionsSql,
    getMode: () => mode
  };
})();
