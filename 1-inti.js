// Catatanku 1/4: inti (config, alat bantu, server, antrean, ringkasan, tampilan kartu, tanggal). Urutan muat: 1-inti, 2-form, 3-fitur, 4-layar.
// ===== CONFIG (hanya bagian ini yang diganti saat pasang) =====
const CONFIG = {
  API: 'https://script.google.com/macros/s/AKfycbymOvrKqSLhunIBj6cu1mX-2jX5Dtrnk0cwxJsa_9Iv4ei4qvnXkmB9Lhl5Hn3dujit/exec',
  CLIENT_ID: '568227159508-em7vtqrhr81kom8bvelr714veosgforp.apps.googleusercontent.com',
  VERSI: '1.30'
};
// ===============================================================

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const LS = {
  get(k, d) { try { const v = localStorage.getItem('ck_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ck_' + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem('ck_' + k); } catch (e) {} }
};
// Data utama tetap di Sheet; yang di HP hanya salinan sementara + antrean kirim.
const S = {tok: LS.get('tok', ''), ring: LS.get('ring', null), master: LS.get('master', {toko: [], jenis: []}), q: LS.get('q', []), log: LS.get('log', []), riw: {}, layar: 'home'};
const UK = ['kecil', 'sedang', 'besar'];
const rp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const ang = n => Number(n || 0).toLocaleString('id-ID');
const ymNow = () => new Date().toLocaleDateString('sv-SE', {timeZone: 'Asia/Jakarta'}).slice(0, 7);
const wkt = t => new Date(t).toLocaleString('id-ID', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
const uid = () => crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = crypto.getRandomValues(new Uint8Array(1))[0] % 16; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
const bulanNama = ym => new Date(ym + '-15').toLocaleDateString('id-ID', {month: 'long', year: 'numeric'});

// Pembuat elemen aman: teks selalu jadi textNode (tidak pernah innerHTML dari data)
function h(t, a, ...c) {
  const e = document.createElement(t);
  for (const k in a || {}) { const v = a[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'cls') e.className = v; else e.setAttribute(k, v); }
  for (const x of c.flat()) if (x != null && x !== false) e.append(x instanceof Node ? x : String(x));
  return e;
}
// v1.17: semua isian teks (toko, jenis, keterangan, deskripsi, cari) otomatis HURUF BESAR saat diketik
function kapital(e) {
  const el = e.target, t = (el.type || '').toLowerCase();
  if (e.isComposing || !/^(INPUT|TEXTAREA)$/.test(el.tagName) || !['text', 'search', ''].includes(t) || el.inputMode === 'numeric') return;
  const v = el.value, u = v.toUpperCase(); if (v === u) return;
  const a = el.selectionStart, b = el.selectionEnd; el.value = u; try { el.setSelectionRange(a, b); } catch (x) {}
}
document.addEventListener('input', kapital, true); document.addEventListener('compositionend', kapital, true);
const img = n => h('img', {src: './img/' + n + '.png', alt: ''});
const isi = (el, ...c) => { el.replaceChildren(...c.flat().filter(Boolean)); };

// ---------- log aktivitas & kecepatan (disimpan di HP 30 hari) ----------
function catat(aksi, hasil, ms, ok) {
  S.log.unshift({t: Date.now(), a: aksi, h: hasil, ms, ok});
  const batas = Date.now() - 30 * 864e5;
  S.log = S.log.filter(x => x.t > batas).slice(0, 1500);
  LS.set('log', S.log);
}

// ---------- kartu keterangan aksi ----------
let tKartu, t8;
function kartu(teks) {
  clearTimeout(tKartu); clearTimeout(t8);
  const k = $('#kartu'); k.hidden = false; k.className = 'kartu proses';
  $('#kartuImg').src = './img/profil.png'; $('#kartuT').textContent = teks; $('#kartuIk').className = 'ck jalan'; $('#kartuIk').textContent = '';
  t8 = setTimeout(() => { $('#kartuT').textContent = teks + ' Masih Diproses, Mohon Tunggu Sebentar…'; }, 8000);
}
function kartuSelesai(ok, teks, lama) {
  clearTimeout(tKartu); clearTimeout(t8);
  const k = $('#kartu'); k.hidden = false; k.className = 'kartu' + (ok ? '' : ' gagal');
  $('#kartuImg').src = './img/' + (ok ? 'happy' : 'worried') + '.png'; $('#kartuT').textContent = teks;
  $('#kartuIk').className = 'ck' + (ok ? '' : ' no'); $('#kartuIk').textContent = ok ? '✓' : '!';
  tKartu = setTimeout(() => { k.hidden = true; }, lama || (ok ? 2600 : 5000));
}

// ---------- panggil server ----------
async function api(aksi, data, label) {
  const t0 = performance.now(); let r;
  try {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 45000);
    const res = await fetch(CONFIG.API, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({aksi, token: S.tok, data: data || {}}), signal: ctl.signal});
    clearTimeout(to);
    r = await res.json();
  } catch (e) { r = {ok: false, net: true, pesan: navigator.onLine ? 'Server tidak menjawab' : 'Sinyal putus'}; }
  catat(label || aksi, r.ok ? 'Berhasil' : r.pesan, Math.round(performance.now() - t0), r.ok);
  if (!r.ok && r.kode === 'SESI') { keluarLokal('Sesi habis, silakan masuk lagi'); }
  return r;
}
// tombol: cegah klik ganda + setir berputar
async function sibuk(b, teks, fn) {
  if (b.disabled) return;
  const asli = b.textContent; b.disabled = true; b.classList.add('ld'); b.textContent = teks;
  try { return await fn(); } finally { b.disabled = false; b.classList.remove('ld'); b.textContent = asli; }
}
// cegah klik ganda untuk simpan instan (antrean): tombol dikunci 1,2 detik setelah ditekan
function sekali(b, fn) { b.addEventListener('click', () => { if (b.disabled) return; b.disabled = true; setTimeout(() => { b.disabled = false; }, 1200); fn(); }); }
// dialog konfirmasi/isian
function tanya(judul, pesan, opsi) {
  opsi = opsi || {};
  return new Promise(ok => {
    const d = $('#dlg'), inp = $('#dlgIn');
    $('#dlgJ').textContent = judul; $('#dlgP').textContent = pesan || ''; $('#dlgOk').textContent = opsi.ok || 'Ya';
    inp.hidden = !opsi.input; inp.value = ''; inp.placeholder = opsi.input || '';
    d.onclose = () => ok(d.returnValue === '1' ? (opsi.input ? inp.value.trim() : true) : false);
    d.showModal(); if (opsi.input) inp.focus();
  });
}

// ---------- antrean simpan di belakang layar ----------
function simpanQ() { LS.set('q', S.q); lencana(); }
function antre(aksi, data, label) {
  const id = uid(); // nomor tiket unik; dipakai ulang saat kirim ulang supaya tidak tercatat ganda
  S.q.push({id, aksi, data: Object.assign({}, data, {reqId: id}), label, t: Date.now(), st: 'tunggu'});
  simpanQ(); tampil(); kirimQ();
  return id;
}
let qJalan = false;
async function kirimQ() {
  if (qJalan || !S.tok) return; qJalan = true;
  try {
    for (const it of [...S.q]) {
      if (it.st === 'gagal' && !it.net && !it.ulang) continue; // gagal karena isian: tunggu Vira
      it.st = 'kirim'; it.ulang = false; simpanQ(); tampilAntrean();
      const r = await api(it.aksi, it.data, it.label);
      if (r.ok) {
        S.q = S.q.filter(x => x.id !== it.id); simpanQ();
        terimaRing(r.data.ring); if (r.data.row) riwPasang(r.data.row); hapusRiw(['bayar', undefined].includes(it.data.jenis) ? 'pengeluaran' : it.data.jenis);
      } else {
        it.st = 'gagal'; it.err = r.pesan; it.net = !!r.net; simpanQ();
        if (!r.net) { kartuSelesai(false, 'Gagal Tersimpan: ' + r.pesan + '. Cek Di Antrean.'); muatRing(); }
        else break; // sinyal putus: berhenti, urutan dijaga, dicoba lagi otomatis
      }
    }
  } finally { qJalan = false; tampil(); tampilAntrean(); if (S.q.some(x => x.st === 'tunggu')) setTimeout(kirimQ, 50); } // v1.21: yang masuk saat sedang mengirim langsung ikut dikirim
}
setInterval(() => { if (S.q.some(x => x.net || x.st === 'tunggu')) kirimQ(); }, 30000);
addEventListener('online', kirimQ);
function lencana() {
  const n = S.q.length, b = $('#lencana');
  b.hidden = !n; $('#lencanaN').textContent = n + (S.q.some(x => x.st === 'gagal') ? ' Gagal' : ' Dikirim');
  b.classList.toggle('merah', S.q.some(x => x.st === 'gagal')); b.classList.toggle('jalan', S.q.some(x => x.st !== 'gagal'));
}

// ---------- ringkasan (server + yang masih di antrean) ----------
function terimaRing(r) {
  if (!r) return;
  S.ring = r; LS.set('ring', r); tampil(); typeof infoJual === 'function' && infoJual(); typeof tulisVersi === 'function' && tulisVersi();
  const a = r.arsip;
  if (a && a.id && LS.get('arsipLihat', '') !== a.id) { LS.set('arsipLihat', a.id); kartuSelesai(true, 'Arsip ' + a.tgl + ': Data Sampai ' + a.sampai + ' Dipindah Ke Arsip', 6000); }
}
async function muatRing() { const r = await api('ringkasan', {}, 'Segarkan Ringkasan'); if (r.ok) terimaRing(r.data); }
function efektif() {
  const r = JSON.parse(JSON.stringify(S.ring || {stok: {}, min: {}, kasbon: [], terakhir: []}));
  for (const it of S.q) {
    const d = it.data;
    if (it.st === 'gagal' && !it.net) continue;
    if (it.aksi === 'simpan' && d.jenis === 'kresek') r.stok[d.ukuran] = (r.stok[d.ukuran] || 0) + (d.arah === 'masuk' ? d.pak : -d.pak);
    if (it.aksi === 'simpan' && d.jenis === 'pengeluaran' && d.status === 'belum') r.kasbon.unshift({id: it.id, waktu: it.t, toko: d.toko, desk: d.desk, nominal: d.nominal, sisa: d.nominal, ket: d.ket, pend: 1});
    if (it.aksi === 'ubah') {
      if (d.jenis === 'kresek' && d.pak) r.stok[d.ukuran] = (r.stok[d.ukuran] || 0) + (d.arah === 'masuk' ? 1 : -1) * (d.pak - d.pakLama);
      if (d.jenis === 'pengeluaran') { const k = r.kasbon.find(x => x.id === d.id); if (k) { const bayar = k.nominal - k.sisa; Object.assign(k, {toko: d.toko, desk: d.desk, ket: d.ket, nominal: d.nominal, sisa: d.nominal - bayar, pend: 1}, d.tgl ? {waktu: d.tgl + 'T05:00:00Z'} : {}); } }
    }
    if (it.aksi === 'batal') {
      if (d.jenis === 'kresek') r.stok[d.ukuran] = (r.stok[d.ukuran] || 0) + (d.arah === 'masuk' ? -d.pak : d.pak);
      if (d.jenis === 'pengeluaran') r.kasbon = r.kasbon.filter(x => x.id !== d.id);
      if (d.jenis === 'bayar') { const k = r.kasbon.find(x => x.id === d.ref); if (k) k.sisa = Number(k.sisa) + Number(d.nominal); }
    }
    if (it.aksi === 'bayar' || it.aksi === 'lunas') { const k = r.kasbon.find(x => x.id === d.kasbonId); if (k) { k.sisa = it.aksi === 'lunas' ? 0 : Math.max(0, k.sisa - d.jumlah); k.pend = 1; } }
  }
  r.kasbon = r.kasbon.filter(k => Number(k.sisa) > 0);
  return r;
}
const warnaStok = (s, m) => m > 0 && s <= m / 2 ? 'r' : m > 0 && s <= m ? 'y' : '';
function kotakStok(r) {
  return UK.map(u => h('div', {cls: 'st ' + warnaStok(r.stok[u] || 0, r.min[u] || 0)}, u, h('div', {cls: 'n'}, ang(r.stok[u] || 0), ' ', h('small', {}, 'Pak')), h('div', {cls: 'm'}, 'Min ' + ang(r.min[u] || 0))));
}

// ---------- tampilan ----------
function tampil() {
  const r = efektif();
  isi($('#stokHome'), kotakStok(r)); isi($('#stokKresek'), kotakStok(r));
  // laporan kapten
  const lap = [];
  UK.forEach(u => { const w = warnaStok(r.stok[u] || 0, r.min[u] || 0); if (w) lap.push(h('button', {cls: 'row', onclick: () => buka('kresek')}, img(w === 'r' ? 'bell' : 'flag'), h('span', {cls: 't'}, 'Kresek ' + u + ' Tinggal ' + ang(r.stok[u]) + ' Pak'))); });
  if (r.kasbon.length) lap.push(h('button', {cls: 'row', onclick: () => buka('peng')}, img('jam'), h('span', {cls: 't'}, r.kasbon.length + ' Pengeluaran Belum Lunas')));
  if (S.q.some(x => x.st === 'gagal')) lap.push(h('button', {cls: 'row', onclick: () => buka('antrean')}, img('bell'), h('span', {cls: 't'}, 'Ada Catatan Gagal Terkirim')));
  isi($('#laporan'), lap.length ? lap : [h('div', {cls: 'row'}, img('lunas'), h('span', {cls: 't'}, 'Semua Aman, Kapten'))]);
  // catatan terakhir: yang di antrean dulu, lalu dari server
  const pend = S.q.slice().reverse().map(it => barisData(Object.assign({waktu: it.t}, it.data, it.aksi !== 'simpan' ? {jenis: 'bayar', nominal: it.data.jumlah, status: it.aksi === 'lunas' ? 'lunas' : ''} : {}), it.st === 'gagal' ? 'Gagal Terkirim' : 'Menunggu Kirim'));
  const ter = pend.concat((r.terakhir || []).filter(x => x.status !== 'batal').map(x => barisData(x))).slice(0, 6); // yang dibatalkan tidak tampil di Beranda
  isi($('#terakhir'), ter.length ? ter : [h('div', {cls: 'kosong'}, 'Belum Ada Catatan Bulan Ini')]);
  // kasbon belum lunas
  $('#nBelum').textContent = r.kasbon.length;
  // v1.29: isian Bayar Sebagian yang sedang diketik tidak hilang saat daftar diperbarui dari server
  const jaga = {}; $$('#pgBelum .card.k[data-id]').forEach(c => { const b = c.querySelector('.bayarBox'), inp = b && b.querySelector('input'); if (b && !b.hidden) jaga[c.dataset.id] = {v: inp.value, f: document.activeElement === inp, s: inp.selectionStart}; });
  isi($('#pgBelum'), r.kasbon.length ? r.kasbon.map(kartuKasbon) : [h('div', {cls: 'card kosong'}, 'Semua Sudah Lunas, Kapten!')]);
  Object.entries(jaga).forEach(([id, j]) => { const c = $$('#pgBelum .card.k[data-id]').find(x => x.dataset.id === id), b = c && c.querySelector('.bayarBox'), inp = b && b.querySelector('input'); if (!inp) return; b.hidden = false; if (j.f) inp.focus({preventScroll: true}); inp.value = j.v; if (j.f) try { inp.setSelectionRange(j.s, j.s); } catch (_) {} }); // fokus dulu (kolom rupiah kosong saat diketuk), baru isi dikembalikan
  if (S.tok) setTimeout(muatBayar);
  saring($('#pgBelumW')); // pencarian tetap berlaku saat daftar diperbarui
  lencana();
}
const CEK = (() => { const t = document.createElement('template'); t.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4l3 3 6-6.4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'; return t.content.firstChild; })();
const diterima = o => { const t = S.q.filter(x => x.aksi === 'terima' && x.data.id === o.id).pop(); return t ? !!t.data.nilai : !!o.lunas; };
function tandaTerima(o, nilai) { // Pribadi: uang diterima; Kresek (v1.22): PAID. Hanya penanda, tidak mengubah angka/stok
  const kr = o.jenis === 'kresek', nama = kr ? (o.arah === 'masuk' ? 'Stok Masuk' : o.toko) + ' ' + o.ukuran : o.desk;
  antre('terima', {jenis: o.jenis, bulan: keTgl(o.waktu).slice(0, 7), id: o.id, nilai}, (nilai ? (kr ? 'Tandai Paid ' : 'Tandai Diterima ') : (kr ? 'Hapus Paid ' : 'Batal Diterima ')) + nama);
  kartuSelesai(true, nilai ? (kr ? 'Ditandai PAID: ' + nama : 'Ditandai: Uang ' + nama + ' Sudah Diterima') : (kr ? 'Tanda PAID Dihapus' : 'Tanda Diterima Dihapus'));
  muatRiwayat($('#s-' + (kr ? 'kresek' : 'prib') + ' .riw'));
}
function barisData(o, status, bisaBatal) {
  let ik = 'struk', judul = '', nilai = o.nominal ? rp(o.nominal) : '';
  if (o.jenis === 'kresek') { ik = o.arah === 'masuk' ? 'masuk' : 'jual'; judul = (o.arah === 'masuk' ? 'Stok Masuk' : o.toko) + ' · Kresek ' + o.ukuran; nilai = ang(o.pak) + ' Pak'; }
  else if (o.jenis === 'pengeluaran') judul = o.toko + ' · ' + o.desk + (o.status === 'belum' ? ' (Belum Lunas)' : '');
  else if (o.jenis === 'bayar') { ik = 'lunas'; judul = (o.toko ? o.toko + ' · ' : '') + 'Bayar ' + (o.desk || 'Kasbon') + (o.status === 'lunas' ? ' (Lunas)' : ''); }
  else { ik = 'buku'; judul = (o.sub || '') + ' · ' + o.desk; }
  const batal = o.status === 'batal', n = o.jenis === 'bayar' ? 0 : o.nominal || 0;
  const isiBaris = [img(ik), h('div', {cls: 't'}, judul, h('small', {cls: status ? 'pend' : ''}, (batal ? 'Dibatalkan · ' : '') + (status ? status + ' · ' : '') + wkt(o.waktu) + (o.ket ? ' · ' + o.ket : ''))), h('span', {cls: 'v'}, nilai)];
  if (!bisaBatal || batal || status) return h('div', {cls: 'row' + (batal ? ' batal' : ''), 'data-n': n}, isiBaris);
  if (o.jenis === 'bayar') return h('button', {cls: 'row', 'data-n': n, 'aria-label': 'Batalkan ' + judul, onclick: () => mintaBatal(o, judul + ' ' + nilai)}, isiBaris);
  const tombol = h('button', {cls: 'row', 'data-n': n, 'aria-label': 'Edit ' + judul, onclick: () => bukaEdit(o)}, isiBaris, h('span', {cls: 'pen kecil', 'aria-hidden': 'true'}, '✎'));
  if (o.jenis === 'kresek') { // v1.22: tanda PAID (hanya penanda, stok tidak berubah)
    const ok = diterima(o); if (ok) isiBaris[1].querySelector('small').append(' ', h('b', {cls: 'paidT'}, 'PAID'));
    const b = h('button', {cls: 'terimaB', 'aria-label': ok ? 'Hapus tanda paid' : 'Tandai paid', onclick: () => tandaTerima(o, !ok)});
    if (ok) b.append(CEK.cloneNode(true));
    return h('div', {cls: 'rowW' + (ok ? ' ok' : '')}, b, tombol);
  }
  if (o.jenis !== 'pribadi') return tombol;
  // v1.21: baris Pribadi rapi: judul = keterangan saja, baris 2 = tanggal (+ ✓ Diterima), centang gambar garis di tengah lingkaran
  const ok = diterima(o), kecil = h('small', {}, wkt(o.waktu) + (o.ket ? ' · ' + o.ket : ''));
  if (ok) kecil.append(' · ', h('b', {cls: 'okT'}, '✓ Diterima'));
  const baris = h('button', {cls: 'row', 'data-n': n, 'aria-label': 'Edit ' + judul, onclick: () => bukaEdit(o)}, h('div', {cls: 't'}, o.desk, kecil), h('span', {cls: 'v'}, nilai), h('span', {cls: 'pen kecil', 'aria-hidden': 'true'}, '✎'));
  const b = h('button', {cls: 'terimaB', 'aria-label': ok ? 'Batalkan tanda diterima' : 'Tandai uang diterima', onclick: () => tandaTerima(o, !ok)});
  if (ok) b.append(CEK.cloneNode(true));
  return h('div', {cls: 'rowW' + (ok ? ' ok' : '')}, b, baris);
}
async function mintaBatal(o, teks) {
  if (!await tanya('Batalkan Catatan Ini?', teks + ' (' + wkt(o.waktu) + '). Angkanya akan dibalik, catatan tetap tersimpan sebagai "Dibatalkan".', {ok: 'Batalkan'})) return;
  const ym = new Date(o.waktu).toLocaleDateString('sv-SE', {timeZone: 'Asia/Jakarta'}).slice(0, 7);
  antre('batal', {id: o.id, bulan: ym, jenis: o.jenis, arah: o.arah, ukuran: o.ukuran, pak: Number(o.pak) || 0, nominal: Number(o.nominal) || 0, ref: o.ref}, 'Batalkan ' + teks);
  Object.values(S.riw).forEach(c => c.rows.forEach(x => { if (x.id === o.id) x.status = 'batal'; }));
  kartuSelesai(true, 'Dibatalkan, Tinggal Catat Ulang Yang Benar');
  if (['kresek', 'peng', 'prib'].includes(S.layar)) muatRiwayat($('#s-' + S.layar + ' .riw'));
}
// v1.25/v1.28: Riwayat Bayar di kartu kasbon + Batalkan per pembayaran; pembayaran yang masih di antrean ikut tampil
function riwBayar(k) {
  const bt = new Set(S.q.filter(x => x.aksi === 'batal').map(x => x.data.id)), ada = (S.byr || {}).data;
  const srv = ((ada || {})[k.id] || []).filter(b => !bt.has(b.id));
  const ant = S.q.filter(x => x.aksi === 'bayar' && x.data.kasbonId === k.id).map(x => ({waktu: new Date(x.t).toISOString(), nominal: Number(x.data.jumlah) || 0, antre: 1}));
  const ls = srv.concat(ant), sudah = k.nominal - k.sisa; if (!sudah && !ls.length) return null;
  const isi = ls.map(b => h('div', {cls: 'rbI'}, h('div', {cls: 'rbT'}, h('small', {}, wkt(b.waktu)), h('b', {}, rp(b.nominal))),
    b.antre ? h('small', {cls: 'rbW'}, 'Menunggu Kirim') : h('button', {cls: 'rbB', 'aria-label': 'Batalkan pembayaran ' + rp(b.nominal), onclick: () => mintaBatal(b, 'Pembayaran ' + k.toko + ' ' + rp(b.nominal))}, 'Batalkan')));
  const selisih = sudah - ls.reduce((s, b) => s + b.nominal, 0);
  if (!ada) isi.push(h('small', {cls: 'rbK'}, 'Memuat Riwayat Bayar…'));
  else if (selisih > 0) isi.push(h('small', {cls: 'rbK'}, rp(selisih) + ' Tidak Ada Rinciannya (Diubah Langsung Di Sheet Atau Dicatat Sebelum Fitur Ini)'));
  // v1.26: bisa dibuka-tutup (awalnya tertutup); v1.28: tiap dibuka, daftar diambil baru dari server
  const bk = (S.rbBuka = S.rbBuka || new Set()).has(k.id), box = h('div', {cls: 'rbIsi', hidden: !bk}, ...isi);
  const jdl = h('button', {cls: 'rbJ', 'aria-expanded': String(bk), onclick: () => { const b = box.hidden; box.hidden = !b; jdl.setAttribute('aria-expanded', String(b)); if (b) { S.rbBuka.add(k.id); muatBayar(true); } else S.rbBuka.delete(k.id); }},
    h('span', {}, 'Riwayat Bayar' + (ls.length ? ' (' + ls.length + ')' : '')), h('span', {cls: 'rbP', 'aria-hidden': 'true'}));
  return h('div', {cls: 'rb'}, jdl, box);
}
async function muatBayar(paksa) { // otomatis tiap sisa kasbon berubah; paksa = saat Riwayat Bayar dibuka
  const ks = (efektif() || {}).kasbon || [], sig = ks.map(k => k.id + ':' + k.sisa).join('|');
  if (!paksa && (!ks.some(k => k.nominal !== k.sisa) || (S.byr && S.byr.sig === sig) || qJalan)) return;
  if (S.byr && S.byr.ambil) return;
  S.byr = Object.assign(S.byr || {}, {sig, ambil: 1});
  const r = await api('bayarKasbon', {}, 'Ambil Riwayat Bayar'); S.byr.ambil = 0;
  if (r.ok) { S.byr.data = r.data; tampil(); } else S.byr.sig = '';
}
function kartuKasbon(k) {
  const sudah = k.nominal - k.sisa, box = h('div', {cls: 'bayarBox', hidden: true});
  const inp = h('input', {cls: 'rp', inputmode: 'numeric', placeholder: 'Ketik Jumlah Bayar', 'aria-label': 'Jumlah bayar'});
  const sb = h('button', {cls: 'btn', onclick: () => {
    const j = nilaiRp(inp);
    if (!j) return kartuSelesai(false, 'Isi Jumlah Bayar Dulu');
    if (j > k.sisa) return kartuSelesai(false, 'Melebihi Sisa Kasbon (' + rp(k.sisa) + ')');
    box.hidden = true; inp.value = ''; inp.blur(); // v1.30: tutup & kosongkan dulu, supaya tidak dibuka lagi saat daftar diperbarui
    antre('bayar', {kasbonId: k.id, jumlah: j}, 'Bayar ' + k.toko);
    kartuSelesai(true, 'Tersimpan Di HP, Sisa Jadi ' + rp(k.sisa - j));
  }}, 'Simpan Pembayaran');
  box.append(h('div', {cls: 'rpBox'}, inp, tombol000(inp)), sb); pasangRp(inp);
  return h('div', {cls: 'card k adaPen', 'data-n': k.sisa, 'data-id': k.id}, k.pend ? null : pensil(Object.assign({jenis: 'pengeluaran', status: 'belum'}, k)),
    h('div', {cls: 'h'}, h('span', {}, k.toko + ' · ' + k.desk), h('span', {}, ang(k.nominal))),
    h('div', {cls: 's'}, wkt(k.waktu) + ' · ' + (sudah ? 'Sudah Bayar ' + ang(sudah) + ' · ' : 'Belum Bayar · ') + 'Sisa ' + ang(k.sisa) + (k.pend ? ' · Menunggu Kirim' : '') + (k.ket ? ' · ' + k.ket : '')),
    h('div', {cls: 'bar'}, h('i', {style: 'width:' + Math.round(sudah / k.nominal * 100) + '%'})),
    riwBayar(k),
    h('div', {cls: 'b2'}, h('button', {onclick: () => { box.hidden = !box.hidden; if (!box.hidden) inp.focus(); }}, 'Bayar Sebagian'),
      h('button', {cls: 'ok', onclick: async () => { if (await tanya('Tandai Lunas?', k.toko + ' · ' + k.desk + ', sisa ' + rp(k.sisa) + ' dianggap lunas.', {ok: 'Lunas'})) { antre('lunas', {kasbonId: k.id}, 'Lunas ' + k.toko); kartuSelesai(true, 'Kasbon ' + k.toko + ' Lunas'); } }}, '✓ Lunas')),
    box);
}

function kartuLunas(x) {
  const tgl = t => new Date(t).toLocaleDateString('id-ID', {day: 'numeric', month: 'short'});
  return h('div', {cls: 'card k lunasK adaPen', 'data-n': x.nominal || 0}, pensil(x),
    h('div', {cls: 'h'}, h('span', {}, x.toko + ' · ' + x.desk), h('span', {}, ang(x.nominal))), h('div', {cls: 'stamp'}, 'LUNAS'),
    h('div', {cls: 's'}, 'Dicatat ' + tgl(x.waktu) + (x.lunas ? ' · Lunas ' + tgl(x.lunas) : '') + (x.ket ? ' · ' + x.ket : '')));
}

// ---------- tanggal: otomatis hari ini, boleh mundur sampai awal bulan ke-2 sebelumnya ----------
const hariIni = () => new Date().toLocaleDateString('sv-SE', {timeZone: 'Asia/Jakarta'});
const tglMin = () => { const [y, m] = hariIni().split('-').map(Number), d = new Date(y, m - 3, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-01'; };
const keTgl = t => new Date(t).toLocaleDateString('sv-SE', {timeZone: 'Asia/Jakarta'});
function aturTgl(el, nilai) { el.max = hariIni(); el.min = tglMin(); el.value = nilai || hariIni(); el.dataset.auto = nilai ? '0' : '1'; }
// v1.25: kalau aplikasi dibiarkan terbuka sampai ganti hari, kolom tanggal yang tidak diubah sendiri ikut pindah ke hari ini
function segarTgl() { $$('input[type=date]').forEach(el => { el.max = hariIni(); el.min = tglMin(); if (el.dataset.auto === '1' && el.value !== hariIni()) el.value = hariIni(); }); }
document.addEventListener('change', e => { if (e.target.type === 'date') e.target.dataset.auto = e.target.value === hariIni() ? '1' : '0'; }, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden) segarTgl(); });
const ambilTgl = el => { segarTgl(); return (!el.value || el.value === hariIni()) ? '' : el.value; };
function cekTgl(el) { const v = el.value || hariIni(); if (v > hariIni()) return 'Tanggal Tidak Boleh Di Masa Depan'; if (v < tglMin()) return 'Tanggal Terlalu Lama (Sudah Diarsip)'; return ''; }
$$('.tgl').forEach(el => aturTgl(el));

