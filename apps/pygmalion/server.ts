import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

dotenv.config({ path: process.env.NODE_ENV === 'production' ? '.env.production' : '.env.development' });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 8055;

app.use(cors());
app.use(express.json());

// Serve static assets from public/
const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));

// Media directories
const mediaDir = path.join(publicDir, 'media');
const audioDir = path.join(mediaDir, 'audio');
const videoDir = path.join(mediaDir, 'video');
const wallpapersDir = path.join(mediaDir, 'wallpapers');

[audioDir, videoDir, wallpapersDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Helper to list files
function listFiles(dirPath: string, subfolder: string) {
  if (!fs.existsSync(dirPath)) return [];
  return fs.readdirSync(dirPath)
    .filter(file => !file.startsWith('.'))
    .map(file => ({
      name: file,
      url: `/media/${subfolder}/${encodeURIComponent(file)}`,
      path: path.join(dirPath, file),
      size: fs.statSync(path.join(dirPath, file)).size
    }));
}

// API Endpoints for the TV App
app.get('/api/status', (_req, res) => {
  res.json({
    status: 'online',
    app: 'Pygmalion Google TV Alarm Backend',
    version: '1.0.0',
    time: new Date().toISOString()
  });
});

app.get('/api/media', (_req, res) => {
  res.json({
    audio: listFiles(audioDir, 'audio'),
    video: listFiles(videoDir, 'video'),
    wallpapers: listFiles(wallpapersDir, 'wallpapers')
  });
});

app.get('/api/media/audio', (_req, res) => {
  res.json(listFiles(audioDir, 'audio'));
});

app.get('/api/media/video', (_req, res) => {
  res.json(listFiles(videoDir, 'video'));
});

app.get('/api/media/wallpapers', (_req, res) => {
  res.json(listFiles(wallpapersDir, 'wallpapers'));
});

// Front page dashboard
app.get('/', (_req, res) => {
  const audioList = listFiles(audioDir, 'audio');
  const videoList = listFiles(videoDir, 'video');
  const wallList = listFiles(wallpapersDir, 'wallpapers');

  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Pygmalion &mdash; TV Alarm Hub</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0c0f17; color: #f1f5f9; margin: 0; padding: 2rem; }
    h1 { color: #38bdf8; font-weight: 300; letter-spacing: 2px; }
    .card { background: #182234; border: 1px solid #334155; border-radius: 8px; padding: 1.5rem; margin-bottom: 1.5rem; }
    .badge { background: #0284c7; color: white; padding: 2px 8px; border-radius: 4px; font-size: 0.8rem; }
    ul { list-style: none; padding: 0; }
    li { padding: 0.5rem 0; border-bottom: 1px solid #1e293b; }
    a { color: #38bdf8; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <h1>PYGMALION</h1>
  <p>Google TV Alarm & Media Streaming Hub</p>
  
  <div class="card">
    <h3>Media Library</h3>
    <p><strong>Audio Tracks:</strong> ${audioList.length} files</p>
    <ul>
      ${audioList.map(a => `<li><a href="${a.url}" target="_blank">${a.name}</a> (${(a.size / (1024*1024)).toFixed(2)} MB)</li>`).join('') || '<li><em>No audio tracks yet. Drop MP3/AAC into public/media/audio</em></li>'}
    </ul>

    <p><strong>Wallpapers & Images:</strong> ${wallList.length} files</p>
    <ul>
      ${wallList.map(w => `<li><a href="${w.url}" target="_blank">${w.name}</a></li>`).join('') || '<li><em>No wallpapers yet. Drop JPG/PNG into public/media/wallpapers</em></li>'}
    </ul>

    <p><strong>Videos:</strong> ${videoList.length} files</p>
    <ul>
      ${videoList.map(v => `<li><a href="${v.url}" target="_blank">${v.name}</a></li>`).join('') || '<li><em>No video backgrounds yet. Drop MP4/MKV into public/media/video</em></li>'}
    </ul>
  </div>

  <div class="card">
    <h3>Google TV Alarm API Endpoints</h3>
    <ul>
      <li><a href="/api/status">/api/status</a> &mdash; Server health & time sync</li>
      <li><a href="/api/media">/api/media</a> &mdash; All media payload for TV app</li>
      <li><a href="/api/media/audio">/api/media/audio</a> &mdash; Audio playlist</li>
      <li><a href="/api/media/wallpapers">/api/media/wallpapers</a> &mdash; Wallpaper collection</li>
      <li><a href="/api/media/video">/api/media/video</a> &mdash; Video background collection</li>
    </ul>
  </div>
</body>
</html>`);
});

app.listen(port, () => {
  console.log(`[Pygmalion] Server listening on http://localhost:${port}`);
});
