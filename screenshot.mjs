import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = process.argv[2] || 'http://localhost:3050';
const outDir = './temporary screenshots';
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);

const jobs = [
  { path: '/', name: 'home', width: 1440, height: 1000 },
  { path: '/', name: 'home-mobile', width: 390, height: 844, mobile: true },
  { path: '/brand.html?b=yanmul', name: 'brand-mobile', width: 390, height: 844, mobile: true },
  { path: '/catalog.html', name: 'catalog-mobile', width: 390, height: 844, mobile: true },
  { path: '/become-dealer.html', name: 'dealer-mobile', width: 390, height: 844, mobile: true },
  { path: '/', name: 'home-tablet', width: 800, height: 1100, mobile: true }
];

const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: 'new' });
for (const job of jobs) {
  const page = await browser.newPage();
  await page.setViewport({ width: job.width, height: job.height, isMobile: !!job.mobile, hasTouch: !!job.mobile, deviceScaleFactor: 1 });
  await page.goto(BASE + job.path, { waitUntil: 'networkidle0', timeout: 30000 });
  await page.waitForTimeout ? await page.waitForTimeout(400) : await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: `${outDir}/${job.name}.png`, fullPage: true });
  console.log('saved', job.name);
  await page.close();
}
await browser.close();
