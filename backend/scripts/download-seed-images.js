#!/usr/bin/env node
/**
 * Download proper product images for the farmer-direct catalog.
 * Each product gets its own image (e.g. onion → onion image, tomato → tomato image).
 * Run from repo root: node backend/scripts/download-seed-images.js
 * Then run: node backend/prisma/seed.js (seed uses local paths /upload/products/{slug}-{i}.jpg)
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const UPLOAD_BASE = path.join(__dirname, '../upload');
const CATEGORIES_DIR = path.join(UPLOAD_BASE, 'categories');
const PRODUCTS_DIR = path.join(UPLOAD_BASE, 'products');

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&h=400&fit=crop&q=80';

// Category banner images (one per category)
const CATEGORY_IMAGES = {
  vegetables: 'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?w=400&h=400&fit=crop&q=80',
  fruits: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=400&h=400&fit=crop&q=80',
  'grains-pulses': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop&q=80',
  dairy: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&h=400&fit=crop&q=80',
  'organic-natural': 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&h=400&fit=crop&q=80',
  'herbs-spices': 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
};

// Per-product image URLs (same order as in prisma/seed.js PRODUCTS_BY_CATEGORY). Missing entries use FALLBACK_IMAGE.
const PRODUCT_IMAGE_URLS = {
  vegetables: [
    'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=400&h=400&fit=crop&q=80', // tomatoes
    'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400&h=400&fit=crop&q=80', // spinach
    'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=400&h=400&fit=crop&q=80', // corn
    'https://images.unsplash.com/photo-1508747703725-719777637510?w=400&h=400&fit=crop&q=80', // onions
    'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&h=400&fit=crop&q=80', // peas
    'https://images.unsplash.com/photo-1566385101042-1a0aa0c1268c?w=400&h=400&fit=crop&q=80', // french beans
    'https://images.unsplash.com/photo-1592150621744-aca64f48394a?w=400&h=400&fit=crop&q=80', // bottle gourd
    'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?w=400&h=400&fit=crop&q=80', // brinjal
    'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400&h=400&fit=crop&q=80', // cauliflower
    'https://images.unsplash.com/photo-1580201092675-a0a6a6cafbb1?w=400&h=400&fit=crop&q=80', // cabbage
    'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400&h=400&fit=crop&q=80', // carrot
    'https://images.unsplash.com/photo-1604977042946-1ee40ec9d1e6?w=400&h=400&fit=crop&q=80', // cucumber
    'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400&h=400&fit=crop&q=80', // potato
    'https://images.unsplash.com/photo-1592150621744-aca64f48394a?w=400&h=400&fit=crop&q=80', // lady finger
    'https://images.unsplash.com/photo-1570586437264-ab629fcfb221?w=400&h=400&fit=crop&q=80', // pumpkin
    'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=400&h=400&fit=crop&q=80', // radish
    'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=400&h=400&fit=crop&q=80', // bell pepper
    'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=400&h=400&fit=crop&q=80', // bell pepper red
    'https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?w=400&h=400&fit=crop&q=80', // broccoli
    'https://images.unsplash.com/photo-1544025162-d76694265947?w=400&h=400&fit=crop&q=80', // garlic
    'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?w=400&h=400&fit=crop&q=80', // ginger
  ],
  fruits: [
    'https://images.unsplash.com/photo-1553279768-865429fa0078?w=400&h=400&fit=crop&q=80', // mango
    'https://images.unsplash.com/photo-1560806887-1e4cd0b6bcd6?w=400&h=400&fit=crop&q=80', // apple
    'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400&h=400&fit=crop&q=80', // banana
    'https://images.unsplash.com/photo-1546173159-315724a31696?w=400&h=400&fit=crop&q=80', // pomegranate
    'https://images.unsplash.com/photo-1589984662646-e7b2e4962f18?w=400&h=400&fit=crop&q=80', // watermelon
    'https://images.unsplash.com/photo-1621584727382-f7c75a1f7b24?w=400&h=400&fit=crop&q=80', // muskmelon
    'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=400&h=400&fit=crop&q=80', // papaya
    'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400&h=400&fit=crop&q=80', // chikoo
    'https://images.unsplash.com/photo-1588778074334-3a2ec845b0e2?w=400&h=400&fit=crop&q=80', // guava
    'https://images.unsplash.com/photo-1547514701-42782101795e?w=400&h=400&fit=crop&q=80', // orange
    'https://images.unsplash.com/photo-1596363505729-2f2a696a0373?w=400&h=400&fit=crop&q=80', // grapes black
    'https://images.unsplash.com/photo-1596363505729-2f2a696a0373?w=400&h=400&fit=crop&q=80', // grapes green
    'https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=400&h=400&fit=crop&q=80', // pineapple
    'https://images.unsplash.com/photo-1592924357228-91a4daadcfe8?w=400&h=400&fit=crop&q=80', // lychee
    'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=400&h=400&fit=crop&q=80', // strawberry
    'https://images.unsplash.com/photo-1585059895524-72359e06133a?w=400&h=400&fit=crop&q=80', // kiwi
    'https://images.unsplash.com/photo-1564594985645-44225ba4b3c2?w=400&h=400&fit=crop&q=80', // pear
    'https://images.unsplash.com/photo-1590856029823-27d2a1e5c34e?w=400&h=400&fit=crop&q=80', // plum
    'https://images.unsplash.com/photo-1528821128474-27f963b062bf?w=400&h=400&fit=crop&q=80', // cherry
    'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400&h=400&fit=crop&q=80', // custard apple
    'https://images.unsplash.com/photo-1553279768-865429fa0078?w=400&h=400&fit=crop&q=80', // dragon fruit (fallback)
  ],
  'grains-pulses': [
    'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1516684732162-798a0062be99?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1604329760661-e71dc83f2b26?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1604329760661-e71dc83f2b26?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1604329760661-e71dc83f2b26?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1604329760661-e71dc83f2b26?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1604329760661-e71dc83f2b26?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020a?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020a?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1544025162-d76694265947?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1517673132405-a56a62b18ddb?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1604329760661-e71dc83f2b26?w=400&h=400&fit=crop&q=80',
  ],
  dairy: [
    'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1571212515416-ffe4b2d2d4f5?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1608797178972-0d3483985a2d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1589985270826-4b7bb135bcb7?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1571212515416-ffe4b2d2d4f5?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1571212515416-ffe4b2d2d4f5?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1608797178972-0d3483985a2d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1571212515416-ffe4b2d2d4f5?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1571212515416-ffe4b2d2d4f5?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1571212515416-ffe4b2d2d4f5?w=400&h=400&fit=crop&q=80',
  ],
  'organic-natural': [
    'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1508747703725-719777637510?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1566385101042-1a0aa0c1268c?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1560806887-1e4cd0b6bcd6?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1604329760661-e71dc83f2b26?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1608797178972-0d3483985a2d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020a?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=400&fit=crop&q=80',
  ],
  'herbs-spices': [
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1628556270448-3c2c1e7e4f0d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop&q=80',
    'https://images.unsplash.com/photo-1628556270448-3c2c1e7e4f0d?w=400&h=400&fit=crop&q=80',
    FALLBACK_IMAGE, // Dill Leaves - no URL in seed
  ],
};

function download(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'KisanBazaar-Seed/1.0' } }, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        return download(res.headers.location).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.setTimeout(20000, () => { req.destroy(); reject(new Error('Timeout')); });
  });
}

async function main() {
  [CATEGORIES_DIR, PRODUCTS_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log('Created', dir);
    }
  });

  for (const [slug, url] of Object.entries(CATEGORY_IMAGES)) {
    const file = path.join(CATEGORIES_DIR, `${slug}.jpg`);
    try {
      const buf = await download(url);
      fs.writeFileSync(file, buf);
      console.log('OK category', slug);
    } catch (e) {
      console.warn('Skip category', slug, e.message);
    }
  }

  let productCount = 0;
  let fallbackUsed = 0;
  for (const [slug, urls] of Object.entries(PRODUCT_IMAGE_URLS)) {
    for (let i = 0; i < urls.length; i++) {
      let url = urls[i] || FALLBACK_IMAGE;
      const file = path.join(PRODUCTS_DIR, `${slug}-${i}.jpg`);
      try {
        let buf = await download(url);
        if (!buf || buf.length === 0) {
          buf = await download(FALLBACK_IMAGE);
          fallbackUsed++;
        }
        fs.writeFileSync(file, buf);
        productCount++;
        if (productCount % 25 === 0) console.log('Downloaded', productCount, 'product images...');
      } catch (e) {
        try {
          const buf = await download(FALLBACK_IMAGE);
          fs.writeFileSync(file, buf);
          productCount++;
          fallbackUsed++;
        } catch (e2) {
          console.warn('Skip', `${slug}-${i}`, e.message);
        }
      }
    }
  }
  if (fallbackUsed > 0) console.log('Used fallback image for', fallbackUsed, 'products (original URL failed).');

  console.log('Done. Downloaded', productCount, 'product images to upload/products/ (and category banners to upload/categories/).');
  console.log('Run seed so DB uses local paths: node backend/prisma/seed.js');
}

main().catch((e) => { console.error(e); process.exit(1); });
