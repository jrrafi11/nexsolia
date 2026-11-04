import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Pool } from 'pg';
import { pipeline } from 'stream/promises';
import { Readable } from 'stream';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..', '..');

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:nexsolia_db_pass_2026@127.0.0.1:5434/nexsolia_db';
const pool = new Pool({
  connectionString,
  connectionTimeoutMillis: 5000,
});

const uploadsDir = path.join(rootDir, 'public', 'wp-content', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const urlRegex = /https:\/\/aura\.eg\/wp-content\/uploads\/[^\s\"\'\)\,\<\>\\\{\}]+/g;
const allUrls = new Set();

function addMatches(text) {
  if (!text) return;
  const matches = text.match(urlRegex);
  if (matches) {
    for (let m of matches) {
      // Clean any accidental trailing characters
      m = m.replace(/[\;\"\'\)\,\.\<\>]+$/, '');
      if (m.startsWith('https://aura.eg/wp-content/uploads/')) {
        allUrls.add(m);
      }
    }
  }
}

async function collectUrls() {
  console.log('--- Collecting URLs from PostgreSQL & Files ---');
  
  // 1. Database
  const client = await pool.connect();
  try {
    const pRes = await client.query('SELECT primary_image, hover_image, gallery, description, short_description FROM nexsolia_products');
    for (const row of pRes.rows) {
      addMatches(row.primary_image);
      addMatches(row.hover_image);
      addMatches(JSON.stringify(row.gallery));
      addMatches(row.description);
      addMatches(row.short_description);
    }
    console.log(`[DB] Products scanned: ${pRes.rows.length}`);

    const cRes = await client.query('SELECT image, description FROM nexsolia_categories');
    for (const row of cRes.rows) {
      addMatches(row.image);
      addMatches(row.description);
    }
    console.log(`[DB] Categories scanned: ${cRes.rows.length}`);

    const bRes = await client.query('SELECT logo FROM nexsolia_brands');
    for (const row of bRes.rows) {
      addMatches(row.logo);
    }
    console.log(`[DB] Brands scanned: ${bRes.rows.length}`);
  } finally {
    client.release();
    await pool.end();
  }

  // 2. JSON Files
  const jsonFiles = [
    'src/data/aura-catalog-lite.json',
    'src/data/aura-product-details.json',
    'src/data/products-store.json',
    'src/data/categories-store.json',
    'src/data/brands-store.json'
  ];

  for (const rel of jsonFiles) {
    const full = path.join(rootDir, rel);
    if (fs.existsSync(full)) {
      addMatches(fs.readFileSync(full, 'utf8'));
      console.log(`[File] Scanned ${rel}`);
    }
  }

  // 3. Layout fonts
  const layoutPath = path.join(rootDir, 'src/app/layout.tsx');
  if (fs.existsSync(layoutPath)) {
    addMatches(fs.readFileSync(layoutPath, 'utf8'));
    console.log(`[File] Scanned src/app/layout.tsx`);
  }

  console.log(`Total unique media URLs discovered: ${allUrls.size}`);
  return Array.from(allUrls);
}

function getLocalPath(url) {
  const prefix = 'https://aura.eg/wp-content/uploads/';
  if (!url.startsWith(prefix)) return null;
  const rel = url.slice(prefix.length);
  // Decode percent encoding so UTF-8 / Arabic / Chinese filenames are saved properly
  const decodedRel = decodeURIComponent(rel);
  return path.join(uploadsDir, decodedRel);
}

async function downloadFile(url, destPath, retries = 3) {
  const dir = path.dirname(destPath);
  fs.mkdirSync(dir, { recursive: true });

  const isVideo = url.endsWith('.mp4') || url.endsWith('.webm');
  const timeoutMs = isVideo ? 90000 : 25000;

  for (let attempt = 1; attempt <= retries; attempt++) {
    const tmpPath = `${destPath}.tmp.${Date.now()}.${Math.floor(Math.random() * 1000)}`;
    try {
      const encodedUrl = encodeURI(decodeURI(url));
      const res = await fetch(encodedUrl, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept': '*/*',
          'Referer': 'https://aura.eg/'
        }
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }

      const fileStream = fs.createWriteStream(tmpPath);
      // Stream directly to file
      await pipeline(Readable.fromWeb(res.body), fileStream);

      // Verify file size
      const stats = fs.statSync(tmpPath);
      if (stats.size === 0) {
        throw new Error('Downloaded file is empty (0 bytes)');
      }

      // Rename atomically
      fs.renameSync(tmpPath, destPath);
      return { success: true, bytes: stats.size };
    } catch (err) {
      if (fs.existsSync(tmpPath)) {
        try { fs.unlinkSync(tmpPath); } catch (_) {}
      }

      if (attempt === retries) {
        return { success: false, error: err.message };
      }
      // Exponential backoff
      await new Promise(r => setTimeout(r, attempt * 1000));
    }
  }
  return { success: false, error: 'Max retries reached' };
}

async function main() {
  const urls = await collectUrls();
  const queue = [...urls];
  const total = queue.length;
  
  let downloadedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  let totalBytes = 0;
  const failedList = [];

  const startTime = Date.now();
  const CONCURRENCY = 25;

  console.log(`Starting media download with concurrency = ${CONCURRENCY}...`);

  async function worker(workerId) {
    while (queue.length > 0) {
      const url = queue.shift();
      if (!url) break;

      const destPath = getLocalPath(url);
      if (!destPath) {
        failedCount++;
        failedList.push({ url, error: 'Invalid local path' });
        continue;
      }

      // Check if already downloaded
      if (fs.existsSync(destPath)) {
        try {
          const stat = fs.statSync(destPath);
          if (stat.size > 0) {
            skippedCount++;
            continue;
          }
        } catch (_) {}
      }

      const result = await downloadFile(url, destPath);
      if (result.success) {
        downloadedCount++;
        totalBytes += result.bytes;
      } else {
        failedCount++;
        failedList.push({ url, error: result.error });
        console.error(`[Worker ${workerId}] FAILED: ${url} -> ${result.error}`);
      }

      const processed = downloadedCount + skippedCount + failedCount;
      if (processed % 100 === 0 || processed === total) {
        const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(1);
        const rate = (downloadedCount / (elapsedSec || 1)).toFixed(1);
        const mb = (totalBytes / 1024 / 1024).toFixed(1);
        console.log(`[Progress ${processed}/${total}] ${(processed / total * 100).toFixed(1)}% | New: ${downloadedCount} (${mb} MB, ${rate}/s) | Skipped: ${skippedCount} | Failed: ${failedCount} | Elapsed: ${elapsedSec}s`);
      }
    }
  }

  // Launch workers
  const workers = [];
  for (let i = 0; i < CONCURRENCY; i++) {
    workers.push(worker(i + 1));
  }
  await Promise.all(workers);

  const totalElapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log('\n========================================');
  console.log('DOWNLOAD COMPLETE:');
  console.log(`Total URLs:      ${total}`);
  console.log(`Downloaded:      ${downloadedCount} (${(totalBytes / 1024 / 1024).toFixed(2)} MB)`);
  console.log(`Skipped (exist): ${skippedCount}`);
  console.log(`Failed:          ${failedCount}`);
  console.log(`Time elapsed:    ${totalElapsed}s`);
  console.log('========================================\n');

  if (failedList.length > 0) {
    const reportPath = path.join(rootDir, 'failed-media-downloads.json');
    fs.writeFileSync(reportPath, JSON.stringify(failedList, null, 2));
    console.log(`Failed downloads written to ${reportPath}`);
  }
}

main().catch(err => {
  console.error('Fatal error in downloader:', err);
  process.exit(1);
});

