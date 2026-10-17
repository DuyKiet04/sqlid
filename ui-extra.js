'use strict';
/* Giao diện phụ: màu chủ đề, chia sẻ, sao lưu/khôi phục, xem ô/bản ghi, phím tắt, kéo chia khung */
const THEMES = [['ocean', 'Xanh biển', '#12355b'], ['violet', 'Tím', '#3b2a73'], ['emerald', 'Lục', '#0b4f43'], ['sunset', 'Hoàng hôn', '#9a3412'], ['rose', 'Hồng', '#8b1e4d'], ['midnight', 'Đêm (tối)', '#0a0f1f']];
function setTheme(t) {
  document.documentElement.dataset.theme = t; LS.set('sqlab_theme', t);
  $('#themePop').innerHTML = '<h4>Màu chủ đề</h4><div class="sw">' + THEMES.map(([k, n, c]) => `<button data-t="${k}" class="${k === t ? 'on' : ''}"><i style="background:${c}"></i>${n}</button>`).join('') + '</div>';
}
/* ---------- xem ô / bản ghi ---------- */
let viewText = '';
function openCellView(v, col) {
  let txt = v === null ? 'NULL' : v instanceof Uint8Array ? `[BLOB ${v.length} byte]` : String(v);
  try { if (typeof v === 'string' && /^\s*[\[{]/.test(v)) txt = JSON.stringify(JSON.parse(v), null, 2); } catch (e) {}
  viewText = txt; $('#vTitle').textContent = col; $('#vBody').innerHTML = `<pre>${esc(txt)}</pre>`; $('#viewModal').hidden = false;
}
function openRecord(cols, row) {
  viewText = cols.map((c, i) => `${c}: ${row[i] === null ? 'NULL' : row[i]}`).join('\n');
  $('#vTitle').textContent = 'Bản ghi'; $('#vBody').innerHTML = '<table>' + cols.map((c, i) => `<tr><th>${esc(c)}</th><td>${row[i] === null ? '<i style="color:var(--mute)">NULL</i>' : esc(row[i] instanceof Uint8Array ? `[BLOB ${row[i].length} byte]` : row[i])}</td></tr>`).join('') + '</table>';
  $('#viewModal').hidden = false;
}
/* ---------- lưu tab ra file .sql ---------- */
function saveTabFile(g) {
  const t = curTab(g); if (!t) return;
  download(safeName(t.name) + '.sql', t.text, 'text/plain'); toast('Đã lưu "' + t.name + '" thành file .sql', 'ok');
}
/* ---------- chia sẻ code ---------- */
async function buildShare() {
  return toCode({ v: 1, e: ENG.kind, g: !!ENG.gis, name: curProject().name, L: G.L.tabs.map(t => ({ n: t.name, t: t.text })), R: G.R.tabs.map(t => ({ n: t.name, t: t.text })) }, 'SQLABQ');
}
async function openShared(obj) {
  if (!obj || !obj.v || !Array.isArray(obj.L) || !Array.isArray(obj.R)) throw new Error('không phải mã chia sẻ code');
  await addProject((obj.name || 'Chia sẻ') + ' (chia sẻ)', { engine: obj.e === 'pg' ? 'pg' : 'sqlite', postgis: !!obj.g });
  const mk = (arr, fb) => arr.length ? arr.map(x => ({ id: uid(), name: x.n || fb, text: x.t || '' })) : [{ id: uid(), name: fb + ' 1', text: '' }];
  G.L = { tabs: mk(obj.L, 'Script'), act: '' }; G.R = { tabs: mk(obj.R, 'Truy vấn'), act: '' }; G.L.act = G.L.tabs[0].id; G.R.act = G.R.tabs[0].id;
  lAct = 's:' + G.L.act; editors.script.load(curTab('L').text); editors.query.load(curTab('R').text); renderTabs(); flushTabs();
}
/* ---------- sao lưu / khôi phục ---------- */
const safeName = s => s.replace(/[^\w\-]+/g, '_').replace(/^_+|_+$/g, '') || 'database';
async function importObj(obj, label) {
  const name = (obj.name || label || 'Khôi phục') + ' (khôi phục)';
  if (obj.engine === 'pg') {
    if (!obj.script) throw new Error('thiếu nội dung script');
    await addProject(name, { engine: 'pg', postgis: !!obj.postgis });
    busy(true, 'Đang khôi phục dữ liệu PostgreSQL...');
    try { await ENG.runScript(obj.script); } finally { busy(false); }
    await refreshSchema(); return;
  }
  const d = new SQL.Database();
  try { restoreInto(d, obj); const bytes = d.export(); await addProject(name, { bytes }); } finally { d.close(); }
}
async function makeCode() {
  const code = await toCode(await ENG.dump(curProject().name));
  $('#bkCode').value = code;
  $('#bkInfo').textContent = `${(code.length / 1024).toFixed(1)} KB` + (code.length > 200000 ? ' · khá dài, nên dùng file JSON' : '');
  return code;
}
function initBackup() {
  const close = () => { $('#modal').hidden = true; };
  $('#btnBackup').onclick = () => {
    const pg = ENG && ENG.kind === 'pg';
    $('#bkSqlite').textContent = pg ? 'Tải .sql (dump)' : 'Tải .sqlite'; $('#bkSqliteIn').hidden = pg;
    $('#modal').hidden = false; $('#bkCode').value = ''; $('#bkInfo').textContent = '';
  };
  $('#bkJson').onclick = async () => { try { download(safeName(curProject().name) + '.sqlab.json', JSON.stringify(await ENG.dump(curProject().name)), 'application/json'); toast('Đã tải file JSON', 'ok'); } catch (e) { toast('Không sao lưu được: ' + e.message, 'bad'); } };
  $('#bkJsonIn').onclick = () => $('#fileJson').click();
  $('#fileJson').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { await importObj(JSON.parse(await f.text()), f.name.replace(/\.sqlab\.json$|\.json$/i, '')); close(); toast('Đã khôi phục thành database mới', 'ok'); }
    catch (err) { toast('Không khôi phục được: ' + err.message, 'bad'); }
  };
  $('#bkGen').onclick = async () => { try { await makeCode(); } catch (e) { toast('Không tạo được mã: ' + e.message, 'bad'); } };
  $('#bkCopy').onclick = async () => { try { const c = $('#bkCode').value || await makeCode(); toast(await copyText(c) ? 'Đã copy mã sao lưu' : 'Không copy được, hãy bôi đen và Ctrl+C', 'ok'); } catch (e) { toast(e.message, 'bad'); } };
  $('#bkLink').onclick = async () => {
    try { const c = $('#bkCode').value || await makeCode(); toast(await copyText(location.href.split('#')[0] + '#sqlab=' + c) ? 'Đã copy liên kết (chỉ dùng được khi app được đặt trên web)' : 'Không copy được', 'ok'); } catch (e) { toast(e.message, 'bad'); }
  };
  $('#bkRestore').onclick = async () => {
    try { const obj = await fromCode($('#bkPaste').value); if (obj.v && obj.L) throw new Error('đây là mã chia sẻ code, hãy dùng nút Chia sẻ để mở'); await importObj(obj, 'Từ mã'); $('#bkPaste').value = ''; close(); toast('Đã khôi phục thành database mới', 'ok'); }
    catch (e) { toast('Mã không đúng hoặc bị cắt thiếu: ' + e.message, 'bad'); }
  };
  $('#bkSqlite').onclick = async () => {
    const nm = safeName(curProject().name);
    try { if (ENG.kind === 'pg') download(nm + '.sql', (await ENG.dump(nm)).script, 'text/plain'); else download(nm + '.sqlite', ENG.exportFile(), 'application/octet-stream'); } catch (e) { toast(e.message, 'bad'); }
  };
  $('#bkSqliteIn').onclick = () => $('#fileSqlite').click();
  $('#fileSqlite').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const bytes = new Uint8Array(await f.arrayBuffer()), t = new SQL.Database(bytes);
      try { t.exec('SELECT name FROM sqlite_master'); } catch (err) { throw new Error('không phải database SQLite hợp lệ'); } finally { t.close(); }
      await addProject(f.name.replace(/\.[^.]+$/, ''), { bytes }); close(); toast('Đã mở file thành database mới', 'ok');
    } catch (err) { toast('Không mở được: ' + err.message, 'bad'); }
  };
  $('#bkSqlIn').onclick = () => $('#fileSql').click();
  $('#fileSql').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    addTab('L'); editors.script.set(await f.text()); curTab('L').name = f.name.replace(/\.[^.]+$/, '').slice(0, 24); renderTabs(); saveTabs(); close(); toast('Đã mở file trong tab Script mới', 'ok');
  };
}
function initShare() {
  const gen = async () => { const c = await buildShare(); $('#shCode').value = c; $('#shInfo').textContent = (c.length / 1024).toFixed(1) + ' KB'; return c; };
  $('#btnShare').onclick = async () => { $('#shareModal').hidden = false; try { await gen(); } catch (e) { toast(e.message, 'bad'); } };
  $('#shCopyCode').onclick = async () => toast(await copyText($('#shCode').value || await gen()) ? 'Đã copy mã chia sẻ' : 'Không copy được', 'ok');
  $('#shCopyLink').onclick = async () => toast(await copyText(location.href.split('#')[0] + '#share=' + ($('#shCode').value || await gen())) ? 'Đã copy liên kết (chỉ mở được khi app được đặt trên web)' : 'Không copy được', 'ok');
  $('#shOpen').onclick = async () => {
    try { await openShared(await fromCode($('#shPaste').value)); $('#shareModal').hidden = true; toast('Đã mở code được chia sẻ trong database mới', 'ok'); }
    catch (e) { toast('Không mở được: ' + e.message, 'bad'); }
  };
}
function drag(el, move, end) {
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('on'); document.body.classList.add('drag');
    const mv = ev => move(ev), up = () => { el.classList.remove('on'); document.body.classList.remove('drag'); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); if (end) end(); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
  });
}
