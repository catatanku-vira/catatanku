// Catatanku 2/4: jendela Edit, isian rupiah, pilihan toko/jenis, daftar Master.
// ---------- edit + batalkan lewat pensil (sama untuk Kresek, Pengeluaran, Pribadi) ----------
const pensil = o => h('button', {cls: 'pen', type: 'button', 'aria-label': 'Edit', onclick: e => { e.stopPropagation(); bukaEdit(o); }}, '✎');
function bukaEdit(o) {
  const d = $('#dlgEdit'), f = $('#edForm'), tgl = h('input', {type: 'date', 'aria-label': 'Tanggal'}); aturTgl(tgl, keTgl(o.waktu));
  const pilihan = (list, nilai) => h('select', {}, [...new Set([nilai, ...list].filter(Boolean))].map(x => h('option', {value: x, selected: x === nilai ? '' : null}, x)));
  const terbayar = o.jenis === 'pengeluaran' && (o.status === 'lunas' || (o.sisa !== '' && o.sisa != null && Number(o.sisa) !== Number(o.nominal)));
  const isian = {}, el = [h('b', {cls: 'edJ', tabindex: '-1'}, 'Edit Catatan'), h('div', {cls: 'lb'}, 'Tanggal'), tgl];
  if (o.jenis === 'kresek') {
    el.push(h('p', {cls: 'info'}, (o.arah === 'masuk' ? 'Stok Masuk' : 'Jual Ke Toko') + ' · Kresek ' + o.ukuran));
    if (o.arah === 'jual') { isian.toko = pilihan(S.master.toko, o.toko); el.push(h('div', {cls: 'lb'}, 'Toko'), isian.toko); }
    isian.pak = h('input', {inputmode: 'numeric', value: o.pak, 'aria-label': 'Jumlah pak'}); el.push(h('div', {cls: 'lb'}, 'Jumlah Pak'), isian.pak);
  } else if (o.jenis === 'pengeluaran') {
    isian.toko = pilihan(S.master.toko, o.toko); isian.desk = pilihan(S.master.jenis, o.desk);
    isian.nominal = h('input', {cls: 'rp', inputmode: 'numeric', value: ang(o.nominal), disabled: terbayar ? '' : null, 'aria-label': 'Nominal'});
    isian.ket = h('input', {maxlength: 120, value: o.ket || '', placeholder: 'Uang Penitipan', 'aria-label': 'Keterangan'});
    el.push(h('div', {cls: 'lb'}, 'Toko'), isian.toko, h('div', {cls: 'lb'}, 'Jenis'), isian.desk, h('div', {cls: 'lb'}, 'Nominal'), isian.nominal);
    if (terbayar) el.push(h('p', {cls: 'info'}, 'Nominal Terkunci Karena Sudah Ada Pembayaran'));
    el.push(h('div', {cls: 'lb'}, 'Keterangan'), isian.ket);
  } else {
    isian.sub = pilihan(['CV', 'OP'], o.sub); isian.desk = h('input', {maxlength: 60, value: o.desk, 'aria-label': 'Deskripsi'});
    isian.nominal = h('input', {cls: 'rp', inputmode: 'numeric', value: ang(o.nominal), 'aria-label': 'Nominal'});
    el.push(h('div', {cls: 'lb'}, 'CV / OP'), isian.sub, h('div', {cls: 'lb'}, 'Deskripsi'), isian.desk, h('div', {cls: 'lb'}, 'Nominal'), isian.nominal);
  }
  if (isian.nominal) pasangRp(isian.nominal);
  if (isian.pak) { isian.pak.addEventListener('focus', () => isian.pak.select()); isian.pak.addEventListener('input', () => { isian.pak.value = isian.pak.value.replace(/\D/g, '').slice(0, 5); }); }
  const pesan = h('p', {cls: 'lgPesan', role: 'alert'});
  const simpan = h('button', {cls: 'btn', type: 'button', onclick: () => {
    const v = {tgl: tgl.value === keTgl(o.waktu) ? '' : tgl.value}, salahTgl = cekTgl(tgl);
    if (salahTgl) return pesan.textContent = salahTgl;
    if (isian.toko) v.toko = isian.toko.value;
    if (isian.desk) v.desk = (isian.desk.value || '').trim();
    if (isian.ket) v.ket = isian.ket.value.trim().slice(0, 120);
    if (isian.sub) v.sub = isian.sub.value;
    if (isian.nominal) v.nominal = terbayar ? Number(o.nominal) : nilaiRp(isian.nominal);
    if (isian.pak) v.pak = Number(isian.pak.value) || 0;
    if (isian.desk && !v.desk) return pesan.textContent = 'Isian Tidak Boleh Kosong';
    if ('nominal' in v && !v.nominal) return pesan.textContent = 'Nominal Tidak Boleh Kosong';
    if ('pak' in v && v.pak < 1) return pesan.textContent = 'Jumlah Pak Minimal 1';
    d.close();
    const ym = keTgl(o.waktu).slice(0, 7);
    antre('ubah', Object.assign({id: o.id, bulan: ym, jenis: o.jenis, arah: o.arah, ukuran: o.ukuran, pakLama: Number(o.pak) || 0}, v), 'Edit ' + (o.toko || o.desk || o.jenis));
    Object.values(S.riw).forEach(c => c.rows.forEach(x => { if (x.id === o.id) Object.assign(x, v, v.tgl ? {waktu: v.tgl + 'T05:00:00Z'} : {}); }));
    kartuSelesai(true, 'Perubahan Tersimpan Di HP, Sedang Dikirim'); tampil();
    if (['kresek', 'peng', 'prib'].includes(S.layar)) muatRiwayat($('#s-' + S.layar + ' .riw'));
  }}, 'Simpan Perubahan');
  const batal = h('button', {cls: 'btn hapus', type: 'button', onclick: () => { d.close(); mintaBatal(o, (o.toko || o.desk || '') + ' ' + (o.jenis === 'kresek' ? ang(o.pak) + ' Pak' : rp(o.nominal))); }}, 'Batalkan Catatan Ini');
  isi(f, el, pesan, h('div', {cls: 'dlgBtn'}, h('button', {cls: 'btn alt', value: '0'}, 'Tutup'), simpan), batal);
  d.showModal(); f.querySelector('.edJ').focus(); // jangan langsung membuka kalender; tanggal dipilih sendiri bila perlu
}

// ---------- isian rupiah: kosong saat diketuk, titik ribuan otomatis ----------
function pasangRp(el) {
  el.addEventListener('focus', () => { el.value = ''; });
  el.addEventListener('input', () => { const d = el.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 12); el.value = d ? ang(d) : ''; });
}
const nilaiRp = el => Number(el.value.replace(/\D/g, '')) || 0;
function tombol000(inp) { return h('button', {cls: 'k000', type: 'button', 'aria-label': 'Tambah tiga nol', onclick: () => { const d = inp.value.replace(/\D/g, ''); if (d) inp.value = ang(d + '000'); }}, '000'); }
$$('.rp').forEach(pasangRp);
$$('.rpBox .k000').forEach(b => b.onclick = () => { const i = b.previousElementSibling, d = i.value.replace(/\D/g, ''); if (d) i.value = ang(d + '000'); });
$$('.angka').forEach(el => { el.addEventListener('focus', () => el.select()); el.addEventListener('input', () => { el.value = el.value.replace(/\D/g, '').slice(0, 6); }); });

// ---------- pilihan (chips) ----------
function chipsPilih(wadah, fn) { wadah.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return; $$('#' + wadah.id + ' button').forEach(x => x.classList.toggle('on', x === b)); fn && fn(b.dataset.v); }); }
const dipilih = wadah => { if (wadah.classList.contains('ac')) return wadah.dataset.v || ''; const b = wadah.querySelector('.on'); return b ? b.dataset.v : ''; };
// v1.18: kosongkan kolom ketik toko/jenis setelah simpan
const kosongAc = w => { w.dataset.v = ''; const i = w.querySelector('input'), g = w.querySelector('.sg'); if (i) i.value = ''; if (g) g.hidden = true; };
// kolom ketik + saran (pengganti kotak-kotak pilihan toko/jenis)
function isiChips(wadah, list, tipe) {
  wadah.classList.add('ac');
  let inp = wadah.querySelector('input'), sg = wadah.querySelector('.sg');
  if (!inp) {
    inp = h('input', {type: 'text', placeholder: tipe === 'toko' ? 'Ketik Nama Toko' : 'Ketik Jenis', autocomplete: 'off', 'aria-label': tipe === 'toko' ? 'Toko' : 'Jenis'});
    sg = h('div', {cls: 'sg', hidden: ''}); isi(wadah, inp, sg);
    const pilih = v => { inp.value = v; wadah.dataset.v = v; sg.hidden = true; };
    const saran = () => {
      const q = inp.value.trim().toUpperCase(), L = wadah._list || [], U = x => String(x).toUpperCase(), sama = L.find(x => U(x) === q);
      wadah.dataset.v = sama || '';
      if (!q) { sg.hidden = true; return; }
      const m = L.filter(x => U(x).includes(q)).sort((a, b) => U(a).indexOf(q) - U(b).indexOf(q)).slice(0, 6);
      const el = m.map(x => { const k = U(x).indexOf(q); return h('button', {type: 'button', onclick: () => pilih(x)}, x.slice(0, k), h('b', {}, x.slice(k, k + q.length)), x.slice(k + q.length)); });
      if (!sama) el.push(h('button', {type: 'button', cls: 'baru', onclick: async () => { sg.hidden = true; await ubahMaster(tipe, q, false); const b = (wadah._list || []).find(x => String(x).toUpperCase() === q); if (b) pilih(b); }}, '+ Tambah "' + q + '" Sebagai Baru'));
      isi(sg, el); sg.hidden = false;
    };
    inp.addEventListener('input', saran);
    inp.addEventListener('focus', () => inp.select());
    inp.addEventListener('blur', () => setTimeout(() => { sg.hidden = true; }, 200));
  }
  wadah._list = list;
  if (wadah.dataset.v && !list.includes(wadah.dataset.v)) { wadah.dataset.v = ''; inp.value = ''; }
}
async function ubahMaster(tipe, nama, hapus) {
  kartu(hapus ? 'Sedang Menghapus…' : 'Sedang Menambah…');
  const r = await api('kelolaMaster', {tipe, nama, hapus}, (hapus ? 'Hapus ' : 'Tambah ') + tipe);
  if (r.ok) { S.master = r.data; LS.set('master', r.data); tampilMaster(); kartuSelesai(true, hapus ? 'Sudah Dihapus' : 'Sudah Ditambah'); }
  else kartuSelesai(false, r.pesan);
}
function tampilMaster() {
  isiChips($('#krToko'), S.master.toko, 'toko'); isiChips($('#pgToko'), S.master.toko, 'toko'); isiChips($('#pgJenis'), S.master.jenis, 'jenis');
  const kelola = (w, list, tipe) => isi(w, list.map(n => h('button', {cls: 'x', onclick: async () => { if (await tanya('Hapus ' + n + '?', 'Catatan lama tidak ikut terhapus.', {ok: 'Hapus'})) ubahMaster(tipe, n, true); }}, n, h('i', {}, '✕'))));
  kelola($('#setToko'), S.master.toko, 'toko'); kelola($('#setJenis'), S.master.jenis, 'jenis');
}
chipsPilih($('#krUkuran'));
chipsPilih($('#krArah'), v => { $('#krTokoBox').hidden = v === 'masuk'; });

