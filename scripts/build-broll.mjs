import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import sharp from 'sharp';

const ARTIFACT_DIR = 'C:\\Users\\HP\\.gemini\\antigravity\\brain\\e0eba6ce-5a4c-4de3-b9fc-7cc7f6887800';
const SCRATCH_DIR = path.join(ARTIFACT_DIR, 'scratch', 'broll-norm');
const IMG_OUT_DIR = path.resolve('src/assets/img');
const MEDIA_OUT_DIR = path.resolve('public/media');
const CRF = process.env.BROLL_CRF || '27';

if (!ffmpegPath) {
  throw new Error('ffmpeg-static binary path not found.');
}

const SRC = {
  web: path.join(ARTIFACT_DIR, 'svc_web_raw_1798028165318.jpg'),
  ia: path.join(ARTIFACT_DIR, 'svc_ia_raw_1798028161392.jpg'),
  about: path.join(ARTIFACT_DIR, 'about_raw_1798028157151.jpg'),
  keyboard: path.join(ARTIFACT_DIR, 'broll_2_1798028161744.jpg'),
};

for (const [key, filePath] of Object.entries(SRC)) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing source asset "${key}": ${filePath}`);
  }
}

fs.mkdirSync(IMG_OUT_DIR, { recursive: true });
fs.mkdirSync(MEDIA_OUT_DIR, { recursive: true });
fs.mkdirSync(SCRATCH_DIR, { recursive: true });

// 1. Convert 3 editorial photographs to 1200x900 optimized JPEGs
const photoMap = [
  { src: SRC.web, out: 'svc-web.jpg' },
  { src: SRC.ia, out: 'svc-ia.jpg' },
  { src: SRC.about, out: 'about.jpg' },
];

for (const item of photoMap) {
  const dest = path.join(IMG_OUT_DIR, item.out);
  await sharp(item.src)
    .resize(1200, 900, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(dest);
  console.log(`Editorial -> ${item.out} (${(fs.statSync(dest).size / 1024).toFixed(1)} KB)`);
}

// 2. Render minimalist, completely text-free CRM pipeline visual (svc-crm.jpg)
const crmSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900">
  <defs>
    <radialGradient id="bgGlowTop" cx="82%" cy="18%" r="60%">
      <stop offset="0%" stop-color="#0F33FF" stop-opacity="0.28"/>
      <stop offset="55%" stop-color="#0F33FF" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#0B0D12" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="bgGlowBottom" cx="20%" cy="92%" r="55%">
      <stop offset="0%" stop-color="#4A63FF" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#0B0D12" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="activeGlow" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="#0F33FF" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#0F33FF" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="winSurface" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#151924" stop-opacity="0.96"/>
      <stop offset="100%" stop-color="#0E1118" stop-opacity="0.98"/>
    </linearGradient>
    <linearGradient id="cardSurface" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1D2332" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#151A26" stop-opacity="0.92"/>
    </linearGradient>
    <linearGradient id="activeCardSurface" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1E2B57" stop-opacity="0.98"/>
      <stop offset="100%" stop-color="#13192D" stop-opacity="0.98"/>
    </linearGradient>
    <filter id="winShadow" x="-15%" y="-15%" width="130%" height="135%">
      <feDropShadow dx="0" dy="38" stdDeviation="34" flood-color="#000000" flood-opacity="0.72"/>
    </filter>
    <filter id="cardLift" x="-25%" y="-25%" width="150%" height="165%">
      <feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#0F33FF" flood-opacity="0.28"/>
      <feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#000000" flood-opacity="0.55"/>
    </filter>
    <linearGradient id="deskLine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <!-- Architectural dark graphite background -->
  <rect width="1200" height="900" fill="#0B0D12"/>
  <rect width="1200" height="900" fill="url(#bgGlowTop)"/>
  <rect width="1200" height="900" fill="url(#bgGlowBottom)"/>

  <!-- Subtle architectural grid lines -->
  <g stroke="#FFFFFF" stroke-opacity="0.03" stroke-width="1">
    <line x1="0" y1="225" x2="1200" y2="225"/>
    <line x1="0" y1="450" x2="1200" y2="450"/>
    <line x1="0" y1="675" x2="1200" y2="675"/>
    <line x1="300" y1="0" x2="300" y2="900"/>
    <line x1="600" y1="0" x2="600" y2="900"/>
    <line x1="900" y1="0" x2="900" y2="900"/>
  </g>

  <!-- Ambient floor horizon -->
  <rect x="0" y="790" width="1200" height="1" fill="url(#deskLine)"/>

  <!-- Subtle floating window frame -->
  <g filter="url(#winShadow)">
    <rect x="110" y="128" width="980" height="632" rx="28" fill="url(#winSurface)" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="1.2"/>
  </g>

  <!-- Minimal top chrome bar (3 neutral dots only, zero text) -->
  <line x1="110" y1="186" x2="1090" y2="186" stroke="#FFFFFF" stroke-opacity="0.07" stroke-width="1"/>
  <circle cx="152" cy="157" r="6" fill="#FFFFFF" fill-opacity="0.22"/>
  <circle cx="176" cy="157" r="6" fill="#FFFFFF" fill-opacity="0.14"/>
  <circle cx="200" cy="157" r="6" fill="#FFFFFF" fill-opacity="0.09"/>
  <!-- Abstract search/toolbar pill -->
  <rect x="860" y="145" width="186" height="24" rx="12" fill="#FFFFFF" fill-opacity="0.05" stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="1"/>
  <rect x="990" y="151" width="48" height="12" rx="6" fill="#0F33FF" fill-opacity="0.85"/>

  <!-- Column 1 container (New / Cobalt accent) -->
  <rect x="150" y="218" width="280" height="502" rx="20" fill="#FFFFFF" fill-opacity="0.025" stroke="#FFFFFF" stroke-opacity="0.06" stroke-width="1"/>
  <circle cx="180" cy="252" r="5" fill="#4A63FF"/>
  <rect x="196" y="246" width="84" height="12" rx="6" fill="#FFFFFF" fill-opacity="0.28"/>
  <rect x="378" y="244" width="28" height="16" rx="8" fill="#0F33FF" fill-opacity="0.26"/>

  <!-- Column 1 cards (3 abstract translucent cards) -->
  <g>
    <rect x="168" y="284" width="244" height="120" rx="16" fill="url(#cardSurface)" stroke="#FFFFFF" stroke-opacity="0.09" stroke-width="1"/>
    <rect x="188" y="308" width="128" height="11" rx="5.5" fill="#FFFFFF" fill-opacity="0.52"/>
    <rect x="188" y="330" width="182" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.16"/>
    <rect x="188" y="348" width="136" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.10"/>
    <rect x="188" y="376" width="52" height="10" rx="5" fill="#0F33FF"/>
    <circle cx="384" cy="381" r="10" fill="#FFFFFF" fill-opacity="0.12"/>
  </g>
  <g>
    <rect x="168" y="422" width="244" height="120" rx="16" fill="url(#cardSurface)" stroke="#FFFFFF" stroke-opacity="0.09" stroke-width="1"/>
    <rect x="188" y="446" width="154" height="11" rx="5.5" fill="#FFFFFF" fill-opacity="0.46"/>
    <rect x="188" y="468" width="166" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.15"/>
    <rect x="188" y="486" width="108" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.10"/>
    <rect x="188" y="514" width="66" height="10" rx="5" fill="#4A63FF"/>
    <circle cx="384" cy="519" r="10" fill="#FFFFFF" fill-opacity="0.10"/>
  </g>
  <g>
    <rect x="168" y="560" width="244" height="120" rx="16" fill="url(#cardSurface)" stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="1"/>
    <rect x="188" y="584" width="110" height="11" rx="5.5" fill="#FFFFFF" fill-opacity="0.42"/>
    <rect x="188" y="606" width="174" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.14"/>
    <rect x="188" y="624" width="122" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.09"/>
    <rect x="188" y="652" width="44" height="10" rx="5" fill="#0F33FF" fill-opacity="0.75"/>
    <circle cx="384" cy="657" r="10" fill="#FFFFFF" fill-opacity="0.09"/>
  </g>

  <!-- Column 2 container (Active / Spark Yellow accent) -->
  <rect x="460" y="218" width="280" height="502" rx="20" fill="#FFFFFF" fill-opacity="0.025" stroke="#FFFFFF" stroke-opacity="0.06" stroke-width="1"/>
  <circle cx="490" cy="252" r="5" fill="#FFF498"/>
  <rect x="506" y="246" width="96" height="12" rx="6" fill="#FFFFFF" fill-opacity="0.32"/>
  <rect x="688" y="244" width="28" height="16" rx="8" fill="#FFF498" fill-opacity="0.18"/>

  <!-- Soft glow behind active lifted card -->
  <ellipse cx="600" cy="364" rx="165" ry="96" fill="url(#activeGlow)"/>

  <!-- Column 2 lifted active card -->
  <g transform="translate(0, -8) rotate(-1.2 600 360)" filter="url(#cardLift)">
    <rect x="478" y="294" width="244" height="134" rx="18" fill="url(#activeCardSurface)" stroke="#4A63FF" stroke-opacity="0.9" stroke-width="1.5"/>
    <rect x="500" y="320" width="142" height="12" rx="6" fill="#FFFFFF" fill-opacity="0.9"/>
    <rect x="500" y="344" width="186" height="9" rx="4.5" fill="#B3BFFF" fill-opacity="0.45"/>
    <rect x="500" y="364" width="128" height="9" rx="4.5" fill="#B3BFFF" fill-opacity="0.28"/>
    <rect x="500" y="394" width="68" height="11" rx="5.5" fill="#FFF498"/>
    <circle cx="692" cy="399" r="11" fill="#0F33FF"/>
    <circle cx="692" cy="399" r="4" fill="#FFF498"/>
  </g>

  <!-- Column 2 second card -->
  <g>
    <rect x="478" y="454" width="244" height="124" rx="16" fill="url(#cardSurface)" stroke="#FFFFFF" stroke-opacity="0.09" stroke-width="1"/>
    <rect x="498" y="478" width="136" height="11" rx="5.5" fill="#FFFFFF" fill-opacity="0.46"/>
    <rect x="498" y="500" width="170" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.14"/>
    <rect x="498" y="518" width="118" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.10"/>
    <rect x="498" y="546" width="58" height="10" rx="5" fill="#FFF498" fill-opacity="0.8"/>
    <circle cx="694" cy="551" r="10" fill="#FFFFFF" fill-opacity="0.10"/>
  </g>

  <!-- Column 2 subtle drop target slot -->
  <rect x="478" y="598" width="244" height="82" rx="16" fill="none" stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="1.2" stroke-dasharray="6 6"/>

  <!-- Column 3 container (Closed / Emerald accent) -->
  <rect x="770" y="218" width="280" height="502" rx="20" fill="#FFFFFF" fill-opacity="0.025" stroke="#FFFFFF" stroke-opacity="0.06" stroke-width="1"/>
  <circle cx="800" cy="252" r="5" fill="#34D399"/>
  <rect x="816" y="246" width="76" height="12" rx="6" fill="#FFFFFF" fill-opacity="0.28"/>
  <rect x="998" y="244" width="28" height="16" rx="8" fill="#34D399" fill-opacity="0.18"/>

  <!-- Column 3 cards (3 won/completed cards with clean emerald check) -->
  <g>
    <rect x="788" y="284" width="244" height="120" rx="16" fill="url(#cardSurface)" stroke="#34D399" stroke-opacity="0.24" stroke-width="1"/>
    <rect x="808" y="308" width="138" height="11" rx="5.5" fill="#FFFFFF" fill-opacity="0.58"/>
    <rect x="808" y="330" width="168" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.16"/>
    <rect x="808" y="348" width="124" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.10"/>
    <rect x="808" y="376" width="60" height="10" rx="5" fill="#34D399"/>
    <circle cx="1004" cy="381" r="11" fill="#34D399" fill-opacity="0.18"/>
    <path d="M999 381.2l3.4 3.4 6.6-6.8" fill="none" stroke="#34D399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g>
    <rect x="788" y="422" width="244" height="120" rx="16" fill="url(#cardSurface)" stroke="#34D399" stroke-opacity="0.20" stroke-width="1"/>
    <rect x="808" y="446" width="118" height="11" rx="5.5" fill="#FFFFFF" fill-opacity="0.52"/>
    <rect x="808" y="468" width="176" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.15"/>
    <rect x="808" y="486" width="142" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.10"/>
    <rect x="808" y="514" width="48" height="10" rx="5" fill="#34D399" fill-opacity="0.85"/>
    <circle cx="1004" cy="519" r="11" fill="#34D399" fill-opacity="0.18"/>
    <path d="M999 519.2l3.4 3.4 6.6-6.8" fill="none" stroke="#34D399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g>
    <rect x="788" y="560" width="244" height="120" rx="16" fill="url(#cardSurface)" stroke="#34D399" stroke-opacity="0.16" stroke-width="1"/>
    <rect x="808" y="584" width="148" height="11" rx="5.5" fill="#FFFFFF" fill-opacity="0.48"/>
    <rect x="808" y="606" width="158" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.14"/>
    <rect x="808" y="624" width="112" height="8" rx="4" fill="#FFFFFF" fill-opacity="0.09"/>
    <rect x="808" y="652" width="56" height="10" rx="5" fill="#34D399" fill-opacity="0.78"/>
    <circle cx="1004" cy="657" r="11" fill="#34D399" fill-opacity="0.18"/>
    <path d="M999 657.2l3.4 3.4 6.6-6.8" fill="none" stroke="#34D399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`;

const crmOut = path.join(IMG_OUT_DIR, 'svc-crm.jpg');
await sharp(Buffer.from(crmSvg))
  .jpeg({ quality: 90, mozjpeg: true })
  .toFile(crmOut);
console.log(`Editorial -> svc-crm.jpg (${(fs.statSync(crmOut).size / 1024).toFixed(1)} KB)`);

// 3. Normalize 4 real editorial photographs to 1600x900 PNG for smooth Ken Burns B-roll
const scenes = [
  { src: SRC.keyboard, out: 'b1.png' },
  { src: SRC.about, out: 'b2.png' },
  { src: SRC.web, out: 'b3.png' },
  { src: SRC.ia, out: 'b4.png' },
];

const normPaths = [];
for (const s of scenes) {
  const dest = path.join(SCRATCH_DIR, s.out);
  await sharp(s.src).resize(1600, 900, { fit: 'cover', position: 'centre' }).png().toFile(dest);
  normPaths.push(dest);
}

// Poster from scene 1 (hands on keyboard with cobalt/amber glow)
const posterOut = path.join(MEDIA_OUT_DIR, 'studio-broll.webp');
await sharp(normPaths[0]).resize(1280, 720, { fit: 'cover' }).webp({ quality: 78 }).toFile(posterOut);
console.log(`Poster -> studio-broll.webp (${(fs.statSync(posterOut).size / 1024).toFixed(1)} KB)`);

// 4 clips × 3.2s (80 frames @ 25fps), 3 xfade @ 0.6s (offsets 2.6, 5.2, 7.8 -> ~11.0s total)
const videoOut = path.join(MEDIA_OUT_DIR, 'studio-broll.mp4');
console.log(`Encoding studio-broll.mp4 (crf=${CRF})...`);

const filter = [
  "[0:v]zoompan=z='min(1.0+0.001*on,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=80:s=1280x720:fps=25,setsar=1,format=yuv420p[v0]",
  "[1:v]zoompan=z='min(1.0+0.001*on,1.08)':x='iw/2-(iw/zoom/2)+on*0.25':y='ih/2-(ih/zoom/2)':d=80:s=1280x720:fps=25,setsar=1,format=yuv420p[v1]",
  "[2:v]zoompan=z='max(1.08-0.001*on,1.0)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=80:s=1280x720:fps=25,setsar=1,format=yuv420p[v2]",
  "[3:v]zoompan=z='min(1.0+0.001*on,1.08)':x='iw/2-(iw/zoom/2)-on*0.2':y='ih/2-(ih/zoom/2)':d=80:s=1280x720:fps=25,setsar=1,format=yuv420p[v3]",
  "[v0][v1]xfade=transition=fade:duration=0.6:offset=2.6[vx1]",
  "[vx1][v2]xfade=transition=fade:duration=0.6:offset=5.2[vx2]",
  "[vx2][v3]xfade=transition=fade:duration=0.6:offset=7.8[vout]",
].join(';');

execFileSync(
  ffmpegPath,
  [
    '-y',
    '-i', normPaths[0],
    '-i', normPaths[1],
    '-i', normPaths[2],
    '-i', normPaths[3],
    '-filter_complex', filter,
    '-map', '[vout]',
    '-an',
    '-c:v', 'libx264',
    '-crf', CRF,
    '-preset', 'slow',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    videoOut,
  ],
  { stdio: 'pipe' }
);

const mb = (fs.statSync(videoOut).size / 1024 / 1024).toFixed(2);
console.log(`Video -> studio-broll.mp4 (${mb} MB)`);
