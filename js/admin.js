const STORAGE_KEY = 'iggy_downloads_data';
const ADMIN_SESSION = 'iggy_admin_logged';

let data = { albums: [] };
let adminPassword = 'studioiggy';

function loadData() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      data = JSON.parse(saved);
    } catch {
      data = structuredClone(DOWNLOADS_DATA);
    }
  } else {
    data = structuredClone(DOWNLOADS_DATA);
  }

  if (typeof ADMIN_PASSWORD !== 'undefined') {
    adminPassword = ADMIN_PASSWORD;
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

  const jsContent = `// Ovaj fajl se automatski ažurira iz admin panela (admin.html)
// Lozinka za admin panel:
const ADMIN_PASSWORD = '${adminPassword}';

const DOWNLOADS_DATA = ${JSON.stringify(data, null, 2)};
`;

  const blob = new Blob([jsContent], { type: 'text/javascript' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'downloads-data.js';
  link.click();
  URL.revokeObjectURL(link.href);

  alert('Sačuvano! Fajl "downloads-data.js" je preuzet — zamenite stari u folderu js/ da bi radilo i na drugim računarima.');
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[čć]/g, 'c')
    .replace(/[šś]/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'dj')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'album';
}

function generateId(title) {
  const base = slugify(title);
  let id = base;
  let i = 1;
  while (data.albums.some(a => a.id === id)) {
    id = `${base}-${i++}`;
  }
  return id;
}

const adminLogin = document.getElementById('adminLogin');
const adminPanel = document.getElementById('adminPanel');
const adminLoginForm = document.getElementById('adminLoginForm');
const adminLoginError = document.getElementById('adminLoginError');
const newAlbumForm = document.getElementById('newAlbumForm');
const albumsList = document.getElementById('albumsList');
const saveDataBtn = document.getElementById('saveDataBtn');
const adminLogoutBtn = document.getElementById('adminLogoutBtn');

function renderAlbums() {
  albumsList.innerHTML = '';

  if (data.albums.length === 0) {
    albumsList.innerHTML = '<p class="admin-hint">Nema albuma. Kreirajte prvi album iznad.</p>';
    return;
  }

  data.albums.forEach((album, albumIndex) => {
    const card = document.createElement('div');
    card.className = 'album-admin-card';

    const imagesHtml = album.images.map((img, imgIndex) => `
      <div class="admin-image-item">
        <img src="${img.file}" alt="${img.name}" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%22100%22><rect fill=%22%23f0ede8%22 width=%22100%22 height=%22100%22/><text x=%2250%22 y=%2255%22 text-anchor=%22middle%22 fill=%22%23888%22 font-size=%2212%22>Nema</text></svg>'">
        <button type="button" data-album="${albumIndex}" data-image="${imgIndex}" title="Obriši">×</button>
      </div>
    `).join('');

    card.innerHTML = `
      <div class="album-admin-header">
        <h3>${album.title}</h3>
        <button class="btn btn--small btn--danger" data-delete-album="${albumIndex}">Obriši album</button>
      </div>
      <div class="album-admin-meta">
        <span>Pristupni kod: <strong>${album.password}</strong></span>
        <span>Fotografija: <strong>${album.images.length}</strong></span>
        <span>Folder: <strong>downloads/${album.id}/</strong></span>
      </div>
      <div class="album-admin-actions">
        <label class="btn btn--small">
          Dodaj slike
          <input type="file" accept="image/*" multiple hidden data-add-images="${albumIndex}">
        </label>
      </div>
      <div class="admin-folder-hint">
        Kopirajte slike u folder <strong>downloads/${album.id}/</strong> na računaru, zatim ih dodajte ovde ili unesite imena fajlova.
      </div>
      ${album.images.length > 0 ? `<div class="admin-images-list">${imagesHtml}</div>` : ''}
    `;

    albumsList.appendChild(card);
  });

  albumsList.querySelectorAll('[data-delete-album]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.deleteAlbum);
      if (confirm(`Obrisati album "${data.albums[idx].title}"?`)) {
        data.albums.splice(idx, 1);
        renderAlbums();
      }
    });
  });

  albumsList.querySelectorAll('[data-add-images]').forEach(input => {
    input.addEventListener('change', (e) => {
      const albumIndex = parseInt(e.target.dataset.addImages);
      const album = data.albums[albumIndex];
      const files = Array.from(e.target.files);

      files.forEach(file => {
        const exists = album.images.some(img => img.name === file.name);
        if (!exists) {
          album.images.push({
            name: file.name,
            file: `downloads/${album.id}/${file.name}`
          });
        }
      });

      renderAlbums();
      e.target.value = '';
    });
  });

  albumsList.querySelectorAll('.admin-image-item button').forEach(btn => {
    btn.addEventListener('click', () => {
      const albumIndex = parseInt(btn.dataset.album);
      const imageIndex = parseInt(btn.dataset.image);
      data.albums[albumIndex].images.splice(imageIndex, 1);
      renderAlbums();
    });
  });
}

function showAdmin() {
  adminLogin.classList.add('hidden');
  adminPanel.classList.remove('hidden');
  renderAlbums();
}

adminLoginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  adminLoginError.textContent = '';

  const pass = document.getElementById('adminPassword').value;
  if (pass === adminPassword) {
    sessionStorage.setItem(ADMIN_SESSION, '1');
    showAdmin();
  } else {
    adminLoginError.textContent = 'Pogrešna admin lozinka.';
  }
});

adminLogoutBtn.addEventListener('click', () => {
  sessionStorage.removeItem(ADMIN_SESSION);
  adminPanel.classList.add('hidden');
  adminLogin.classList.remove('hidden');
  adminLoginForm.reset();
});

newAlbumForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const title = document.getElementById('albumTitle').value.trim();
  const password = document.getElementById('albumPassword').value.trim();

  if (data.albums.some(a => a.password === password)) {
    alert('Ovaj pristupni kod već postoji. Izaberite drugi.');
    return;
  }

  data.albums.push({
    id: generateId(title),
    title,
    password,
    created: new Date().toISOString().split('T')[0],
    images: []
  });

  newAlbumForm.reset();
  renderAlbums();
});

saveDataBtn.addEventListener('click', saveData);

loadData();

if (sessionStorage.getItem(ADMIN_SESSION)) {
  showAdmin();
}
