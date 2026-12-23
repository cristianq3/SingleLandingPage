import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import sharp from 'sharp';

const SRC_DIR = path.resolve('social-media/reels-mp4');
const OUT_DIR = path.resolve('public/media');

const ITEMS = [
  {
    mp4: 'reel-01-whatsapp-ia-domingo.mp4',
    poster: 'reel-01-poster.png',
    out: 'hero-whatsapp-ia',
  },
  {
    mp4: 'reel-03-crm-presupuestos-olvidados.mp4',
    poster: 'reel-03-crm-presupuestos-olvidados-poster.png',
    out: 'demo-crm',
  },
  {
    mp4: 'reel-04-comment-to-dm-instagram.mp4',
    poster: 'reel-04-comment-to-dm-instagram-poster.png',
    out: 'demo-instagram',
  },
  {
    mp4: 'reel-02-caos-vs-automatizacion-arca.mp4',
    poster: 'reel-02-caos-vs-automatizacion-arca-poster.png',
    out: 'demo-automatizacion',
  },
];

const CRF = process.env.DEMO_CRF || '30';

if (!ffmpegPath) {
  throw new Error('ffmpeg-static binary path not found.');
}

fs.mkdirSync(OUT_DIR, { recursive: true });

for (const item of ITEMS) {
  const srcVideo = path.join(SRC_DIR, item.mp4);
  const srcPoster = path.join(SRC_DIR, item.poster);
  const outVideo = path.join(OUT_DIR, `${item.out}.mp4`);
  const outPoster = path.join(OUT_DIR, `${item.out}.webp`);

  console.log(`Encoding ${item.out}.mp4 (crf=${CRF})...`);
  execFileSync(
    ffmpegPath,
    [
      '-y',
      '-i', srcVideo,
      '-vf', 'scale=540:-2',
      '-an',
      '-c:v', 'libx264',
      '-crf', CRF,
      '-preset', 'slow',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      outVideo,
    ],
    { stdio: 'pipe' }
  );

  await sharp(srcPoster).resize(540).webp({ quality: 75 }).toFile(outPoster);

  const vSize = fs.statSync(outVideo).size;
  const pSize = fs.statSync(outPoster).size;
  console.log(
    `  -> ${item.out}.mp4: ${(vSize / 1024 / 1024).toFixed(2)} MB | ${item.out}.webp: ${(pSize / 1024).toFixed(1)} KB`
  );
}

console.log('Done generating web demos in public/media/');
