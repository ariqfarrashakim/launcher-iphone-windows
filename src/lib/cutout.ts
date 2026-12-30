/**
 * Lightweight edge flood-fill background remover specifically designed for
 * sticker-style portraits on a uniform pastel/solid background (such as the
 * default family illustration). Runs once at low resolution (max 720px) and
 * caches in memory so it stays ultra-fast on itel City 100 (4 GB RAM).
 * Falls back gracefully to the original image if the background is not uniform.
 */
const cutoutCache = new Map<string, string>();

export function removeUniformBackground(src: string, tolerance = 34): Promise<string> {
  const cached = cutoutCache.get(src);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => resolve(src);
    img.onload = () => {
      try {
        const maxW = 720;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', {willReadFrequently: true});
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        // Sample 4 corners to verify uniform solid backdrop
        const sample = (x: number, y: number) => {
          const idx = (y * w + x) * 4;
          return [data[idx], data[idx + 1], data[idx + 2]];
        };
        const corners = [
          sample(4, 4),
          sample(w - 5, 4),
          sample(4, h - 5),
          sample(w - 5, h - 5),
        ];
        const bgR = Math.round(corners.reduce((s, c) => s + c[0], 0) / 4);
        const bgG = Math.round(corners.reduce((s, c) => s + c[1], 0) / 4);
        const bgB = Math.round(corners.reduce((s, c) => s + c[2], 0) / 4);

        const maxSpread = Math.max(
          ...corners.map(
            (c) => Math.abs(c[0] - bgR) + Math.abs(c[1] - bgG) + Math.abs(c[2] - bgB)
          )
        );
        // If corners differ heavily, this is a photo rather than a solid sticker background
        if (maxSpread > 60) {
          resolve(src);
          return;
        }

        const tolSq = tolerance * tolerance * 3;
        const softTolSq = (tolerance + 18) * (tolerance + 18) * 3;
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const pushIfMatch = (x: number, y: number) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          const pos = y * w + x;
          if (visited[pos]) return;
          const idx = pos * 4;
          const dr = data[idx] - bgR;
          const dg = data[idx + 1] - bgG;
          const db = data[idx + 2] - bgB;
          const distSq = dr * dr + dg * dg + db * db;
          if (distSq <= softTolSq) {
            visited[pos] = 1;
            queue[tail++] = pos;
          }
        };

        // Seed border edges
        for (let x = 0; x < w; x += 1) {
          pushIfMatch(x, 0);
          pushIfMatch(x, h - 1);
        }
        for (let y = 0; y < h; y += 1) {
          pushIfMatch(0, y);
          pushIfMatch(w - 1, y);
        }

        while (head < tail) {
          const pos = queue[head++];
          const idx = pos * 4;
          const dr = data[idx] - bgR;
          const dg = data[idx + 1] - bgG;
          const db = data[idx + 2] - bgB;
          const distSq = dr * dr + dg * dg + db * db;

          if (distSq <= tolSq) {
            data[idx + 3] = 0;
          } else {
            // Feather edge gently to keep sticker rim crisp
            const alphaRatio = (distSq - tolSq) / Math.max(1, softTolSq - tolSq);
            data[idx + 3] = Math.round(data[idx + 3] * Math.min(1, Math.max(0, alphaRatio)));
          }

          const x = pos % w;
          const y = (pos - x) / w;
          if (distSq <= tolSq * 1.15) {
            pushIfMatch(x + 1, y);
            pushIfMatch(x - 1, y);
            pushIfMatch(x, y + 1);
            pushIfMatch(x, y - 1);
          }
        }

        // Only accept cutout if at least 20% and less than 92% was removed
        const ratio = tail / (w * h);
        if (ratio < 0.2 || ratio > 0.92) {
          resolve(src);
          return;
        }

        ctx.putImageData(imageData, 0, 0);
        const resultUrl = canvas.toDataURL('image/png');
        cutoutCache.set(src, resultUrl);
        resolve(resultUrl);
      } catch {
        resolve(src);
      }
    };
    img.src = src;
  });
}
