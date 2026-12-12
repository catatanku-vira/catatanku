// Catatanku 3/4: form Kresek, Pengeluaran, Pribadi, Riwayat, Cari, Pengaturan.
// ---------- Kresek ----------
const qty = $('#qty');
qty.addEventListener('focus', () => { qty.value = ''; });
qty.addEventListener('input', () => { qty.value = qty.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 5); });
qty.addEventListener('blur', () => { if (!qty.value) qty.value = '1'; });
$('#qMin').onclick = () => { qty.value = Math.max(1, (+qty.value || 1) - 1); };
$('#qPlus').onclick = () => { qty.value = Math.min(99999, (+qty.value || 0) + 1); };
sekali($('#krSimpan'), () => {
  const arah = dipilih($('#krArah')), ukuran = dipilih($('#krUkuran')), toko = dipilih($('#krToko')), pak = +qty.value || 0;
  if (!ukuran) return kartuSelesai(false, 'Pilih Ukuran Dulu');
  if (arah === 'jual' && !toko) return kartuSelesai(false, 'Pilih Toko Dari Saran Dulu');
  if (pak < 1) return kartuSelesai(false, 'Jumlah Pak Minimal 1');
  if (cekTgl($('#krTgl'))) return kartuSelesai(false, cekTgl($('#krTgl')));
  const stok = efektif().stok[ukuran] || 0;
  if (arah === 'jual' && pak > stok) return kartuSelesai(false, 'Stok Kresek ' + ukuran + ' Tinggal ' + stok + ' Pak');
  antre('simpan', {jenis: 'kresek', arah, ukuran, pak, toko: arah === 'jual' ? toko : '', tgl: ambilTgl($('#krTgl'))}, (arah === 'masuk' ? 'Stok Masuk ' : 'Jual ') + ukuran);
  kartuSelesai(true, 'Tersimpan, Stok ' + ukuran + ' Jadi ' + (stok + (arah === 'masuk' ? pak : -pak)) + ' Pak');
  qty.value = '1'; kosongAc($('#krToko')); aturTgl($('#krTgl'));
});

// v1.19: info jual terakhir toko + ukuran yang dipilih (dari server + antrean yang belum terkirim). Hanya info, tidak menghalangi simpan.
function infoJual() {
  const el = $('#krInfo'), toko = dipilih($('#krToko')), uk = dipilih($('#krUkuran'));
  if (dipilih($('#krArah')) !== 'jual' || !toko || !uk) { el.hidden = true; return; }
  let a = ((S.ring || {}).jual || {})[toko + '|' + uk];
  S.q.forEach(it => { const d = it.data; if (it.aksi !== 'simpan' || d.jenis !== 'kresek' || d.arah !== 'jual' || d.toko !== toko || d.ukuran !== uk || (it.st === 'gagal' && !it.net)) return;
    const w = d.tgl ? new Date(d.tgl + 'T12:00:00+07:00').toISOString() : new Date(it.t).toISOString(); if (!a || a.w < w) a = {w, pak: d.pak}; });
  if (!a) { el.textContent = toko + ' Belum Pernah Ambil ' + uk.toUpperCase() + ' (3 Bulan Terakhir)'; el.hidden = false; return; }
  const hr = Math.round((new Date(hariIni()) - new Date(keTgl(a.w))) / 864e5);
  el.textContent = toko + ' Terakhir Ambil ' + uk.toUpperCase() + ' ' + a.pak + ' Pak, ' + new Date(a.w).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta'}) + ' (' + (hr <= 0 ? 'Hari Ini' : hr + ' Hari Lalu') + ')';
  el.hidden = false;
}
['click', 'input'].forEach(ev => $('#krSimpan').parentElement.addEventListener(ev, () => setTimeout(infoJual)));

// ---------- Pengeluaran ----------
sekali($('#pgSimpan'), () => {
  const toko = dipilih($('#pgToko')), desk = dipilih($('#pgJenis')), nominal = nilaiRp($('#pgNom')), status = 'belum'; // semua pengeluaran mulai Belum Lunas
  if (!toko) return kartuSelesai(false, 'Pilih Toko Dari Saran Dulu');
  if (!desk) return kartuSelesai(false, 'Pilih Jenis Dari Saran Dulu');
  if (!nominal) return kartuSelesai(false, 'Isi Nominal Dulu');
  if (cekTgl($('#pgTgl'))) return kartuSelesai(false, cekTgl($('#pgTgl')));
  antre('simpan', {jenis: 'pengeluaran', toko, desk, nominal, status, ket: $('#pgKet').value.trim().slice(0, 120), tgl: ambilTgl($('#pgTgl'))}, 'Pengeluaran ' + toko);
  kartuSelesai(true, 'Tersimpan Di HP: ' + toko + ' · ' + desk + ' ' + rp(nominal));
  $('#pgNom').value = ''; $('#pgKet').value = ''; kosongAc($('#pgToko')); kosongAc($('#pgJenis')); aturTgl($('#pgTgl'));
});
chipsPilih($('#pgTab'), v => { const riw = $('#s-peng .riw'); $('#pgBelumW').hidden = v !== 'belum'; riw.hidden = v === 'belum'; if (v !== 'belum') muatRiwayat(riw, v); });

// ---------- Pribadi ----------
chipsPilih($('#prSub'), v => { $('#prNama').textContent = v; $('#prSimpan').textContent = 'Simpan Ke ' + v; muatRiwayat($('#s-prib .riw')); });
sekali($('#prSimpan'), () => {
  const sub = dipilih($('#prSub')), desk = $('#prDesk').value.trim(), nominal = nilaiRp($('#prNom'));
  if (!desk) return kartuSelesai(false, 'Isi Deskripsi Dulu');
  if (!nominal) return kartuSelesai(false, 'Isi Nominal Dulu');
  if (cekTgl($('#prTgl'))) return kartuSelesai(false, cekTgl($('#prTgl')));
  antre('simpan', {jenis: 'pribadi', sub, desk: desk.slice(0, 60), nominal, tgl: ambilTgl($('#prTgl'))}, 'Pribadi ' + sub);
  kartuSelesai(true, 'Tersimpan Di HP: ' + sub + ' · ' + desk + ' ' + rp(nominal));
  $('#prDesk').value = ''; $('#prNom').value = ''; aturTgl($('#prTgl')); muatRiwayat($('#s-prib .riw'));
});

// ---------- Riwayat per bulan (laci): hanya bulan yang dipilih yang dibaca ----------
// v1.21: tidak menghapus salinan (supaya daftar tidak kedip); cukup ditandai basi, diambil ulang diam-diam
function hapusRiw(jenis) { Object.keys(S.riw).forEach(k => { if (k.endsWith('|' + jenis)) S.riw[k].t = 0; }); if (['kresek', 'peng', 'prib'].includes(S.layar)) muatRiwayat($('#s-' + S.layar + ' .riw')); }
// baris hasil server langsung dipasang ke salinan riwayat bulan itu (ganti kalau sudah ada, tambah di atas kalau baru)
function riwPasang(row) {
  const c = S.riw[keTgl(row.waktu).slice(0, 7) + '|' + (row.jenis === 'bayar' ? 'pengeluaran' : row.jenis)]; if (!c) return;
  const i = c.rows.findIndex(x => x.id === row.id); i >= 0 ? (c.rows[i] = Object.assign({}, c.rows[i], row)) : c.rows.unshift(row);
}
const bayangan = () => h('div', {cls: 'card'}, [1, 2, 3, 4].map(() => h('div', {cls: 'row skR'}, h('span', {cls: 'sk sk1'}), h('div', {cls: 't'}, h('span', {cls: 'sk sk2'}), h('span', {cls: 'sk sk3'})), h('span', {cls: 'sk sk4'}))));
async function muatRiwayat(wadah, mode) {
  if (!wadah || wadah.hidden) return;
  const jenis = wadah.dataset.jenis, ym = wadah.dataset.ym || ymNow(), key = ym + '|' + jenis;
  mode = mode || (jenis === 'pengeluaran' ? dipilih($('#pgTab')) : '');
  const pilihBln = h('input', {type: 'month', value: ym, max: ymNow(), 'aria-label': 'Pilih bulan', onchange: e => { if (e.target.value) { wadah.dataset.ym = e.target.value; muatRiwayat(wadah); } }});
  const kepala = h('div', {cls: 'riwHead'}, h('b', {}, 'Riwayat ' + bulanNama(ym)), pilihBln), cr = kolomCari(wadah);
  const tampil = (...k) => { const f = document.activeElement === cr.inp; isi(wadah, kepala, cr.bar, cr.info, ...k); if (f) cr.inp.focus(); saring(wadah); };
  let c = S.riw[key];
  if (c && Date.now() - c.t > 3e5 && !wadah._ambil && !S.q.some(x => x.st === 'tunggu')) { // ada salinan: tampilkan dulu, ambil ulang diam-diam setelah antrean kosong
    wadah._ambil = 1;
    api('riwayat', {bulan: ym, jenis}, 'Segarkan Riwayat ' + jenis).then(r => { wadah._ambil = 0; if (r.ok) { S.riw[key] = {t: Date.now(), rows: r.data}; if ((wadah.dataset.ym || ymNow()) === ym) muatRiwayat(wadah); } });
  }
  if (!c) {
    tampil(bayangan());
    const r = await api('riwayat', {bulan: ym, jenis}, 'Ambil Riwayat ' + jenis);
    if (!r.ok) { tampil(h('div', {cls: 'card kosong'}, 'Gagal Mengambil Riwayat. ', h('button', {cls: 'btn alt', onclick: () => muatRiwayat(wadah)}, 'Coba Lagi'))); return; }
    c = S.riw[key] = {t: Date.now(), rows: r.data};
  }
  let rows = c.rows;
  if (jenis === 'pribadi') {
    const sub = dipilih($('#prSub')); rows = rows.filter(x => x.sub === sub);
    // total ikut bulan yang dipilih; catatan yang dibatalkan tidak dihitung
    const tunggu = S.q.filter(x => x.aksi === 'simpan' && x.data.jenis === 'pribadi' && x.data.sub === sub && (x.data.tgl ? x.data.tgl.slice(0, 7) : ymNow()) === ym);
    const tot = rows.filter(x => x.status !== 'batal').reduce((a, x) => a + Number(x.nominal || 0), 0) + tunggu.reduce((a, x) => a + x.data.nominal, 0);
    $('#prTot').textContent = rp(tot); $('#prBln').textContent = bulanNama(ym);
    const sdh = rows.filter(x => x.status !== 'batal' && diterima(x)).reduce((a, x) => a + Number(x.nominal || 0), 0);
    $('#prTerima').textContent = 'Sudah Diterima ' + rp(sdh) + ' · Belum ' + rp(tot - sdh);
  }
  if (mode === 'lunas') {
    const ls = rows.filter(x => x.jenis === 'pengeluaran' && x.status === 'lunas');
    return tampil(ls.length ? ls.map(kartuLunas) : [h('div', {cls: 'card kosong'}, 'Belum Ada Yang Lunas Di Bulan Ini')]);
  }
  const pend = S.q.filter(x => x.aksi === 'simpan' && x.data.jenis === jenis && ym === (x.data.tgl ? x.data.tgl.slice(0, 7) : ymNow()) && (jenis !== 'pribadi' || x.data.sub === dipilih($('#prSub')))).reverse().map(it => barisData(Object.assign({waktu: it.data.tgl ? it.data.tgl + 'T05:00:00Z' : it.t}, it.data), it.st === 'gagal' ? 'Gagal Terkirim' : 'Menunggu Kirim'));
  // catatan batal disembunyikan; bisa dilihat lewat tombol kecil di bawah
  const nBatal = rows.filter(x => x.status === 'batal').length, lihat = wadah.dataset.lihatBatal === '1';
  const list = pend.concat(rows.filter(x => lihat || x.status !== 'batal').slice(0, 300).map(x => barisData(x, '', true)));
  const togel = nBatal ? h('button', {cls: 'lihatBatal', onclick: () => { wadah.dataset.lihatBatal = lihat ? '' : '1'; muatRiwayat(wadah); }}, lihat ? 'Sembunyikan Yang Dibatalkan' : 'Lihat Yang Dibatalkan (' + nBatal + ')') : null;
  tampil(h('div', {cls: 'card'}, list.length ? list : [h('div', {cls: 'kosong'}, 'Belum Ada Catatan Di Bulan Ini')]), togel);
}

// ---------- Cari di riwayat: hanya menyaring yang sudah tampil (bulan terpilih), tanpa panggil server ----------
function kolomCari(w) {
  if (w._cari) return w._cari;
  const inp = h('input', {type: 'search', placeholder: 'Cari Toko Atau Keterangan…', autocomplete: 'off', enterkeyhint: 'search', 'aria-label': 'Cari di riwayat', oninput: () => saring(w)});
  const x = h('button', {cls: 'cariX', type: 'button', 'aria-label': 'Hapus pencarian', hidden: '', onclick: () => { inp.value = ''; saring(w); inp.focus(); }}, '✕');
  return w._cari = {bar: h('div', {cls: 'cari'}, inp, x), inp, x, info: h('div', {cls: 'cariInfo', 'aria-live': 'polite', hidden: ''})};
}
{ const w = $('#pgBelumW'), c = kolomCari(w); w.prepend(c.bar, c.info); saring(w); } // cari di Belum Lunas (semua bulan)
function saring(w) {
  const c = w._cari; if (!c) return;
  const q = c.inp.value.trim().toLowerCase(), el = [...w.querySelectorAll('.row, .lunasK, .card.k')];
  let n = 0, tot = 0;
  el.forEach(e => { const ok = !q || e.textContent.toLowerCase().includes(q); (e.closest('.rowW') || e).hidden = !ok; if (ok && q) { n++; if (!e.classList.contains('batal')) tot += +e.dataset.n || 0; } });
  c.x.hidden = c.info.hidden = !q;
  if (q) isi(c.info, h('span', {}, n ? n + ' Catatan Ketemu' + (w.id === 'pgBelumW' ? ' · Sisa' : '') : 'Tidak Ada Yang Cocok' + (w.id === 'pgBelumW' ? '' : ' Di ' + bulanNama(w.dataset.ym || ymNow()))), n && w.dataset.jenis !== 'kresek' ? h('b', {}, rp(tot)) : null);
  if (window.CSS && CSS.highlights && window.Highlight) { // tandai kuning; HP lama cukup tanpa tanda
    const hl = new Highlight();
    if (q) el.filter(e => !e.hidden).forEach(e => { const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let t; while ((t = tw.nextNode())) { const s = t.data.toLowerCase(); for (let i = s.indexOf(q); i > -1; i = s.indexOf(q, i + q.length)) { const r = new Range(); r.setStart(t, i); r.setEnd(t, i + q.length); hl.add(r); } } });
    CSS.highlights.set('cari', hl);
  }
}

// ---------- Pengaturan ----------
$('#minSimpan').onclick = e => sibuk(e.target, 'Menyimpan…', async () => {
  kartu('Sedang Menyimpan Minimal Stok…');
  const r = await api('aturMinimal', {kecil: +$('#minK').value || 0, sedang: +$('#minS').value || 0, besar: +$('#minB').value || 0}, 'Atur Minimal Stok');
  if (r.ok) { terimaRing(r.data.ring); kartuSelesai(true, 'Minimal Stok Tersimpan'); } else kartuSelesai(false, r.pesan);
});
function isiMinimal() { const m = (S.ring && S.ring.min) || {}; $('#minK').value = m.kecil || 0; $('#minS').value = m.sedang || 0; $('#minB').value = m.besar || 0; }
$('#btnIos').onclick = () => tanya('Pasang Di iPhone', 'Buka alamat aplikasi di Safari → ketuk tombol Bagikan (kotak panah ke atas) → pilih "Tambah ke Layar Utama" → Tambah.', {ok: 'Oke'});
// v1.24: versi tampilan + versi server dalam satu baris; kalau beda, diberi tanda supaya ketahuan mana yang belum diganti
function tulisVersi() {
  const sv = (S.ring || {}).srv || '1.23 atau lebih lama', sama = sv === CONFIG.VERSI;
  $('#versi').textContent = 'Catatanku Versi ' + CONFIG.VERSI + ' · Server ' + sv + (sama ? ' ✓' : ' ⚠ Belum Sama');
}
tulisVersi();

