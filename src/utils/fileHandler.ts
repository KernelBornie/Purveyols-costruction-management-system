import { UploadedFile } from '../types';

/**
 * Robust utility for downloading files preserving their original format, metadata, and integrity.
 * Bypasses iframe restrictions by fetching the binary blob first, extracting headers,
 * and triggering a secure local download stream.
 */
export async function downloadFile(fileIdOrUrl: string, fallbackName?: string) {
  try {
    let url = '';
    let fileId = fileIdOrUrl;
    if (fileIdOrUrl.startsWith('file-') || !fileIdOrUrl.includes('/')) {
      url = `/api/download/${fileIdOrUrl}`;
    } else {
      url = fileIdOrUrl;
      if (fileIdOrUrl.includes('/api/download/')) {
        fileId = fileIdOrUrl.split('/').pop() || '';
      }
    }

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Server returned HTTP ${response.status}: ${response.statusText}`);
    }

    const blob = await response.blob();
    
    // Attempt to extract original filename from Content-Disposition header
    let filename = fallbackName || 'download';
    const contentDisposition = response.headers.get('content-disposition');
    if (contentDisposition) {
      const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
      const matches = filenameRegex.exec(contentDisposition);
      if (matches != null && matches[1]) {
        filename = decodeURIComponent(matches[1].replace(/['"]/g, ''));
      }
    }

    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    
    document.body.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);

    // Track download in central audit trail for legal compliance
    const savedUserJson = localStorage.getItem('purveyols_user');
    if (savedUserJson) {
      try {
        const user = JSON.parse(savedUserJson);
        await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetType: 'document',
            targetId: fileId,
            action: 'download',
            details: `Downloaded physical document copy: ${filename}.`,
            user: user
          })
        });
      } catch (e) {
        console.error('Audit download log failed:', e);
      }
    }
  } catch (error) {
    console.error('Download utility failed to fetch or save file:', error);
    // Fallback: If fetch fails, try standard direct download link as last resort
    const link = document.createElement('a');
    link.href = fileIdOrUrl.startsWith('file-') || !fileIdOrUrl.includes('/')
      ? `/api/download/${fileIdOrUrl}`
      : fileIdOrUrl;
    link.setAttribute('download', fallbackName || 'download');
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

/**
 * Generic upload utility supporting any MIME-type.
 * Converts the file into a base64 payload to preserve file integrity,
 * posts it to the unified upload API, and returns the uploaded file metadata.
 */
export async function uploadFile(file: File): Promise<UploadedFile> {
  return new Promise((resolve, reject) => {
    const extension = file.name.split('.').pop() || '';
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      try {
        const base64String = (reader.result as string).split(',')[1];
        const response = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: file.name,
            mimeType: file.type || 'application/octet-stream',
            extension: extension.toLowerCase(),
            base64: base64String
          })
        });

        if (!response.ok) {
          throw new Error(`Upload rejected with status ${response.status}`);
        }

        const uploadedMeta: UploadedFile = await response.json();

        // Track upload in central audit trail for legal compliance
        const savedUserJson = localStorage.getItem('purveyols_user');
        if (savedUserJson) {
          try {
            const user = JSON.parse(savedUserJson);
            await fetch('/api/audit', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                targetType: 'document',
                targetId: uploadedMeta.id,
                action: 'upload',
                details: `Uploaded and certified physical compliance document: ${file.name} (${uploadedMeta.size} bytes).`,
                user: user
              })
            });
          } catch (e) {
            console.error('Audit upload log failed:', e);
          }
        }

        resolve(uploadedMeta);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => {
      reject(err);
    };
  });
}
