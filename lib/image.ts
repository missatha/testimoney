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

/** Simple measurable look of an image: mean brightness, contrast (luma std), and colorfulness (Hasler–Süsstrunk), all 0–1. */
export function analyzeImage(dataUrl: string): Promise<{ brightness: number; contrast: number; colorfulness: number } | undefined> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(undefined);
    img.onload = () => {
      const N = 64;
      const c = document.createElement('canvas');
      c.width = N;
      c.height = N;
      const ctx = c.getContext('2d');
      if (!ctx) return resolve(undefined);
      ctx.drawImage(img, 0, 0, N, N);
      const d = ctx.getImageData(0, 0, N, N).data;
      let sum = 0;
      let sq = 0;
      const rg: number[] = [];
      const yb: number[] = [];
      for (let i = 0; i < d.length; i += 4) {
        const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
        const y = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        sum += y;
        sq += y * y;
        rg.push(r - g);
        yb.push(0.5 * (r + g) - b);
      }
      const n = d.length / 4;
      const mean = sum / n;
      const std = Math.sqrt(Math.max(0, sq / n - mean * mean));
      const ms = (a: number[]) => {
        const m = a.reduce((x, y) => x + y, 0) / a.length;
        const s = Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length);
        return [m, s];
      };
      const [mrg, srg] = ms(rg);
      const [myb, syb] = ms(yb);
      const colorful = Math.sqrt(srg ** 2 + syb ** 2) + 0.3 * Math.sqrt(mrg ** 2 + myb ** 2);
      resolve({ brightness: mean, contrast: Math.min(1, std / 0.35), colorfulness: Math.min(1, colorful / 110) });
    };
    img.src = dataUrl;
  });
}
