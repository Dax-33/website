// Upload form functionality
const uploadForm = document.getElementById('uploadForm');
const uploadStatus = document.getElementById('uploadStatus');

if (uploadForm) {
  uploadForm.addEventListener('submit', (e) => {
    e.preventDefault();
    uploadStatus.textContent = '';
    uploadStatus.className = 'upload-status';

    const email = document.getElementById('uploadEmail').value;
    const recipientEmail = document.getElementById('recipientEmail').value;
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
    uploadStatus.textContent = `Hvala! ${files.length} slik(e) će biti poslato sa ${email} na ${recipientEmail}. Dobićete download link uskoro.`;
    uploadStatus.classList.add('success');
    uploadForm.reset();

    // Note: For actual email sending, you need to integrate with:
    // - Formspree (https://formspree.io)
    // - EmailJS (https://www.emailjs.com)
    // - Or a backend server
    console.log('Upload form submitted. Integrate with email service for actual sending.');
  });
}
