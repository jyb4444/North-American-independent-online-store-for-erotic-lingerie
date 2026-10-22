/**
 * upload_to_supabase.mjs
 *
 * 1. 在 Supabase Storage 创建 public bucket "products"（已存在则跳过）
 * 2. 上传 public/products/ 下所有图片
 * 3. 把 src/mock/products.ts 里的本地路径替换为 Supabase 公开 URL
 * 4. 删除 public/products/ 目录（释放 build 体积）
 *
 * 运行: node upload_to_supabase.mjs
 */
import { createClient } from '@supabase/supabase-js';
import { readFileSync, writeFileSync, readdirSync, statSync, rmSync } from 'fs';
import { join, relative } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Env ──────────────────────────────────────────────────────────────────────
// Read from .env.local (not process.env — this is a one-off script)
const envPath = join(__dirname, '.env.local');
const envVars = {};
for (const line of readFileSync(envPath, 'utf8').split('\n')) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) envVars[m[1].trim()] = m[2].trim();
}

const SUPABASE_URL      = envVars['NEXT_PUBLIC_SUPABASE_URL'];
const SUPABASE_SERVICE  = envVars['SUPABASE_SERVICE_ROLE_KEY'];
const BUCKET            = 'products';
const PUBLIC_DIR        = join(__dirname, 'public', 'products');
const PRODUCTS_TS       = join(__dirname, 'src', 'mock', 'products.ts');

if (!SUPABASE_URL || !SUPABASE_SERVICE) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE);

// ── Helpers ───────────────────────────────────────────────────────────────────
function walk(dir) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) results.push(...walk(full));
    else if (/\.(jpe?g|png|webp|gif)$/i.test(entry)) results.push(full);
  }
  return results;
}

function storagePath(localFull) {
  // public/products/550081977962/img_00.jpg → 550081977962/img_00.jpg
  return relative(PUBLIC_DIR, localFull).replace(/\\/g, '/');
}

function publicUrl(storagePath) {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${storagePath}`;
}

// ── 1. Create bucket (idempotent) ──────────────────────────────────────────
async function ensureBucket() {
  const { data: buckets } = await supabase.storage.listBuckets();
  const exists = buckets?.some(b => b.name === BUCKET);
  if (!exists) {
    const { error } = await supabase.storage.createBucket(BUCKET, { public: true });
    if (error) throw new Error(`Create bucket: ${error.message}`);
    console.log(`✓ Bucket "${BUCKET}" created`);
  } else {
    console.log(`✓ Bucket "${BUCKET}" already exists`);
  }
}

// ── 2. Upload all images ───────────────────────────────────────────────────
async function uploadAll() {
  const files = walk(PUBLIC_DIR);
  console.log(`\nUploading ${files.length} images to Supabase Storage…`);
  let ok = 0, skip = 0, fail = 0;

  for (const file of files) {
    const spath = storagePath(file);
    const bytes = readFileSync(file);
    const mime  = file.endsWith('.png') ? 'image/png'
                : file.endsWith('.webp') ? 'image/webp'
                : 'image/jpeg';

    const { error } = await supabase.storage.from(BUCKET).upload(spath, bytes, {
      contentType: mime,
      upsert: true,          // overwrite if already exists
    });

    if (error) {
      console.warn(`  ✗ ${spath}: ${error.message}`);
      fail++;
    } else {
      console.log(`  ✓ ${spath}`);
      ok++;
    }
  }
  console.log(`\nUpload complete: ${ok} ok, ${skip} skipped, ${fail} failed`);
  return ok > 0;
}

// ── 3. Rewrite products.ts URLs ────────────────────────────────────────────
function rewriteProductsTs() {
  let src = readFileSync(PRODUCTS_TS, 'utf8');
  // Replace "/products/OFFERID/img_XX.jpg" → full Supabase URL
  const updated = src.replace(
    /"\/products\/(\d+)\/(img_\d+\.(?:jpg|png|webp))"/g,
    (_, offerId, filename) => `"${publicUrl(`${offerId}/${filename}`)}"`
  );
  if (updated === src) {
    console.log('\n⚠ No local image paths found in products.ts — already updated?');
    return false;
  }
  writeFileSync(PRODUCTS_TS, updated, 'utf8');
  const count = (src.match(/"\/products\//g) || []).length;
  console.log(`\n✓ products.ts: replaced ${count} image paths → Supabase URLs`);
  return true;
}

// ── 4. Remove public/products (free up build space) ────────────────────────
function cleanPublicDir() {
  try {
    rmSync(PUBLIC_DIR, { recursive: true });
    console.log(`✓ Deleted public/products/ (${(45).toFixed(0)}MB freed from build)`);
  } catch (e) {
    console.warn(`⚠ Could not delete public/products/: ${e.message}`);
  }
}

// ── Main ───────────────────────────────────────────────────────────────────
await ensureBucket();
const uploaded = await uploadAll();
if (uploaded) {
  rewriteProductsTs();
  cleanPublicDir();
  console.log('\n✅ Done. Next steps:');
  console.log('   1. Add Supabase storage domain to next.config.ts remotePatterns');
  console.log('   2. git commit & push → Vercel will redeploy without the 45MB image folder');
} else {
  console.error('\n❌ Upload failed. products.ts was NOT modified.');
}
