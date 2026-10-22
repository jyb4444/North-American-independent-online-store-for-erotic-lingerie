/**
 * download_mock_images.mjs
 * 把 src/mock/products.ts 里最早的 8 个 mock 商品(prod_001~prod_008,
 * p1-p7 风格命名)的图片从 Supabase 下载到本地，供人工/AI 核对模糊度和颜色是否对版。
 *
 * 运行: node download_mock_images.mjs
 */
import { readFileSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

const SUPABASE_PRODUCTS = 'https://ihxykadhxelkggewjjyt.supabase.co/storage/v1/object/public/products';
const OUT_DIR = join(process.cwd(), 'mock_product_images_check');

const src = readFileSync(join(process.cwd(), 'src/mock/products.ts'), 'utf8');

// 只抓单引号风格的 8 个原始 mock 商品 (prod_001 ~ prod_008)
const blocks = [...src.matchAll(/id:\s*'(prod_\d+)'([\s\S]*?)(?=id:\s*'prod_\d+'|\];)/g)];

mkdirSync(OUT_DIR, { recursive: true });

let total = 0, ok = 0, fail = 0;

for (const m of blocks) {
  const pid = m[1];
  const block = m[2];
  const files = [...block.matchAll(/p\('([^']*)'\)/g)].map((x) => x[1]);
  if (files.length === 0) continue;

  const dir = join(OUT_DIR, pid);
  mkdirSync(dir, { recursive: true });

  for (const fname of files) {
    total++;
    const url = `${SUPABASE_PRODUCTS}/${fname}`;
    try {
      const res = await fetch(url);
      if (!res.ok) {
        console.warn(`  ✗ ${pid}/${fname}  HTTP ${res.status}`);
        fail++;
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      writeFileSync(join(dir, fname), buf);
      console.log(`  ✓ ${pid}/${fname}`);
      ok++;
    } catch (e) {
      console.warn(`  ✗ ${pid}/${fname}  ${e.message}`);
      fail++;
    }
  }
}

console.log(`\n完成: ${ok}/${total} 下载成功, ${fail} 失败`);
console.log(`保存到: ${OUT_DIR}`);
