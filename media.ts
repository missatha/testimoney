/**
 * Olah file konten di browser sebelum dikirim ke AI:
 * - Foto / gambar pamflet: diperkecil ke 640 px (JPEG).
 * - PDF pamflet: halaman pertama dirender jadi gambar (pdf.js lokal).
 * - Video: diambil 6 potongan gambar merata dari awal sampai akhir (maks 60 detik dianalisis).
 */
import { tr } from './lang';
import { analyzeImage, resizeImage } from './image';
import type { ContentVersion } from './types';

// pdf.js 3.11.174 disimpan lokal di public/vendor supaya tetap jalan tanpa internet saat demo.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
const PDFJS = `${BASE}/vendor/pdf.min.js`;
const PDFJS_WORKER = `${BASE}/vendor/pdf.worker.min.js`;

type MediaPatch = Pick<ContentVersion, 'kind' | 'image' | 'frames' | 'durationSec' | 'fileName' | 'look'>;

export async function processFile(file: File): Promise<MediaPatch> {
  const patch = await readFile(file);
  return { ...patch, look: patch.image ? await analyzeImage(patch.image) : undefined };
}

async function readFile(file: File): Promise<MediaPatch> {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    const image = await renderPdf(file);
    return { kind: 'poster', image, frames: undefined, durationSec: undefined, fileName: file.name };
  }
  if (file.type.startsWith('video/')) {
    const { frames, duration } = await extractFrames(file, 6);
    return { kind: 'video', image: frames[0], frames, durationSec: duration, fileName: file.name };
  }
  if (file.type.startsWith('image/')) {
    const image = await resizeImage(file);
    return { kind: 'photo', image, frames: undefined, durationSec: undefined, fileName: file.name };
  }
  throw new Error(tr('Format not supported yet. Use a photo (JPG/PNG), PDF, or video (MP4/MOV).', 'Format belum didukung. Pakai foto (JPG/PNG), PDF, atau video (MP4/MOV).'));
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(tr('Failed to load the PDF reader.', 'Gagal memuat pembaca PDF.')));
    document.head.appendChild(s);
  });
}

interface PdfJs {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (src: { data: ArrayBuffer }) => {
    promise: Promise<{
      getPage: (n: number) => Promise<{
        getViewport: (o: { scale: number }) => { width: number; height: number };
        render: (o: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void> };
      }>;
    }>;
  };
}

async function renderPdf(file: File): Promise<string> {
  await loadScript(PDFJS);
  const lib = (window as unknown as { pdfjsLib: PdfJs }).pdfjsLib;
  lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  const doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
  const page = await doc.getPage(1);
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(2, 900 / Math.max(base.width, base.height));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport }).promise;
  return canvas.toDataURL('image/jpeg', 0.82);
}

function extractFrames(file: File, count: number): Promise<{ frames: string[]; duration: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = url;
    const frames: string[] = [];
    const canvas = document.createElement('canvas');
    let times: number[] = [];
    let i = 0;

    const fail = (msg: string) => {
      URL.revokeObjectURL(url);
      reject(new Error(msg));
    };
    video.onerror = () => fail(tr("The browser can't read this video. Try MP4 (H.264).", 'Video tidak bisa dibaca browser. Coba format MP4 (H.264).'));
    video.onloadedmetadata = () => {
      const d = Math.min(video.duration || 0, 60);
      if (!d || !isFinite(d)) return fail(tr("Couldn't read the video duration.", 'Durasi video tidak terbaca.'));
      // Frame pertama di 0,3 detik (kesan pertama), sisanya merata.
      times = Array.from({ length: count }, (_, k) => (k === 0 ? Math.min(0.3, d / 10) : (d * k) / count));
      const scale = Math.min(1, 480 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      video.currentTime = times[0];
    };
    video.onseeked = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return fail(tr('Canvas not available.', 'Canvas tidak tersedia.'));
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      frames.push(canvas.toDataURL('image/jpeg', 0.78));
      i++;
      if (i < times.length) video.currentTime = times[i];
      else {
        URL.revokeObjectURL(url);
        resolve({ frames, duration: video.duration });
      }
    };
  });
}
