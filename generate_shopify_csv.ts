/**
 * generate_shopify_csv.ts
 * Generates a Shopify-compatible product CSV from MOCK_PRODUCTS.
 * Run: npx tsx generate_shopify_csv.ts
 */
import { writeFileSync } from 'fs';
import { MOCK_PRODUCTS } from './src/mock/products';

const VENDOR = 'Self Love';
const WEIGHT_GRAMS = 200;
const INVENTORY_QTY = 50;

// Shopify CSV headers (official format)
const HEADERS = [
  'Handle',
  'Title',
  'Body (HTML)',
  'Vendor',
  'Type',
  'Tags',
  'Published',
  'Option1 Name',
  'Option1 Value',
  'Option2 Name',
  'Option2 Value',
  'Variant SKU',
  'Variant Grams',
  'Variant Inventory Tracker',
  'Variant Inventory Qty',
  'Variant Inventory Policy',
  'Variant Fulfillment Service',
  'Variant Price',
  'Variant Compare At Price',
  'Variant Requires Shipping',
  'Variant Taxable',
  'Image Src',
  'Image Position',
  'Image Alt Text',
  'Gift Card',
  'SEO Title',
  'SEO Description',
  'Variant Image',
  'Variant Weight Unit',
  'Status',
];

function esc(val: string | number | undefined): string {
  if (val === undefined || val === null) return '';
  const s = String(val);
  // CSV escape: wrap in quotes if contains comma, quote, or newline
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function row(cells: (string | number | undefined)[]): string {
  return cells.map(esc).join(',');
}

const lines: string[] = [row(HEADERS)];

for (const product of MOCK_PRODUCTS) {
  const handle = product.handle;
  const title = product.title;
  const body = product.description.replace(/\n/g, '<br>');
  const tags = product.tags.join(', ');
  const type = product.category;
  const price = product.price.toFixed(2);
  const compareAt = product.compareAtPrice ? product.compareAtPrice.toFixed(2) : '';
  const images = product.images;

  // Determine option structure
  const colors = [...new Set(product.variants.map((v) => v.color))];
  const sizes  = [...new Set(product.variants.map((v) => v.size))];
  const hasTwoOptions = colors.length > 1 || (colors.length === 1 && colors[0] !== 'Default' && sizes.length > 0);

  let opt1Name: string, opt2Name: string;
  if (hasTwoOptions && colors.length > 1) {
    opt1Name = 'Color';
    opt2Name = 'Size';
  } else {
    opt1Name = 'Size';
    opt2Name = '';
  }

  let isFirst = true;
  let imgPos = 1;

  for (const variant of product.variants) {
    const opt1Val = opt1Name === 'Color' ? variant.color : variant.size;
    const opt2Val = opt1Name === 'Color' ? variant.size : '';

    // First variant row also carries product info + first image
    const imgSrc   = isFirst && images[0] ? images[0] : '';
    const imgAlt   = isFirst && images[0] ? title : '';
    const imgPosV  = isFirst && images[0] ? String(imgPos) : '';
    if (isFirst && images[0]) imgPos++;

    lines.push(row([
      handle,
      isFirst ? title : '',
      isFirst ? body : '',
      isFirst ? VENDOR : '',
      isFirst ? type : '',
      isFirst ? tags : '',
      isFirst ? 'TRUE' : '',
      isFirst ? opt1Name : '',
      opt1Val,
      isFirst ? opt2Name : '',
      opt2Val,
      variant.sku,
      WEIGHT_GRAMS,
      'shopify',
      INVENTORY_QTY,
      'deny',
      'manual',
      price,
      compareAt,
      'TRUE',
      'TRUE',
      imgSrc,
      imgPosV,
      imgAlt,
      isFirst ? 'FALSE' : '',
      isFirst ? title : '',
      isFirst ? product.description.slice(0, 160) : '',
      '',   // Variant Image
      'g',
      'active',
    ]));

    isFirst = false;
  }

  // Remaining images (position 2, 3, ...)
  for (let i = 1; i < images.length; i++) {
    lines.push(row([
      handle,
      '', '', '', '', '', '',   // product fields blank for additional rows
      '', '', '', '',           // options blank
      '', '', '', '', '', '',   // variant fields blank
      '', '',                   // price / compare
      '', '',
      images[i],     // Image Src
      String(imgPos), // Image Position
      `${title} — image ${imgPos}`,  // Image Alt Text
      '', '', '', '', '', '',
    ]));
    imgPos++;
  }
}

const csvContent = lines.join('\n');
const outPath = 'shopify_products_import.csv';
writeFileSync(outPath, csvContent, 'utf8');

console.log(`✅ Generated ${outPath}`);
console.log(`   ${MOCK_PRODUCTS.length} products → ${lines.length - 1} rows`);
console.log(`\nProduct summary:`);
for (const p of MOCK_PRODUCTS) {
  console.log(`  ${p.id.padEnd(30)} ${p.title.slice(0, 45).padEnd(46)} $${p.price.toFixed(2).padStart(7)}  ${p.variants.length}v  ${p.images.length} imgs`);
}
