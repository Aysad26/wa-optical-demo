import {assemblyCompression, ASSEMBLY_PITCH_RATIO} from './assembly-motion.js';

// As in tileMark ("Cut Tiles" off), each square sees the complete source
// compressed around the square's centre. Crop in destination space and map
// that rectangle back to the source: no duplicated DOM or per-tile clipping.
export function paintImageGrid(g, image, width, height, progress) {
  const sourceWidth = image.naturalWidth || image.width;
  const sourceHeight = image.naturalHeight || image.height;
  if (!(width > 0 && height > 0 && sourceWidth > 0 && sourceHeight > 0)) return;

  const halfWidth = width / 2, halfHeight = height / 2;
  const cover = Math.max(width / sourceWidth, height / sourceHeight);
  const imageWidth = sourceWidth * cover, imageHeight = sourceHeight * cover;

  // An assembled frame is exactly centered object-fit: cover.
  if (progress >= 1) {
    g.drawImage(image, halfWidth - imageWidth / 2, halfHeight - imageHeight / 2, imageWidth, imageHeight);
    return;
  }

  const pitch = imageWidth * ASSEMBLY_PITCH_RATIO;
  const compression = assemblyCompression(Math.max(0, progress));
  const scale = cover * compression;
  const scaledWidth = sourceWidth * scale, scaledHeight = sourceHeight * scale;
  const cols = Math.ceil(halfWidth / pitch + .5);
  const rows = Math.ceil(halfHeight / pitch + .5);
  const halfPitch = pitch / 2;
  for (let j = -rows; j <= rows; j++) {
    const cy = j * pitch;
    const inkTop = cy * (1 - compression) - scaledHeight / 2;
    const y0 = Math.max(-halfHeight, cy - halfPitch, inkTop);
    const y1 = Math.min(halfHeight, cy + halfPitch, inkTop + scaledHeight);
    if (!(y1 > y0)) continue;
    const srcY = (y0 - inkTop) / scale;
    const srcH = (y1 - y0) / scale;

    for (let i = -cols; i <= cols; i++) {
      const cx = i * pitch;
      const inkLeft = cx * (1 - compression) - scaledWidth / 2;
      const x0 = Math.max(-halfWidth, cx - halfPitch, inkLeft);
      const x1 = Math.min(halfWidth, cx + halfPitch, inkLeft + scaledWidth);
      if (!(x1 > x0)) continue;
      g.drawImage(image, (x0 - inkLeft) / scale, srcY, (x1 - x0) / scale, srcH,
        x0 + halfWidth, y0 + halfHeight, x1 - x0, y1 - y0);
    }
  }
}
