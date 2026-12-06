'use strict';
/* Giao diện Học & Ôn tập Kiến thức SQL + Data Engineer theo từng ngôn ngữ & từng dạng */

const LEARN = (() => {
  const PROG_KEY = 'sqlab_learn_done_v1';
  const QUIZ_KEY = 'sqlab_quiz_stats_v1';
  let doneSet = (() => {
    try { return new Set(JSON.parse((typeof wsGet === 'function' ? wsGet : LS.get)(PROG_KEY, '[]')) || []); } catch (e) { return new Set(); }
  })();
  let quizStats = (() => {
    try { return JSON.parse((typeof wsGet === 'function' ? wsGet : LS.get)(QUIZ_KEY, '{}')) || {}; } catch (e) { return {}; }
  })();
  let curTrackId = 'pg';
  let curLessonId = null;
  let lastAutoTrack = null;
  let searchQ = '';
  let lvlFilter = 'ALL'; // 'ALL' | 'Cơ bản' | 'Trung cấp' | 'Data Engineer'
  let quizSubMode = 'cards'; // 'cards' | 'interview'
  let cardIdx = 0, cardFlipped = false;
  let ivState = { running: false, secLeft: 600, timer: 0, qIdx: 0, questions: [], answers: {}, grades: {} };

  const DE_FLASHCARDS = [
    { id: 'fc1', tag: 'PostgreSQL · NULL', q: 'Điều gì xảy ra nếu chạy `WHERE id NOT IN (SELECT user_id FROM ban_list)` mà `ban_list` có chứa đúng 1 dòng `NULL`?', a: 'Câu lệnh trả về RỖNG 0 DÒNG (vì `x NOT IN (..., NULL)` cho ra UNKNOWN)! Cách khắc phục an toàn 100%: dùng **`WHERE NOT EXISTS (SELECT 1 FROM ...)`**.' },
    { id: 'fc2', tag: 'PostgreSQL · Toán học', q: 'Trong PostgreSQL, `SELECT 5 / 2;` trả về bao nhiêu? Muốn tính phần trăm đúng phải viết sao?', a: 'Trả về **`2`** (chia nguyên!). Ngoài ra `ROUND(avg_float, 2)` báo lỗi nếu không ép `::numeric`. Luôn viết `5.0 / 2` hoặc `5::numeric / 2`.' },
    { id: 'fc3', tag: 'JOIN Trap', q: 'Khi `LEFT JOIN` bảng `de_orders o`, nếu đặt `WHERE o.status = \'COMPLETED\'` chuyện gì xảy ra?', a: 'Biến âm thầm thành **`INNER JOIN`** (rớt toàn bộ user chưa có đơn!). Phải đưa điều kiện bảng phải vào trong `ON (... AND o.status = \'COMPLETED\')`.' },
    { id: 'fc4', tag: 'Window Function', q: 'Khác biệt giữa `ROW_NUMBER()`, `RANK()` và `DENSE_RANK()` với dãy `[100, 100, 90]`?', a: '`ROW_NUMBER`: **1, 2, 3** (không đồng hạng). `RANK`: **1, 1, 3** (nhảy cóc). `DENSE_RANK`: **1, 1, 2** (liền mạch — dùng cho Top-N mức giá trị).' },
    { id: 'fc5', tag: 'Window Frame Trap', q: 'Vì sao `LAST_VALUE(amt) OVER (PARTITION BY u ORDER BY dt)` hay trả sai giá trị dòng hiện tại?', a: 'Vì frame mặc định là `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`! Bắt buộc thêm **`ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`**.' },
    { id: 'fc6', tag: 'PostgreSQL Dedup', q: 'Quy tắc bắt buộc khi dùng `SELECT DISTINCT ON (a, b) ... ORDER BY ...` ở PostgreSQL?', a: 'Các cột `(a, b)` trong `DISTINCT ON` **phải đứng ở VỊ TRÍ ĐẦU TIÊN** trong `ORDER BY a, b, tie_breaker DESC`.' },
    { id: 'fc7', tag: 'Index & Performance', q: 'Bảng Log/IoT tăng tuần tự theo thời gian có 500 triệu dòng — chọn B-Tree hay BRIN Index cho `created_at`?', a: 'Chọn **`BRIN` Index** (Block Range Index): nhỏ hơn B-Tree ~1000 lần vì chỉ lưu Min/Max mỗi block đĩa, ghi cực nhanh!' },
    { id: 'fc8', tag: 'Index · JSONB', q: 'Vì sao `WHERE payload->>\'type\' = \'buy\'` không ăn GIN Index, nhưng `WHERE payload @> \'{"type":"buy"}\'` thì ăn?', a: 'GIN mặc định của JSONB đánh index cho toán tử chứa **`@>`** và tồn tại key **`?`**; toán tử `->>` trả ra `TEXT` thông thường.' },
    { id: 'fc9', tag: 'SQL Optimization', q: 'Thế nào là SARGable predicate trong `WHERE`?', a: 'Là điều kiện không bọc cột index vào hàm! Sai: `WHERE DATE_TRUNC(\'month\', dt) = ...`. Đúng: `WHERE dt >= \'2026-03-01\' AND dt < \'2026-04-01\'`.' },
    { id: 'fc10', tag: 'Pipeline DE', q: 'Idempotency trong Data Pipeline nghĩa là gì và làm sao đạt được trong PostgreSQL?', a: 'Chạy lại job nhiều lần trên cùng input luôn ra đúng 1 trạng thái DB. Cách làm: `ON CONFLICT DO UPDATE`, `MERGE`, hoặc `BEGIN; DELETE ... WHERE dt=...; INSERT ...; COMMIT;`' },
    { id: 'fc11', tag: 'Data Modeling', q: 'SCD Type 2 join theo thời điểm đặt đơn (`order_date`) sai bét chỗ nào nếu dùng `BETWEEN valid_from AND valid_to` khi `valid_to` trùng ngày mở bản ghi mới?', a: 'Ngày chuyển giao sẽ khớp CẢ 2 PHIÊN BẢN gây nhân đôi doanh thu! Nên lưu khoảng nửa mở `[valid_from, valid_to)` và join bằng `>= valid_from AND < valid_to`.' },
    { id: 'fc12', tag: 'PostGIS', q: 'Gọi `ST_Distance(pt1, pt2)` trên SRID `4326` ra đơn vị gì, và khắc phục sao để lọc bán kính 1km ăn GiST Index?', a: 'Ra **ĐỘ (degrees)**! Khắc phục: dùng **`ST_DWithin(pt1::geography, pt2::geography, 1000)`** để vừa chuẩn mét vừa tận dụng được Spatial Index GiST.' }
  ];

  const saveProg = () => { const fn = typeof wsSet === 'function' ? wsSet : LS.set; fn(PROG_KEY, JSON.stringify([...doneSet])); };
  const saveQuizStats = () => { const fn = typeof wsSet === 'function' ? wsSet : LS.set; fn(QUIZ_KEY, JSON.stringify(quizStats)); };
  const flatLessons = track => (track?.groups || []).flatMap(g => g.lessons.map(l => ({ ...l, groupName: g.name, groupId: g.id })));
  const getTrack = id => LEARN_TRACKS.find(t => t.id === id) || LEARN_TRACKS[0];

  function fmtProse(text) {
    return esc(text || '')
      .replace(/`([^`]+)`/g, '<code class="lr-inl">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  function activeEngineTrackId() {
    if (typeof ENG === 'undefined' || !ENG) return 'pg';
    if (ENG.kind === 'pg' && ENG.gis) return 'pgis';
    if (ENG.kind === 'pg' || ENG.kind === 'duckdb' || ENG.kind === 'sqlite' || ENG.kind === 'mysql') return ENG.kind;
    return 'pg';
  }

  function findLessonById(id) {
    for (const tr of LEARN_TRACKS) {
      for (const g of tr.groups) {
        const l = g.lessons.find(x => x.id === id);
        if (l) return { track: tr, group: g, lesson: l };
      }
    }
    return null;
  }

  function renderTabs() {
    const el = $('#lrTracks'); if (!el) return;
    const trackBtns = LEARN_TRACKS.map(t => {
      const list = flatLessons(t);
      const doneN = list.filter(l => doneSet.has(l.id)).length;
      const curAct = activeEngineTrackId() === t.id ? '<span class="lr-dot-on" title="Engine đang mở"></span>' : '';
      return `<button class="lr-trk${t.id === curTrackId ? ' on' : ''}" data-trk="${esc(t.id)}">${curAct}<b>${esc(t.name)}</b><span class="lr-cnt">${doneN}/${list.length}</span></button>`;
    }).join('');
    const fcDone = DE_FLASHCARDS.filter(c => quizStats[c.id] === 'ok').length;
    el.innerHTML = trackBtns + `<button class="lr-trk lr-quizbtn${curTrackId === '__quiz__' ? ' on' : ''}" data-trk="__quiz__"><b>🎯 Quiz &amp; Phỏng vấn DE</b><span class="lr-cnt">${fcDone}/${DE_FLASHCARDS.length}</span></button>`;
  }

  function filteredGroups(track) {
    const q = searchQ.trim().toLowerCase();
    return (track.groups || []).map(g => {
      const lessons = g.lessons.filter(l => {
        if (lvlFilter !== 'ALL' && l.lvl !== lvlFilter) return false;
        if (!q) return true;
        const hay = [l.title, g.name, l.when, l.syntax, ...(l.explain || []), ...(l.tips || [])].join(' ').toLowerCase();
        return hay.includes(q);
      });
      return { ...g, lessons };
    }).filter(g => g.lessons.length);
  }

  function renderNav() {
    const tr = getTrack(curTrackId), nav = $('#lrNav'); if (!nav) return;
    const all = flatLessons(tr), doneAll = all.filter(l => doneSet.has(l.id)).length;
    const pct = all.length ? Math.round((doneAll / all.length) * 100) : 0;
    const groups = filteredGroups(tr);
    const hasCurrent = groups.some(g => g.lessons.some(l => l.id === curLessonId));
    if (!hasCurrent && groups.length) curLessonId = groups[0].lessons[0].id;

    let h = `<div class="lr-pbox"><div class="lr-pmeta"><span>Tiến độ ${esc(tr.name)}</span><b>${doneAll}/${all.length} (${pct}%)</b></div><div class="lr-pbar"><i style="width:${pct}%"></i></div></div>`;
    if (!groups.length) {
      nav.innerHTML = h + '<p class="empty">Không tìm thấy bài phù hợp từ khóa/mức độ.</p>';
      return;
    }
    groups.forEach(g => {
      h += `<div class="lr-grp"><div class="lr-ghead">${esc(g.name)}</div>`;
      g.lessons.forEach(l => {
        const done = doneSet.has(l.id), act = l.id === curLessonId;
        const lvCls = l.lvl === 'Data Engineer' ? 'de' : l.lvl === 'Trung cấp' ? 'mid' : 'bas';
        h += `<button class="lr-item${act ? ' on' : ''}${done ? ' done' : ''}" data-les="${esc(l.id)}"><span class="lr-chk">${done ? ic('check') : ''}</span><span class="lr-itxt">${esc(l.title)}</span><em class="lr-lv ${lvCls}">${esc(l.lvl === 'Data Engineer' ? 'DE' : l.lvl === 'Trung cấp' ? 'TB' : 'CB')}</em></button>`;
      });
      h += '</div>';
    });
    nav.innerHTML = h;
  }

  function renderLesson() {
    const tr = getTrack(curTrackId), body = $('#lrBody'); if (!body) return;
    const groups = filteredGroups(tr);
    const flatFiltered = groups.flatMap(g => g.lessons.map(l => ({ ...l, groupName: g.name, groupSummary: g.summary })));
    const cur = flatFiltered.find(l => l.id === curLessonId) || flatFiltered[0];
    if (!cur) { body.innerHTML = '<p class="empty">Chọn một bài học bên trái hoặc đổi bộ lọc để xem chi tiết.</p>'; return; }
    curLessonId = cur.id;
    const idx = flatFiltered.findIndex(l => l.id === cur.id);
    const prevL = idx > 0 ? flatFiltered[idx - 1] : null;
    const nextL = idx < flatFiltered.length - 1 ? flatFiltered[idx + 1] : null;
    const done = doneSet.has(cur.id);
    const needDeLab = cur.sample === 'de_lab' && typeof schema !== 'undefined' && !schema.some(m => m.name === 'de_orders');
    const needGisLab = cur.sample === 'hcm_gis' && typeof schema !== 'undefined' && !schema.some(m => m.name === 'dia_diem');

    let h = `<div class="lr-hero">
      <div class="lr-bread">${esc(tr.name)} · ${esc(cur.groupName)}</div>
      <div class="lr-hrow">
        <h2>${esc(cur.title)}</h2>
        <div class="lr-hacts">
          <span class="lr-badge ${cur.lvl === 'Data Engineer' ? 'de' : cur.lvl === 'Trung cấp' ? 'mid' : 'bas'}">${esc(cur.lvl)}</span>
          <button id="lrDoneBtn" class="sm${done ? ' ok' : ''}" data-ic="${done ? 'check' : 'star'}">${done ? 'Đã nắm bài này ✓' : 'Đánh dấu đã nắm'}</button>
        </div>
      </div>
      ${cur.groupSummary ? `<p class="lr-gsumm">${esc(cur.groupSummary)}</p>` : ''}
    </div>`;

    if (needDeLab) {
      h += `<div class="lr-sample-bar"><span>Bài này dùng bộ dữ liệu thực hành <b>Data Engineer Lab</b> (<code>de_users</code>, <code>de_orders</code>, <code>de_events</code>, <code>de_dim_customer_scd</code>).</span><button class="primary sm" id="lrLoadSample" data-sample="de_lab">⚡ Nạp DE Lab 1 chạm</button></div>`;
    } else if (needGisLab) {
      h += `<div class="lr-sample-bar"><span>Bài này dùng bộ dữ liệu bản đồ <b>Địa điểm TP.HCM (PostGIS)</b>.</span><button class="primary sm" id="lrLoadSample" data-sample="hcm_gis">⚡ Nạp PostGIS HCM 1 chạm</button></div>`;
    }

    if (cur.when) {
      h += `<div class="lr-sec lr-when"><div class="lr-st">🎯 Khi nào dùng &amp; Nhận diện dạng bài</div><p>${fmtProse(cur.when)}</p></div>`;
    }

    if (cur.explain && cur.explain.length) {
      h += `<div class="lr-sec"><div class="lr-st">📖 Giải thích chi tiết cơ chế</div>${cur.explain.map(p => `<p>${fmtProse(p)}</p>`).join('')}</div>`;
    }

    if (cur.syntax || (cur.parts && cur.parts.length)) {
      h += `<div class="lr-sec"><div class="lr-st">🧩 Cú pháp &amp; Giải phẫu từng phần</div>`;
      if (cur.syntax) h += `<pre class="lr-code"><code>${hl(cur.syntax)}</code></pre>`;
      if (cur.parts && cur.parts.length) {
        h += `<div class="lr-parts">${cur.parts.map(([k, v]) => `<div class="lr-part"><code>${esc(k)}</code><span>${fmtProse(v)}</span></div>`).join('')}</div>`;
      }
      h += '</div>';
    }

    if (cur.table) {
      h += `<div class="lr-sec"><div class="lr-st">⚖️ Bảng So sánh &amp; Phân biệt</div><div class="lr-tblwrap"><table class="lr-tbl"><thead><tr>${cur.table.headers.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${cur.table.rows.map(r => `<tr>${r.map((c, ci) => `<td>${ci === 0 ? `<b>${fmtProse(c)}</b>` : fmtProse(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
    }

    if (cur.examples && cur.examples.length) {
      h += `<div class="lr-sec"><div class="lr-st">💡 Ví dụ Code mẫu (Thử trực tiếp trên Engine)</div>`;
      cur.examples.forEach((ex, ei) => {
        h += `<div class="lr-excard">
          <div class="lr-exhead">
            <div><b>${esc(ex.title)}</b>${ex.desc ? `<div class="lr-exdesc">${fmtProse(ex.desc)}</div>` : ''}</div>
            <div class="lr-exbtns">
              <button class="primary sm" data-exrun="${ei}" title="Tự nạp dữ liệu mẫu (nếu cần) và chạy ngay truy vấn">${ic('play')}Chạy thử</button>
              <button class="sm" data-exins="${ei}" title="Chép code vào Editor để sửa thêm">${ic('insert')}Vào Editor</button>
              <button class="sm" data-excopy="${ei}" title="Copy SQL">${ic('copy')}</button>
            </div>
          </div>
          ${ex.setup ? `<div class="lr-setup-tag">Setup dữ liệu tạm đi kèm:</div><pre class="lr-code lr-code-sm"><code>${hl(ex.setup)}</code></pre>` : ''}
          <pre class="lr-code"><code>${hl(ex.sql)}</code></pre>
        </div>`;
      });
      h += '</div>';
    }

    if ((cur.pitfalls && cur.pitfalls.length) || (cur.tips && cur.tips.length)) {
      h += `<div class="lr-twocol">`;
      if (cur.pitfalls && cur.pitfalls.length) {
        h += `<div class="lr-callout warn"><div class="lr-st">⚠️ Bẫy hay gặp (Tránh sai sót)</div><ul>${cur.pitfalls.map(x => `<li>${fmtProse(x)}</li>`).join('')}</ul></div>`;
      }
      if (cur.tips && cur.tips.length) {
        h += `<div class="lr-callout tip"><div class="lr-st">🚀 Mẹo Data Engineer thực chiến</div><ul>${cur.tips.map(x => `<li>${fmtProse(x)}</li>`).join('')}</ul></div>`;
      }
      h += '</div>';
    }

    if (cur.practice) {
      const pr = cur.practice;
      h += `<div class="lr-sec lr-prac">
        <div class="lr-st">🏋️ Bài tập Thực hành: ${esc(pr.title)}</div>
        <p class="lr-pprompt">${fmtProse(pr.prompt)}</p>
        <div class="lr-pacts">
          <button class="primary sm" id="lrPracEditor" title="Nạp dữ liệu (nếu cần) & mở khung Query để bạn tự code">${ic('edit')}Tự code trên Editor</button>
          <button class="sm" id="lrPracGrade" title="Chạy code bạn đang viết trong khung Query và đối chiếu kết quả tự động với Đáp án chuẩn">✔ Chấm bài đang viết</button>
          <button class="sm" id="lrPracSendEx" title="Gửi đề + gợi ý vào khung Đề bài chia đôi màn hình">${ic('book')}Gửi sang Đề bài</button>
          <button class="sm" id="lrPracHintBtn">💡 Xem Gợi ý</button>
          <button class="sm" id="lrPracSolBtn">✅ Xem Đáp án mẫu</button>
        </div>
        <div id="lrPracHint" class="lr-reveal" hidden><b>Gợi ý tư duy:</b> ${fmtProse(pr.hint || '')}</div>
        <div id="lrPracSol" class="lr-reveal" hidden>
          <div class="lr-exhead"><b>Lời giải chuẩn tham khảo</b><div class="lr-exbtns"><button class="sm" id="lrSolRun">${ic('play')}Chạy đáp án</button><button class="sm" id="lrSolCopy">${ic('copy')}Copy</button></div></div>
          <pre class="lr-code"><code>${hl(pr.sql)}</code></pre>
        </div>
        <div id="lrPracDiff"></div>
      </div>`;
    }

    h += `<div class="lr-foot">
      <button class="sm" id="lrPrevBtn" ${prevL ? `data-go="${esc(prevL.id)}"` : 'disabled'}>◀ ${prevL ? esc(prevL.title) : 'Đầu chương'}</button>
      <button class="sm" id="lrNextBtn" ${nextL ? `data-go="${esc(nextL.id)}"` : 'disabled'}>${nextL ? esc(nextL.title) : 'Cuối chuyên mục'} ▶</button>
    </div>`;

    body.innerHTML = h;
    body.scrollTop = 0;

    // Bind button events inside rendered lesson
    const dBtn = $('#lrDoneBtn', body);
    if (dBtn) dBtn.onclick = () => {
      if (doneSet.has(cur.id)) doneSet.delete(cur.id); else doneSet.add(cur.id);
      saveProg(); renderTabs(); renderNav(); renderLesson();
    };
    const lSample = $('#lrLoadSample', body);
    if (lSample) lSample.onclick = async () => {
      if (typeof loadSampleDataset === 'function') {
        await loadSampleDataset(lSample.dataset.sample);
        renderLesson();
      }
    };
    body.querySelectorAll('button[data-exrun]').forEach(b => {
      b.onclick = () => runCodeSnippet(tr, cur, cur.examples[+b.dataset.exrun], true);
    });
    body.querySelectorAll('button[data-exins]').forEach(b => {
      b.onclick = () => runCodeSnippet(tr, cur, cur.examples[+b.dataset.exins], false);
    });
    body.querySelectorAll('button[data-excopy]').forEach(b => {
      b.onclick = async () => {
        const ex = cur.examples[+b.dataset.excopy];
        const full = [ex.setup, ex.sql].filter(Boolean).join('\n\n');
        toast(await copyText(full) ? 'Đã copy code mẫu!' : 'Không copy được', 'ok');
      };
    });
    const hBtn = $('#lrPracHintBtn', body), hBox = $('#lrPracHint', body);
    if (hBtn && hBox) hBtn.onclick = () => { hBox.hidden = !hBox.hidden; };
    const sBtn = $('#lrPracSolBtn', body), sBox = $('#lrPracSol', body);
    if (sBtn && sBox) sBtn.onclick = () => { sBox.hidden = !sBox.hidden; };
    const scBtn = $('#lrSolCopy', body);
    if (scBtn) scBtn.onclick = async () => toast(await copyText(cur.practice.sql) ? 'Đã copy đáp án!' : 'Không copy được', 'ok');
    const srBtn = $('#lrSolRun', body);
    if (srBtn) srBtn.onclick = () => runCodeSnippet(tr, cur, { sql: cur.practice.sql }, true);
    const peBtn = $('#lrPracEditor', body);
    if (peBtn) peBtn.onclick = () => openPracticeInEditor(tr, cur);
    const pgBtn = $('#lrPracGrade', body), pgOut = $('#lrPracDiff', body);
    if (pgBtn && pgOut) pgBtn.onclick = async () => {
      if (typeof DE_STUDIO === 'undefined') return;
      try {
        if (!(await ensureTrackEngineAndSample(tr, cur))) return;
        const diff = await DE_STUDIO.autoGrade(editors.query.ta.value, cur.practice.sql);
        pgOut.innerHTML = DE_STUDIO.renderDiffHtml(diff);
        if (diff.pass && !doneSet.has(cur.id)) { doneSet.add(cur.id); saveProg(); renderTabs(); renderNav(); }
      } catch (err) {
        pgOut.innerHTML = `<div class="de-diff bad"><b>⚠ Chưa chấm được:</b> ${esc(err.message)}</div>`;
      }
    };
    const psBtn = $('#lrPracSendEx', body);
    if (psBtn) psBtn.onclick = () => sendPracticeToExercise(cur);
    const prevBtn = $('#lrPrevBtn', body);
    if (prevBtn && prevL) prevBtn.onclick = () => { curLessonId = prevL.id; renderNav(); renderLesson(); };
    const nextBtn = $('#lrNextBtn', body);
    if (nextBtn && nextL) nextBtn.onclick = () => { curLessonId = nextL.id; renderNav(); renderLesson(); };
  }

  async function ensureTrackEngineAndSample(tr, lesson) {
    if (!wasmReady()) { toast('Engine chưa sẵn sàng, chờ một chút...', 'bad'); return false; }
    const want = tr.engine;
    const curK = typeof engKeyOf === 'function' ? engKeyOf(curProject()) : ENG.kind;
    if (tr.id !== 'compare' && want && curK !== want) {
      const wantName = typeof engLabelOf === 'function' ? engLabelOf(want) : want.toUpperCase();
      const curName = typeof engLabelOf === 'function' ? engLabelOf(curK) : curK.toUpperCase();
      const existing = META.list.find(p => (typeof engKeyOf === 'function' ? engKeyOf(p) : p.engine) === want);
      const ok = await askConfirm(
        `Bài học này thuộc nhóm ${wantName}, nhưng database hiện tại đang là ${curName}.\n${existing ? `Chuyển sang database "${existing.name}" (${wantName})` : `Tạo nhanh database thực hành "${wantName} Lab"`} để chạy chuẩn cú pháp?`,
        { title: `Cần môi trường ${wantName}`, okText: existing ? `Mở "${existing.name}"` : `Tạo ${wantName} Lab` }
      );
      if (ok) {
        if (existing) await openProject(existing.id);
        else await addProject('Thực hành ' + wantName, { engine: want === 'pgis' ? 'pg' : want, postgis: want === 'pgis' });
      }
    }
    const smp = lesson.sample;
    if (smp === 'de_lab' && !schema.some(m => m.name === 'de_orders')) {
      const pack = samplePack('de_lab', ENG.kind, ENG.gis);
      if (pack) {
        if (schema.length && !(await askConfirm('Bài mẫu cần tạo 4 bảng thực hành DE Lab (de_users, de_orders, de_events, de_dim_customer_scd) vào database đang mở. Tiếp tục?', { title: 'Nạp DE Lab', okText: 'Nạp ngay' }))) return false;
        await ENG.exec(pack.ddl, true); ENG.markDirty(); await refreshSchema();
        toast('Đã tự động nạp dữ liệu DE Lab', 'ok');
      }
    } else if (smp === 'hcm_gis' && !schema.some(m => m.name === 'dia_diem')) {
      const pack = samplePack('hcm_gis', ENG.kind, ENG.gis);
      if (pack) {
        await ENG.exec(pack.ddl, true); ENG.markDirty(); await refreshSchema();
        toast('Đã tự động nạp mẫu PostGIS TP.HCM', 'ok');
      }
    }
    return true;
  }

  async function runCodeSnippet(tr, lesson, ex, runNow) {
    if (!ex || !ex.sql) return;
    if (runNow && !(await ensureTrackEngineAndSample(tr, lesson))) return;
    close();
    if (ex.setup) {
      if (!lAct.startsWith('s:')) switchTab('L', 's:' + G.L.act);
      editors.script.set('-- Setup dữ liệu cho bài: ' + lesson.title + '\n' + ex.setup);
      if (runNow) {
        try { await ENG.exec(ex.setup, false); await refreshSchema(); } catch (e) { toast('Lỗi phần setup: ' + e.message, 'bad'); return; }
      }
    }
    editors.query.set('-- ' + lesson.title + (ex.title ? ' · ' + ex.title : '') + '\n' + ex.sql);
    editors.query.ta.focus();
    if (runNow) await run('Query');
  }

  async function openPracticeInEditor(tr, lesson) {
    if (!(await ensureTrackEngineAndSample(tr, lesson))) return;
    close();
    const pr = lesson.practice;
    editors.query.set(`-- [THỰC HÀNH] ${pr.title}\n-- Đề bài: ${pr.prompt.replace(/\n/g, ' ')}\n-- Gợi ý: ${(pr.hint || '').replace(/\n/g, ' ')}\n\n`);
    editors.query.ta.focus();
    const len = editors.query.ta.value.length;
    editors.query.ta.setSelectionRange(len, len);
  }

  async function sendPracticeToExercise(lesson) {
    if (typeof EX === 'undefined') return toast('Chưa tải mô-đun Đề bài', 'bad');
    const pr = lesson.practice;
    const raw = `-- ${lesson.title}\n-- Câu 1: ${pr.title}\n-- ${pr.prompt}\n-- Gợi ý: ${pr.hint || ''}`;
    close();
    EX.addFromText(raw, { mode: 'split', answerSql: pr.sql });
    toast('Đã gửi bài thực hành sang khung Đề bài (Kiểu A)!', 'ok');
  }

  function renderQuizMode() {
    const nav = $('#lrNav'), body = $('#lrBody'); if (!nav || !body) return;
    nav.innerHTML = `<div class="lr-grp">
      <div class="lr-ghead">Chế độ Ôn tập &amp; Phỏng vấn</div>
      <button class="lr-item${quizSubMode === 'cards' ? ' on' : ''}" data-qmode="cards"><span class="lr-chk">🃏</span><span class="lr-itxt">Flashcard Bẫy Data Engineer</span><em class="lr-lv de">${DE_FLASHCARDS.length}</em></button>
      <button class="lr-item${quizSubMode === 'interview' ? ' on' : ''}" data-qmode="interview"><span class="lr-chk">⏱</span><span class="lr-itxt">Thi thử Phỏng vấn SQL (10 phút)</span><em class="lr-lv mid">5</em></button>
    </div>`;
    nav.querySelectorAll('[data-qmode]').forEach(b => {
      b.onclick = () => { quizSubMode = b.dataset.qmode; renderQuizMode(); };
    });

    if (quizSubMode === 'cards') {
      const card = DE_FLASHCARDS[cardIdx % DE_FLASHCARDS.length];
      const st = quizStats[card.id];
      body.innerHTML = `<div class="lr-hero"><div class="lr-bread">Flashcard Ôn tập Nhanh · Thẻ ${(cardIdx % DE_FLASHCARDS.length) + 1}/${DE_FLASHCARDS.length}</div><div class="lr-hrow"><h2>${esc(card.tag)}</h2><span class="lr-badge ${st === 'ok' ? 'bas' : 'de'}">${st === 'ok' ? 'Đã nhớ ✓' : 'Cần ôn'}</span></div></div>
      <div class="qz-card${cardFlipped ? ' flip' : ''}" id="qzFlipCard">
        <div class="qz-side">${cardFlipped ? `<div class="qz-lbl">Đáp án &amp; Tư duy chuẩn DE</div><div class="qz-txt">${fmtProse(card.a)}</div>` : `<div class="qz-lbl">Câu hỏi Tình huống (Bấm để lật đáp án)</div><div class="qz-txt q">${fmtProse(card.q)}</div>`}</div>
      </div>
      <div class="lr-pacts">
        <button id="qzPrev" class="sm">◀ Thẻ trước</button>
        <button id="qzFlipBtn" class="primary sm">${cardFlipped ? 'Úp lại câu hỏi' : '👀 Lật xem đáp án'}</button>
        <button id="qzNeed" class="sm">↻ Khó, cần ôn lại</button>
        <button id="qzGotIt" class="sm">✓ Nhớ chắc rồi</button>
        <button id="qzNext" class="sm">Thẻ sau ▶</button>
      </div>`;
      const on = (sel, fn) => { const el = $(sel, body); if (el) el.onclick = fn; };
      const flipFn = () => { cardFlipped = !cardFlipped; renderQuizMode(); };
      on('#qzFlipCard', flipFn);
      on('#qzFlipBtn', flipFn);
      on('#qzPrev', () => { cardIdx = (cardIdx - 1 + DE_FLASHCARDS.length) % DE_FLASHCARDS.length; cardFlipped = false; renderQuizMode(); });
      on('#qzNext', () => { cardIdx = (cardIdx + 1) % DE_FLASHCARDS.length; cardFlipped = false; renderQuizMode(); });
      on('#qzNeed', () => { quizStats[card.id] = 'retry'; saveQuizStats(); cardIdx = (cardIdx + 1) % DE_FLASHCARDS.length; cardFlipped = false; renderTabs(); renderQuizMode(); });
      on('#qzGotIt', () => { quizStats[card.id] = 'ok'; saveQuizStats(); cardIdx = (cardIdx + 1) % DE_FLASHCARDS.length; cardFlipped = false; renderTabs(); renderQuizMode(); });
      return;
    }

    // Chế độ Thi thử Phỏng vấn 5 câu DE Lab (10 phút)
    if (!ivState.questions.length) {
      const pool = flatLessons(getTrack('pg')).filter(l => l.practice && l.sample === 'de_lab');
      ivState.questions = pool.slice(0, 5);
    }
    const qs = ivState.questions, curQ = qs[ivState.qIdx];
    const passN = Object.values(ivState.grades).filter(g => g && g.pass).length;
    const mm = String(Math.floor(ivState.secLeft / 60)).padStart(2, '0'), ss = String(ivState.secLeft % 60).padStart(2, '0');
    body.innerHTML = `<div class="lr-hero">
      <div class="lr-bread">Mock Interview Data Engineer (Bộ dữ liệu de_lab)</div>
      <div class="lr-hrow">
        <h2>⏱ ${mm}:${ss} · Đạt ${passN}/${qs.length} câu</h2>
        <div class="lr-hacts">
          <button id="qzIvStart" class="primary sm">${ivState.running ? '↻ Làm lại đề mới' : '▶ Bắt đầu tính giờ'}</button>
          <button id="qzIvDeLab" class="sm">⚡ Nạp DE Lab</button>
        </div>
      </div>
    </div>
    <div class="qz-qtabs">${qs.map((q, i) => `<button class="sm${i === ivState.qIdx ? ' on' : ''}" data-qi="${i}">Câu ${i + 1} ${ivState.grades[q.id]?.pass ? '✅' : ivState.grades[q.id] ? '⚠' : ''}</button>`).join('')}</div>
    ${curQ ? `<div class="lr-sec">
      <div class="lr-st">Câu ${ivState.qIdx + 1}: ${esc(curQ.practice.title)}</div>
      <p>${fmtProse(curQ.practice.prompt)}</p>
      <textarea id="qzIvSql" class="qz-ta" rows="7" placeholder="Viết SQL giải câu này (chạy trên de_users, de_orders, de_events, de_dim_customer_scd)...">${esc(ivState.answers[curQ.id] || '')}</textarea>
      <div class="lr-pacts" style="margin-top:8px">
        <button id="qzIvGrade" class="primary sm">✔ Chấm câu này</button>
        <button id="qzIvSol" class="sm">Xem đáp án mẫu</button>
      </div>
      <div id="qzIvOut">${ivState.grades[curQ.id] ? (typeof DE_STUDIO !== 'undefined' ? DE_STUDIO.renderDiffHtml(ivState.grades[curQ.id]) : '') : ''}</div>
    </div>` : ''}`;

    body.querySelectorAll('[data-qi]').forEach(b => b.onclick = () => {
      if (curQ && $('#qzIvSql', body)) ivState.answers[curQ.id] = $('#qzIvSql', body).value;
      ivState.qIdx = +b.dataset.qi; renderQuizMode();
    });
    if ($('#qzIvSql', body)) $('#qzIvSql', body).oninput = e => { if (curQ) ivState.answers[curQ.id] = e.target.value; };
    if ($('#qzIvDeLab', body)) $('#qzIvDeLab', body).onclick = () => loadSampleDataset && loadSampleDataset('de_lab');
    if ($('#qzIvStart', body)) $('#qzIvStart', body).onclick = () => {
      clearInterval(ivState.timer);
      const pool = flatLessons(getTrack('pg')).filter(l => l.practice && l.sample === 'de_lab').sort(() => Math.random() - 0.5);
      ivState = { running: true, secLeft: 600, qIdx: 0, questions: pool.slice(0, 5), answers: {}, grades: {} };
      ivState.timer = setInterval(() => {
        if ($('#learnModal').hidden || curTrackId !== '__quiz__' || quizSubMode !== 'interview') return;
        ivState.secLeft = Math.max(0, ivState.secLeft - 1);
        const h2 = $('#learnModal #lrBody h2');
        if (h2) {
          const p = Object.values(ivState.grades).filter(g => g && g.pass).length;
          h2.textContent = `⏱ ${String(Math.floor(ivState.secLeft / 60)).padStart(2, '0')}:${String(ivState.secLeft % 60).padStart(2, '0')} · Đạt ${p}/${ivState.questions.length} câu`;
        }
        if (ivState.secLeft === 0) { clearInterval(ivState.timer); ivState.running = false; toast('Hết giờ Mock Interview!', 'ok'); }
      }, 1000);
      renderQuizMode();
    };
    if ($('#qzIvSol', body) && curQ) $('#qzIvSol', body).onclick = () => {
      $('#qzIvSql', body).value = curQ.practice.sql; ivState.answers[curQ.id] = curQ.practice.sql;
    };
    if ($('#qzIvGrade', body) && curQ) $('#qzIvGrade', body).onclick = async () => {
      if (typeof DE_STUDIO === 'undefined') return;
      try {
        if (!(await ensureTrackEngineAndSample(getTrack('pg'), curQ))) return;
        const sql = $('#qzIvSql', body).value;
        ivState.answers[curQ.id] = sql;
        const diff = await DE_STUDIO.autoGrade(sql, curQ.practice.sql);
        ivState.grades[curQ.id] = diff;
        renderQuizMode();
      } catch (err) {
        $('#qzIvOut', body).innerHTML = `<div class="de-diff bad"><b>⚠ Lỗi chấm bài:</b> ${esc(err.message)}</div>`;
      }
    };
  }

  function render() {
    renderTabs();
    if (curTrackId === '__quiz__') { renderQuizMode(); return; }
    renderNav();
    renderLesson();
  }

  function open(opts = {}) {
    const auto = activeEngineTrackId();
    if (opts.track && (opts.track === '__quiz__' || LEARN_TRACKS.some(t => t.id === opts.track))) curTrackId = opts.track;
    else if (lastAutoTrack !== auto) { curTrackId = auto; curLessonId = null; }
    lastAutoTrack = auto;
    if (opts.lessonId) {
      const hit = findLessonById(opts.lessonId);
      if (hit) { curTrackId = hit.track.id; curLessonId = hit.lesson.id; }
    }
    if (opts.search !== undefined) {
      searchQ = opts.search;
      if ($('#lrSearch')) $('#lrSearch').value = searchQ;
    }
    $('#learnModal').hidden = false;
    render();
    setTimeout(() => $('#lrSearch') && $('#lrSearch').focus(), 20);
  }

  function close() { if ($('#learnModal')) $('#learnModal').hidden = true; }

  function init() {
    if (!$('#learnModal')) return;
    $('#lrTracks').onclick = e => {
      const b = e.target.closest('button[data-trk]'); if (!b) return;
      curTrackId = b.dataset.trk; curLessonId = null; render();
    };
    $('#lrNav').onclick = e => {
      const b = e.target.closest('button[data-les]'); if (!b) return;
      curLessonId = b.dataset.les; renderNav(); renderLesson();
    };
    $('#lrSearch').oninput = e => { searchQ = e.target.value; renderNav(); renderLesson(); };
    $('#lrLvl').onchange = e => { lvlFilter = e.target.value; renderNav(); renderLesson(); };
    $('#lrDeLabTop').onclick = async () => {
      if (typeof loadSampleDataset === 'function') {
        await loadSampleDataset('de_lab');
        renderLesson();
      }
    };
    if ($('#lrClose')) $('#lrClose').onclick = close;
  }

  return { init, open, close, render, activeEngineTrackId, findLessonById };
})();
