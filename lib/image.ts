/** Perkecil foto di browser (maks 640 px, JPEG) supaya hemat token dan cepat dikirim ke AI. */
import { tr } from './lang';
export function resizeImage(file: File, max = 640, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(tr('Failed to read the file', 'Gagal membaca file')));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error(tr('Not a valid image file', 'File bukan gambar yang valid')));
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error(tr('Canvas not available', 'Canvas tidak tersedia')));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
