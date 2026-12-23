// Genera public/og-image.png (1200x630) a partir de og-bg.jpg + logo + titular en trazos.
import opentype from 'opentype.js';
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (f) => {
  const b = readFileSync(join(root, 'scripts', 'fonts', f));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const black = load('Montserrat-Black.ttf');
const bold = load('Montserrat-Bold.ttf');

const W = 1200;
const H = 630;
const renderChars = (font, text, x, y, size, fill) => {
  let cx = x;
  let out = '';
  for (const ch of text) {
    const g = font.charToGlyph(ch);
    const d = g.getPath(cx, y, size).toPathData(1);
    if (d) out += `<path d="${d}" fill="${fill}"/>`;
    cx += (g.advanceWidth / font.unitsPerEm) * size;
  }
  return out;
};

const measureText = (font, text, size) => {
  let width = 0;
  for (const ch of text) {
    width += (font.charToGlyph(ch).advanceWidth / font.unitsPerEm) * size;
  }
  return width;
};

const logo = readFileSync(join(root, 'public', 'brand', 'logo-dark-bg.svg'), 'utf8').replace(
  /width="\d+" height="\d+"/,
  'width="300" height="92"'
);

const highlightText = 'menos trabajo';
const highlightSize = 72;
const highlightW = measureText(black, highlightText, highlightSize);
const boxLeft = 96;
const boxRight = boxLeft + highlightW + 44;

const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#0C0C0C" stop-opacity=".96"/><stop offset=".68" stop-color="#0C0C0C" stop-opacity=".72"/><stop offset="1" stop-color="#0C0C0C" stop-opacity=".22"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  ${renderChars(black, 'Más ventas,', 72, 286, 72, '#FFFFFF')}
  <polygon points="78,396 ${boxLeft + 6},310 ${boxRight + 22},310 ${boxRight - 4},396" fill="#0F33FF"/>
  ${renderChars(black, highlightText, boxLeft + 16, 376, highlightSize, '#FFF498')}
  ${renderChars(black, 'manual.', 72, 472, 72, '#FFFFFF')}
  ${renderChars(bold, 'Webs a Medida  ·  WhatsApp con IA  ·  CRM Propio  ·  Automatización', 74, 550, 22, '#B3BFFF')}
</svg>`;

const bg = await sharp(join(root, 'src', 'assets', 'img', 'og-bg.jpg'))
  .resize(W, H, { fit: 'cover', position: 'right' })
  .toBuffer();
const logoPng = await sharp(Buffer.from(logo), { density: 200 }).resize({ width: 260 }).png().toBuffer();

await sharp(bg)
  .composite([
    { input: Buffer.from(overlay), top: 0, left: 0 },
    { input: logoPng, top: 64, left: 72 },
  ])
  .png()
  .toFile(join(root, 'public', 'og-image.png'));

console.log('og-image.png generado');
