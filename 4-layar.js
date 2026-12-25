// Catatanku 4/4: Log, Arsip, Antrean, navigasi, login/logout, segarkan otomatis, mulai (selalu dimuat terakhir).
// ---------- Log ----------
let logMode = 'semua';
chipsPilih($('#logTab'), v => { logMode = v; tampilLog(); });
function kelasMs(x) { return !x.ok ? 'vs' : x.ms > 5000 ? 'vs' : x.ms > 2000 ? 'sl' : 'ok'; }
function tampilLog() {
  const hariIni = S.log.filter(x => new Date(x.t).toDateString() === new Date().toDateString());
  const lambat = hariIni.filter(x => x.ok && x.ms > 2000).length, gagal = hariIni.filter(x => !x.ok).length;
  isi($('#logSum'), [['Hari Ini', hariIni.length, 'Aktivitas', ''], ['Lambat', lambat, 'Di Atas 2 Dtk', lambat ? 'y' : ''], ['Gagal', gagal, 'Aktivitas', gagal ? 'r' : '']].map(([a, n, m, c]) => h('div', {cls: 'st ' + c}, a, h('div', {cls: 'n'}, n), h('div', {cls: 'm'}, m))));
  const rata = {}; S.log.filter(x => x.ok).forEach(x => { (rata[x.a] = rata[x.a] || []).push(x.ms); });
  const top = Object.entries(rata).map(([a, v]) => [a, v.reduce((p, q) => p + q, 0) / v.length]).filter(x => x[1] > 2000).sort((a, b) => b[1] - a[1]).slice(0, 2);
  $('#logLambat').textContent = top.length ? 'Paling Sering Lambat: ' + top.map(([a, ms]) => a + ' (Rata-Rata ' + (ms / 1000).toFixed(1).replace('.', ',') + ' Dtk)').join(' Dan ') : 'Belum Ada Proses Yang Lambat. Mantap, Kapten!';
  const list = S.log.filter(x => logMode === 'semua' || (logMode === 'gagal' ? !x.ok : x.ok && x.ms > 2000)).slice(0, 200);
  isi($('#logList'), list.length ? list.map(x => h('div', {cls: 'lg'}, h('span', {cls: 'tm'}, wkt(x.t)), h('div', {cls: 't'}, x.a, h('small', {}, x.h)), h('span', {cls: 'sp ' + kelasMs(x)}, x.ok ? (x.ms / 1000).toFixed(1).replace('.', ',') + ' Dtk' + (x.ms > 5000 ? ' · Sangat Lambat' : x.ms > 2000 ? ' · Lambat' : '') : 'Gagal'))) : [h('div', {cls: 'kosong'}, 'Belum Ada Catatan')]);
}
$('#logSalin').onclick = async () => {
  const teks = 'LOG CATATANKU v' + CONFIG.VERSI + ' (' + navigator.userAgent + ')\n' + S.log.slice(0, 300).map(x => new Date(x.t).toISOString() + ' | ' + x.a + ' | ' + x.h + ' | ' + x.ms + 'ms').join('\n');
  try { await navigator.clipboard.writeText(teks); kartuSelesai(true, 'Log Tersalin, Tinggal Tempel Ke Chat Claude'); } catch (e) { kartuSelesai(false, 'Gagal Menyalin Log'); }
};

// ---------- Riwayat arsip ----------
async function tampilArsip() {
  isi($('#arsipList'), h('div', {cls: 'kosong'}, 'Sedang Mengambil Riwayat Arsip…'));
  const r = await api('riwayatArsip', {}, 'Ambil Riwayat Arsip');
  if (!r.ok) return isi($('#arsipList'), h('div', {cls: 'kosong'}, r.pesan));
  isi($('#arsipList'), r.data.length ? r.data.map(a => h('div', {cls: 'row'}, h('i', {cls: 'ck' + (String(a.status).startsWith('Berhasil') ? '' : ' no')}, String(a.status).startsWith('Berhasil') ? '✓' : '!'),
    h('div', {cls: 't'}, wkt(a.waktu) + ' · ' + a.oleh, h('small', {}, a.status === 'Berhasil' ? 'Data Sampai ' + a.sampai + ' · ' + a.jumlah + ' Baris' + (a.ditahan ? ' · ' + a.ditahan + ' Ditahan (Kasbon Belum Lunas)' : '') + (a.susulan ? ' · ' + a.susulan + ' Susulan' : '') : a.status)))) : [h('div', {cls: 'kosong'}, 'Belum Pernah Ada Arsip')]);
}
$('#arsipNow').onclick = async e => {
  if (!await tanya('Arsip Sekarang?', 'Data lebih lama dari 3 bulan dipindah ke file Arsip. Kasbon belum lunas tetap ditahan.', {ok: 'Arsipkan'})) return;
  sibuk(e.target, 'Mengarsipkan…', async () => {
    kartu('Sedang Mengarsipkan Data Lama…');
    const r = await api('arsipSekarang', {}, 'Arsip Manual');
    if (r.ok) { terimaRing(r.data.ring); kartuSelesai(true, 'Arsip Selesai: ' + r.data.info.tot + ' Baris Dipindah'); tampilArsip(); } else kartuSelesai(false, r.pesan);
  });
};

// ---------- Antrean ----------
function tampilAntrean() {
  if (S.layar !== 'antrean') return;
  isi($('#qList'), S.q.length ? S.q.map(it => h('div', {cls: 'row'}, h('i', {cls: 'ck' + (it.st === 'gagal' ? ' no' : ' jalan')}, it.st === 'gagal' ? '!' : ''),
    h('div', {cls: 't'}, it.label, h('small', {}, (it.st === 'gagal' ? 'Gagal: ' + it.err : it.st === 'kirim' ? 'Sedang Dikirim…' : 'Menunggu Giliran') + ' · ' + wkt(it.t))),
    it.st === 'gagal' && !it.net ? h('button', {cls: 'k000', onclick: async () => { if (await tanya('Buang Catatan Ini?', it.label + ' tidak akan dikirim. Gagal karena: ' + it.err, {ok: 'Buang'})) { S.q = S.q.filter(x => x.id !== it.id); catat('Buang Antrean ' + it.label, 'Dibuang Vira', 0, true); simpanQ(); tampil(); tampilAntrean(); } }}, 'Buang') : null))
    : [h('div', {cls: 'kosong'}, 'Semua Catatan Sudah Masuk Sheet ✓')]);
}
$('#qUlang').onclick = () => { S.q.forEach(x => { if (x.st === 'gagal') x.ulang = true; }); kirimQ(); };

// ---------- navigasi (tanpa menunggu server) ----------
const JUDUL = {home: 'Catatanku', kresek: 'Stok Kresek', peng: 'Pengeluaran', prib: 'Catatan Pribadi', set: 'Pengaturan', log: 'Log Aktivitas', arsip: 'Riwayat Arsip', antrean: 'Antrean Simpan'};
function buka(id, dariRiwayat) {
  $('#sheet').hidden = true;
  if (!dariRiwayat && id !== S.layar) history.pushState({s: id}, '');
  S.layar = id;
  $$('.sc').forEach(s => { s.hidden = s.id !== 's-' + id; });
  $$('.nav [data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === id));
  $('#judul').textContent = JUDUL[id];
  scrollTo(0, 0);
  $$('.hero video').forEach(v => id === 'home' ? v.play().catch(() => {}) : v.pause());
  if (id === 'prib' && !dariRiwayat) delete $('#s-prib .riw').dataset.ym; // buka lagi = kembali ke bulan berjalan
  const wr = $('#s-' + id + ' .riw'); if (wr && wr._cari && !dariRiwayat) wr._cari.inp.value = ''; // buka lagi = pencarian kosong
  if (id === 'kresek' || id === 'prib') muatRiwayat($('#s-' + id + ' .riw'));
  if (id === 'peng' && dipilih($('#pgTab')) !== 'belum') muatRiwayat($('#s-peng .riw'));
  if (id === 'set') isiMinimal();
  if (id === 'log') tampilLog();
  if (id === 'arsip') tampilArsip();
  if (id === 'antrean') tampilAntrean();
}
addEventListener('popstate', e => buka((e.state && e.state.s) || 'home', true));
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) buka(b.dataset.go); });
$('#btnPlus').onclick = () => { $('#sheet').hidden = false; };
$('#sheet').onclick = e => { if (e.target.id === 'sheet') $('#sheet').hidden = true; };
$('#btnSet').onclick = () => buka('set');
$('#lencana').onclick = () => buka('antrean');
document.addEventListener('visibilitychange', () => $$('video').forEach(v => { if (document.hidden) v.pause(); else if (!v.closest('[hidden]')) v.play().catch(() => {}); }));

// ---------- login / logout ----------
// video login: tegak (9:16) di HP, lebar (16:9) di laptop
const layarLebar = matchMedia('(min-width:900px) and (orientation:landscape)');
function pilihVideoLogin() {
  const v = $('#lgVid'), f = layarLebar.matches ? 'login-wide' : 'login';
  if (v.dataset.f === f) return;
  v.dataset.f = f; v.poster = './img/' + f + '.jpg'; v.src = './img/' + f + '.mp4';
  if (!$('#login').hidden) v.play().catch(() => {});
}
layarLebar.addEventListener('change', pilihVideoLogin);
function tampilLogin(pesan) {
  $('#app').hidden = true; $('#login').hidden = false; $('#lgPesan').textContent = pesan || '';
  pilihVideoLogin(); $('#lgVid').play().catch(() => {});
  const pasang = () => {
    if (!window.google || !google.accounts) return setTimeout(pasang, 200);
    google.accounts.id.initialize({client_id: CONFIG.CLIENT_ID, callback: masukGoogle, auto_select: false});
    google.accounts.id.renderButton($('#gBtn'), {theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'id', width: 280});
  };
  pasang();
}
async function masukGoogle(resp) {
  $('#lgPesan').textContent = '';
  kartu('Sedang Memeriksa Akun…');
  const r = await api('login', {credential: resp.credential}, 'Masuk');
  if (!r.ok) return kartuSelesai(false, r.pesan);
  S.tok = r.data.token; LS.set('tok', S.tok); LS.set('nama', r.data.nama);
  kartuSelesai(true, 'Selamat Datang, ' + r.data.nama + '!');
  mulai();
}
function keluarLokal(pesan) {
  S.tok = ''; S.ring = null; S.riw = {}; ['tok', 'ring'].forEach(LS.del);
  tampilLogin(pesan);
}
$('#avatar').onclick = async () => {
  if (S.q.length) {
    if (!await tanya('Masih Ada ' + S.q.length + ' Catatan Belum Terkirim', 'Tunggu sampai semuanya masuk Sheet dulu, baru keluar.', {ok: 'Kirim Sekarang'})) return;
    S.q.forEach(x => { x.ulang = true; }); await kirimQ();
    if (S.q.length) return kartuSelesai(false, 'Masih Ada Yang Belum Terkirim. Cek Antrean Dulu.');
  }
  if (!await tanya('Keluar Dari Catatanku?', 'Kamu perlu masuk lagi dengan Google.', {ok: 'Keluar'})) return;
  kartu('Sedang Keluar…');
  const r = await api('logout', {}, 'Keluar');
  if (!r.ok && !r.net && r.kode !== 'SESI') return kartuSelesai(false, r.pesan);
  if (window.google && google.accounts) google.accounts.id.disableAutoSelect();
  kartuSelesai(true, 'Sudah Keluar. Sampai Jumpa, Kapten!');
  keluarLokal();
};

// ---------- segarkan otomatis (tanpa tombol refresh) ----------
// Saat jendela dibuka lagi, dan tiap 1 menit selama jendela dilihat: ambil ringkasan + riwayat layar ini.
let terakhirSegar = Date.now(), lagiSegar = false;
async function segarkan() {
  if (!S.tok || lagiSegar || document.hidden || $('#app').hidden || S.q.some(x => x.st !== 'gagal')) return;
  if (Date.now() - terakhirSegar < 20000) return;
  lagiSegar = true; terakhirSegar = Date.now();
  try {
    await muatRing();
    const w = ['kresek', 'peng', 'prib'].includes(S.layar) ? $('#s-' + S.layar + ' .riw') : null;
    if (w && !w.hidden && !$('#dlgEdit').open && !(w._cari && document.activeElement === w._cari.inp)) { // ambil diam-diam, baru ganti tampilan (tanpa kedip loading)
      const ym = w.dataset.ym || ymNow(), r = await api('riwayat', {bulan: ym, jenis: w.dataset.jenis}, 'Segarkan Riwayat');
      if (r.ok) { S.riw[ym + '|' + w.dataset.jenis] = {t: Date.now(), rows: r.data}; muatRiwayat(w); }
    }
  } finally { lagiSegar = false; }
}
document.addEventListener('visibilitychange', segarkan);
addEventListener('focus', segarkan);
setInterval(segarkan, 60000);

// ---------- mulai ----------
function sapaan() { const j = +new Date().toLocaleString('en-US', {hour: 'numeric', hour12: false, timeZone: 'Asia/Jakarta'}); return (j < 11 ? 'Selamat Pagi' : j < 15 ? 'Selamat Siang' : j < 18 ? 'Selamat Sore' : 'Selamat Malam') + ', ' + LS.get('nama', 'Kapten') + '!'; }
async function mulai() {
  $('#login').hidden = true; $('#login video').pause(); $('#app').hidden = false;
  $('#sapa').textContent = sapaan(); $$('.tgl').forEach(el => aturTgl(el)); tampilMaster(); tampil(); buka('home', true);
  history.replaceState({s: 'home'}, '');
  if (!S.ring) kartu('Sedang Mengambil Data Awal…');
  const r = await api('awal', {}, 'Muat Data Awal');
  if (r.ok) { S.master = r.data.master; LS.set('master', S.master); tampilMaster(); if ($('#kartu').classList.contains('proses')) $('#kartu').hidden = true; terimaRing(r.data.ring); }
  else if (!S.tok) return;
  else kartuSelesai(false, r.net ? 'Sinyal Putus. Data Yang Tampil Dari Simpanan Terakhir.' : r.pesan);
  kirimQ();
}
// v1.27: cek versi baru tiap aplikasi dibuka lagi; kalau ada, muat ulang otomatis sekali (antrean aman, tersimpan di HP)
if ('serviceWorker' in navigator) {
  const adaLama = !!navigator.serviceWorker.controller; let muat = false;
  const muatUlang = () => { if (muat) return; const ketik = [...document.querySelectorAll('input,textarea')].some(x => x.value && x.type !== 'date' && x.offsetParent && x === document.activeElement); if (!ketik || document.hidden) { muat = true; location.reload(); } else document.addEventListener('visibilitychange', muatUlang, {once: true}); };
  navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'}).then(reg => document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); })).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (adaLama) muatUlang(); });
}
S.tok ? mulai() : tampilLogin();
