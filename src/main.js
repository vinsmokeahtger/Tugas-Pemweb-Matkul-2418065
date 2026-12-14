const API = 'https://dummyjson.com/products';
const KURS = 16000; // estimasi USD -> IDR
const app = document.getElementById('app');

let cars = [];
let state = { q: '', sort: 'default' };

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Data tambahan (tahun, km, dll) dibuat tetap/deterministik dari id, karena API tidak menyediakannya.
const pick = (arr, id, salt) => arr[(id * 7 + salt * 13) % arr.length];
function enrich(p) {
  return {
    ...p,
    tahun: 2015 + ((p.id * 3) % 10),
    km: 8000 + Math.round(((p.id * 7919) % 90000) / 1000) * 1000,
    transmisi: pick(['Automatic', 'Manual'], p.id, 1),
    bbm: pick(['Bensin', 'Diesel', 'Hybrid'], p.id, 2),
    kota: pick(['Yogyakarta', 'Jakarta', 'Bandung', 'Surabaya', 'Semarang'], p.id, 3),
    hargaIdr: Math.round(p.price * KURS),
  };
}

const rupiah = (n) => `Rp ${Math.round(n / 1e6).toLocaleString('id-ID')} jt`;
const rupiahFull = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

async function loadCars() {
  if (cars.length) return cars;
  const res = await fetch(`${API}/category/vehicle?limit=0`);
  if (!res.ok) throw new Error('Gagal memuat data');
  const data = await res.json();
  cars = data.products.map(enrich);
  return cars;
}

/* ---------- Halaman daftar + pencarian ---------- */
function filtered() {
  const q = state.q.trim().toLowerCase();
  let list = cars.filter((c) =>
    [c.title, c.brand, c.description, c.kota].some((v) => (v || '').toLowerCase().includes(q))
  );
  if (state.sort === 'murah') list.sort((a, b) => a.hargaIdr - b.hargaIdr);
  if (state.sort === 'mahal') list.sort((a, b) => b.hargaIdr - a.hargaIdr);
  if (state.sort === 'baru') list.sort((a, b) => b.tahun - a.tahun);
  return list;
}

function cardHTML(c) {
  return `
    <a class="card" href="#/mobil/${c.id}">
      <img src="${esc(c.thumbnail)}" alt="${esc(c.title)}" loading="lazy" />
      <div class="card-body">
        <h3>${esc(c.title)}</h3>
        <p class="price">${rupiah(c.hargaIdr)}</p>
        <p class="meta">${c.tahun} · ${c.km.toLocaleString('id-ID')} km · ${esc(c.transmisi)}</p>
        <p class="meta">📍 ${esc(c.kota)}</p>
      </div>
    </a>`;
}

function renderGrid() {
  const list = filtered();
  document.getElementById('count').textContent = `${list.length} mobil ditemukan`;
  document.getElementById('grid').innerHTML = list.length
    ? list.map(cardHTML).join('')
    : '<p class="empty">Mobil tidak ditemukan. Coba kata kunci lain.</p>';
}

async function renderList() {
  app.innerHTML = `
    <section class="hero">
      <h1>Temukan mobil bekas impianmu</h1>
      <p>Jual beli mobil bekas berkualitas, harga transparan.</p>
      <div class="toolbar">
        <input id="search" type="search" placeholder="Cari mobil, merek, atau kota..." value="${esc(state.q)}" />
        <select id="sort">
          <option value="default">Urutkan</option>
          <option value="murah">Harga termurah</option>
          <option value="mahal">Harga termahal</option>
          <option value="baru">Tahun terbaru</option>
        </select>
      </div>
    </section>
    <section class="container">
      <p id="count" class="count"></p>
      <div id="grid" class="grid"><p class="empty">Memuat data...</p></div>
    </section>`;
  document.getElementById('sort').value = state.sort;

  try {
    await loadCars();
  } catch (e) {
    document.getElementById('grid').innerHTML = `<p class="empty">⚠️ ${esc(e.message)}. Periksa koneksi internet.</p>`;
    return;
  }
  renderGrid();
  document.getElementById('search').addEventListener('input', (e) => { state.q = e.target.value; renderGrid(); });
  document.getElementById('sort').addEventListener('change', (e) => { state.sort = e.target.value; renderGrid(); });
}

/* ---------- Halaman detail ---------- */
async function renderDetail(id) {
  app.innerHTML = '<section class="container"><p class="empty">Memuat detail...</p></section>';
  let c = cars.find((x) => x.id === Number(id));
  try {
    if (!c) {
      const res = await fetch(`${API}/${id}`);
      if (!res.ok) throw new Error('Mobil tidak ditemukan');
      c = enrich(await res.json());
    } else {
      // ambil detail lengkap (ulasan, dimensi, dll)
      const res = await fetch(`${API}/${id}`);
      if (res.ok) c = enrich(await res.json());
    }
  } catch (e) {
    app.innerHTML = `<section class="container"><a class="back" href="#/">← Kembali</a><p class="empty">⚠️ ${esc(e.message)}</p></section>`;
    return;
  }

  const imgs = (c.images?.length ? c.images : [c.thumbnail]);
  const wa = `https://wa.me/?text=${encodeURIComponent(`Halo, saya tertarik dengan ${c.title} (${c.tahun}) di OtoBekas.`)}`;
  const reviews = (c.reviews || [])
    .map((r) => `<li><strong>${esc(r.reviewerName)}</strong> · ${'★'.repeat(r.rating)}<br>${esc(r.comment)}</li>`)
    .join('');

  app.innerHTML = `
    <section class="container detail">
      <a class="back" href="#/">← Kembali ke daftar</a>
      <div class="detail-grid">
        <div class="gallery">
          <img id="main-img" src="${esc(imgs[0])}" alt="${esc(c.title)}" />
          <div class="thumbs">${imgs.map((u) => `<img src="${esc(u)}" alt="" />`).join('')}</div>
        </div>
        <div class="info">
          <h1>${esc(c.title)}</h1>
          <p class="price big">${rupiahFull(c.hargaIdr)}</p>
          <p class="meta">≈ US$ ${c.price.toLocaleString('en-US')} · Rating ⭐ ${c.rating}</p>
          <table class="specs">
            <tr><th>Merek</th><td>${esc(c.brand || '-')}</td></tr>
            <tr><th>Tahun</th><td>${c.tahun}</td></tr>
            <tr><th>Kilometer</th><td>${c.km.toLocaleString('id-ID')} km</td></tr>
            <tr><th>Transmisi</th><td>${esc(c.transmisi)}</td></tr>
            <tr><th>Bahan bakar</th><td>${esc(c.bbm)}</td></tr>
            <tr><th>Lokasi</th><td>${esc(c.kota)}</td></tr>
            <tr><th>Stok</th><td>${esc(c.availabilityStatus || '-')}</td></tr>
            <tr><th>Garansi</th><td>${esc(c.warrantyInformation || '-')}</td></tr>
          </table>
          <p class="desc">${esc(c.description)}</p>
          <a class="btn" href="${wa}" target="_blank" rel="noopener">💬 Hubungi Penjual</a>
        </div>
      </div>
      ${reviews ? `<h2>Ulasan Pembeli</h2><ul class="reviews">${reviews}</ul>` : ''}
    </section>`;

  document.querySelectorAll('.thumbs img').forEach((t) =>
    t.addEventListener('click', () => (document.getElementById('main-img').src = t.src))
  );
  window.scrollTo(0, 0);
}

/* ---------- Router (hash) ---------- */
function router() {
  const m = location.hash.match(/^#\/mobil\/(\d+)/);
  m ? renderDetail(m[1]) : renderList();
}
window.addEventListener('hashchange', router);
router();
