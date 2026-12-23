import fs from 'node:fs';
import path from 'node:path';

const HOST = 'fanqiangjichang.cc';
const KEY = '05d0ef963b1a49f4b805ffdbb04435c0';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINTS = [
  'https://api.indexnow.org/indexnow',
  'https://www.bing.com/indexnow',
];

const sitemapPath = path.resolve('dist', 'sitemap.xml');
if (!fs.existsSync(sitemapPath)) {
  console.error(`Missing ${sitemapPath}. Run "npm run build" first.`);
  process.exit(1);
}

const xml = fs.readFileSync(sitemapPath, 'utf8');
const urlList = [...new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()))];

if (urlList.length === 0) {
  console.error('No URLs found in dist/sitemap.xml.');
  process.exit(1);
}

const keyCheckRes = await fetch(KEY_LOCATION);
const keyCheckBody = (await keyCheckRes.text()).trim();
console.log(`Key verification: ${KEY_LOCATION} -> HTTP ${keyCheckRes.status}, match=${keyCheckBody === KEY}`);
if (!keyCheckRes.ok || keyCheckBody !== KEY) {
  console.error('Live key file is not ready yet. Wait for deployment and retry.');
  process.exit(1);
}

const payload = {
  host: HOST,
  key: KEY,
  keyLocation: KEY_LOCATION,
  urlList,
};

console.log(`Submitting ${urlList.length} URLs from dist/sitemap.xml...`);

for (const endpoint of ENDPOINTS) {
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify(payload),
    });
    const text = await res.text();
    console.log(`[${endpoint}] HTTP ${res.status} ${res.statusText}${text ? ` | ${text.slice(0, 200)}` : ''}`);
  } catch (err) {
    console.error(`[${endpoint}] ERROR:`, err instanceof Error ? err.message : err);
  }
}
