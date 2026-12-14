// Genera los iconos de marca de la PWA y el avatar del autor desde los JPEG
// originales (2048x2048) usando jpeg-js + un codificador PNG propio.
// Uso: node scripts/generate-brand-images.mjs
// Entradas (raíz del repo, NO se publican): assets-emblema.jpeg, assets-avatar.jpeg
import { deflateSync } from 'node:zlib';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import jpeg from 'jpeg-js';

// ----- Codificador PNG (RGBA, 8 bits) -----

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
    raw[rowStart] = 0;
    pixels.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ----- Decodificación y reescalado (muestreo por cajas) -----

function decodeJpeg(path) {
  const raw = jpeg.decode(readFileSync(path), { useTArray: true, formatAsRGBA: true });
  return { width: raw.width, height: raw.height, data: Buffer.from(raw.data) };
}

function resizeRGBA(source, srcWidth, srcHeight, dstWidth, dstHeight) {
  const out = Buffer.alloc(dstWidth * dstHeight * 4);
  const scaleX = srcWidth / dstWidth;
  const scaleY = srcHeight / dstHeight;
  for (let dy = 0; dy < dstHeight; dy++) {
    const sy0 = Math.floor(dy * scaleY);
    const sy1 = Math.max(sy0 + 1, Math.floor((dy + 1) * scaleY));
    for (let dx = 0; dx < dstWidth; dx++) {
      const sx0 = Math.floor(dx * scaleX);
      const sx1 = Math.max(sx0 + 1, Math.floor((dx + 1) * scaleX));
      let r = 0, g = 0, b = 0, a = 0, count = 0;
      for (let sy = sy0; sy < sy1 && sy < srcHeight; sy++) {
        for (let sx = sx0; sx < sx1 && sx < srcWidth; sx++) {
          const offset = (sy * srcWidth + sx) * 4;
          r += source[offset];
          g += source[offset + 1];
          b += source[offset + 2];
          a += source[offset + 3];
          count++;
        }
      }
      const offset = (dy * dstWidth + dx) * 4;
      out[offset] = Math.round(r / count);
      out[offset + 1] = Math.round(g / count);
      out[offset + 2] = Math.round(b / count);
      out[offset + 3] = Math.round(a / count);
    }
  }
  return out;
}

// ----- Iconos de marca (emblema) -----

const emblem = decodeJpeg('assets-emblema.jpeg');
mkdirSync('public/icons', { recursive: true });
for (const size of [512, 192, 180, 48]) {
  const resized = resizeRGBA(emblem.data, emblem.width, emblem.height, size, size);
  const target =
    size === 48 ? 'public/favicon.png'
    : size === 180 ? 'public/icons/icon-180.png'
    : `public/icons/icon-${size}.png`;
  writeFileSync(target, encodePng(size, size, resized));
  console.log(`${target} (${size}x${size})`);
}

// ----- Avatar del autor (JPEG reescalado, calidad 82) -----

const avatar = decodeJpeg('assets-avatar.jpeg');
mkdirSync('public/avatars', { recursive: true });
const avatarSmall = resizeRGBA(avatar.data, avatar.width, avatar.height, 480, 480);
writeFileSync(
  'public/avatars/jose-rosales.jpg',
  jpeg.encode({ data: avatarSmall, width: 480, height: 480 }, 82).data,
);
console.log('public/avatars/jose-rosales.jpg (480x480, JPEG q82)');
