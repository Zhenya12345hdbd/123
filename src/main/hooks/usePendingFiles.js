import { useState } from 'react';

const ALLOWED_EXTENSIONS = [
  'jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'bmp',
  'mp4', 'webm', 'mov', 'avi', 'mkv',
  'mp3', 'wav', 'ogg', 'm4a', 'aac', 'opus',
  'pdf', 'txt', 'csv', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
  'zip', 'rar', '7z', 'tar', 'gz',
];

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 МБ

export function usePendingFiles(onError) {
  const [pendingFiles, setPendingFiles] = useState([]);

  const handleImageSelect = (e) => {
    const files = Array.from(e.target?.files || []);
    if (!files.length) return;

    const validFiles = [];
    const errors = [];

    for (const file of files) {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';

      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        errors.push(`Файл "${file.name}" имеет запрещённый формат (.${ext})`);
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        errors.push(`Файл "${file.name}" превышает лимит 100 МБ`);
        continue;
      }

      validFiles.push(file);
    }

    if (errors.length > 0) {
      const msg = errors.join('\n');
      if (onError) {
        onError(msg);
      } else {
        alert(msg);
      }
    }

    if (validFiles.length > 0) {
      setPendingFiles((prev) => [...prev, ...validFiles]);
    }

    if (e.target && 'value' in e.target) {
      e.target.value = '';
    }
  };

  const handleImageCancel = () => setPendingFiles([]);

  const handleRemoveSingleFile = (index) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const clear = () => setPendingFiles([]);

  return {
    pendingFiles,
    handleImageSelect,
    handleImageCancel,
    handleRemoveSingleFile,
    clear,
  };
}
