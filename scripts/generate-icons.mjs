// Genera los iconos PNG de la PWA (192 y 512) sin dependencias externas.
// Uso: node scripts/generate-icons.mjs
// Dibuja: fondo crema redondeado + sol ámbar + anillos índigo (logo de la app).
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}

function crc32(buffer) {
  let crc = -1;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function encodePng(width, height, pixels) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // sin filtro
    pixels.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Anti-aliasing por distancia suavizada.
function smooth(distance) {
  return Math.max(0, Math.min(1, 0.5 - distance));
}

function renderIcon(size) {
  const pixels = Buffer.alloc(size * size * 4);
  const center = size / 2;
  const radius = (fraction) => fraction * center;
  const CREAM = [255, 251, 235];
  const AMBER = [245, 158, 11];
  const INDIGO = [99, 102, 241];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - center;
      const dy = y + 0.5 - center;
      const distance = Math.hypot(dx, dy);
      let [r, g, b] = CREAM;
      // Sol
      const sunAlpha = smooth(distance - radius(0.3));
      if (sunAlpha > 0) {
        r = r * (1 - sunAlpha) + AMBER[0] * sunAlpha;
        g = g * (1 - sunAlpha) + AMBER[1] * sunAlpha;
        b = b * (1 - sunAlpha) + AMBER[2] * sunAlpha;
      }
      // Anillos (trazo fino)
      const ringWidth = Math.max(1, size / 160);
      for (const ringFraction of [0.66, 0.88]) {
        const ringDistance = Math.abs(distance - radius(ringFraction));
        const ringAlpha = smooth(ringDistance - ringWidth / 2) * 0.85;
        if (ringAlpha > 0) {
          r = r * (1 - ringAlpha) + INDIGO[0] * ringAlpha;
          g = g * (1 - ringAlpha) + INDIGO[1] * ringAlpha;
          b = b * (1 - ringAlpha) + INDIGO[2] * ringAlpha;
        }
      }
      const offset = (y * size + x) * 4;
      pixels[offset] = Math.round(r);
      pixels[offset + 1] = Math.round(g);
      pixels[offset + 2] = Math.round(b);
      pixels[offset + 3] = 255;
    }
  }
  return encodePng(size, size, pixels);
}

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-192.png', renderIcon(192));
writeFileSync('public/icons/icon-512.png', renderIcon(512));
console.log('Iconos generados: public/icons/icon-192.png y icon-512.png');
