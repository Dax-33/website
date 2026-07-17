const STORAGE_KEY = 'iggy_downloads_data';

function getData() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      return DOWNLOADS_DATA;
    }
  }
  return DOWNLOADS_DATA;
}

const accessGate = document.getElementById('accessGate');
const albumView = document.getElementById('albumView');
const accessForm = document.getElementById('accessForm');
const accessError = document.getElementById('accessError');
const albumTitle = document.getElementById('albumTitle');
const albumMeta = document.getElementById('albumMeta');
const downloadGrid = document.getElementById('downloadGrid');
const downloadAllBtn = document.getElementById('downloadAllBtn');
const logoutBtn = document.getElementById('logoutBtn');

let currentAlbum = null;

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[čć]/g, 'c')
    .replace(/[šś]/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'dj')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function findAlbumByPassword(password) {
  const data = getData();
  return data.albums.find(a => a.password === password.trim());
}

function showAlbum(album) {
  currentAlbum = album;
  accessGate.classList.add('hidden');
  albumView.classList.remove('hidden');

  albumTitle.textContent = album.title;
  albumMeta.textContent = `${album.images.length} fotografija`;

  downloadGrid.innerHTML = '';

  if (album.images.length === 0) {
    downloadGrid.innerHTML = '<p class="access-desc">Album je prazan. Fotografije još nisu dodate.</p>';
    return;
  }

  album.images.forEach(img => {
    const item = document.createElement('div');
    item.className = 'download-item';
    item.innerHTML = `
      <div class="download-thumb">
        <img src="${img.file}" alt="${img.name}" loading="lazy" onerror="this.parentElement.innerHTML='<div style=\\'display:flex;align-items:center;justify-content:center;height:100%;color:#888;font-size:0.8rem;padding:16px;text-align:center\\'>Slika nije pronađena</div>'">
      </div>
      <div class="download-info">
        <span class="download-name">${img.name}</span>
        <a href="${img.file}" download="${img.name}" class="download-btn">Preuzmi</a>
      </div>
    `;
    downloadGrid.appendChild(item);
  });
}

accessForm.addEventListener('submit', (e) => {
  e.preventDefault();
  accessError.textContent = '';

  const code = document.getElementById('accessCode').value;
  const album = findAlbumByPassword(code);

  if (album) {
    sessionStorage.setItem('iggy_album_access', code);
    showAlbum(album);
  } else {
    accessError.textContent = 'Pogrešan pristupni kod. Proverite i pokušajte ponovo.';
  }
});

logoutBtn.addEventListener('click', () => {
  sessionStorage.removeItem('iggy_album_access');
  currentAlbum = null;
  albumView.classList.add('hidden');
  accessGate.classList.remove('hidden');
  accessForm.reset();
});

downloadAllBtn.addEventListener('click', async () => {
  if (!currentAlbum || currentAlbum.images.length === 0) return;

  downloadAllBtn.textContent = 'Priprema...';
  downloadAllBtn.disabled = true;

  try {
    const zip = new JSZip();
    const folder = zip.folder(slugify(currentAlbum.title) || 'album');

    for (const img of currentAlbum.images) {
      try {
        const response = await fetch(img.file);
        if (response.ok) {
          const blob = await response.blob();
          folder.file(img.name, blob);
        }
      } catch {
        // preskoči nedostupne fajlove
      }
    }

    const content = await zip.generateAsync({ type: 'blob' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(content);
    link.download = `${slugify(currentAlbum.title)}-fotografije.zip`;
    link.click();
    URL.revokeObjectURL(link.href);
  } catch {
    alert('Greška pri preuzimanju. Pokušajte pojedinačno.');
  }

  downloadAllBtn.textContent = 'Preuzmi sve';
  downloadAllBtn.disabled = false;
});

// Upload form functionality
const uploadForm = document.getElementById('uploadForm');
const uploadStatus = document.getElementById('uploadStatus');

if (uploadForm) {
  uploadForm.addEventListener('submit', (e) => {
    e.preventDefault();
    uploadStatus.textContent = '';
    uploadStatus.className = 'upload-status';

    const email = document.getElementById('uploadEmail').value;
    const files = document.getElementById('uploadFiles').files;

    if (files.length === 0) {
      uploadStatus.textContent = 'Molim vas izaberite bar jednu sliku.';
      uploadStatus.classList.add('error');
      return;
    }

    // Check file sizes (max 20MB per file, 10GB total)
    const maxFileSize = 20 * 1024 * 1024; // 20MB
    const maxTotalSize = 10 * 1024 * 1024 * 1024; // 10GB
    let totalSize = 0;

    for (let file of files) {
      if (file.size > maxFileSize) {
        uploadStatus.textContent = `Slika "${file.name}" je prevela (maksimum 20MB).`;
        uploadStatus.classList.add('error');
        return;
      }
      totalSize += file.size;
    }

    if (totalSize > maxTotalSize) {
      uploadStatus.textContent = `Ukupna veličina je prevela (maksimum 10GB).`;
      uploadStatus.classList.add('error');
      return;
    }

    // Show success message (note: this requires backend for actual email sending)
    uploadStatus.textContent = `Hvala! ${files.length} slik(e) će biti poslato na ${email}. Dobićete download link uskoro.`;
    uploadStatus.classList.add('success');
    uploadForm.reset();

    // Note: For actual email sending, you need to integrate with:
    // - Formspree (https://formspree.io)
    // - EmailJS (https://www.emailjs.com)
    // - Or a backend server
    console.log('Upload form submitted. Integrate with email service for actual sending.');
  });
}

// Auto-login ako je već uneo kod u sesiji
const savedAccess = sessionStorage.getItem('iggy_album_access');
if (savedAccess) {
  const album = findAlbumByPassword(savedAccess);
  if (album) showAlbum(album);
}
