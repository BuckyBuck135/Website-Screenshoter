const { chromium } = require('playwright');
const sharp = require('sharp');
const prompts = require('prompts');
const fs = require('fs');
const path = require('path');

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile',  width: 375,  height: 812 },
];

const OUTPUT_WIDTH = 960;
const SCROLL_STEPS = 5;
const SETTLE_MS = 400;

function domainSlug(url) {
  return new URL(url).hostname.replace(/^www\./, '').replace(/[^a-z0-9]+/gi, '-');
}

function pageSlug(url) {
  const pathname = new URL(url).pathname.replace(/^\/|\/$/g, '');
  if (!pathname) return 'home';
  return pathname.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
}

async function captureViewport(page, viewport, outputDir) {
  await page.setViewportSize({ width: viewport.width, height: viewport.height });
  await page.goto(page.url(), { waitUntil: 'networkidle', timeout: 30000 });

  const scrollHeight = await page.evaluate(() => document.body.scrollHeight);

  for (let i = 0; i < SCROLL_STEPS; i++) {
    const scrollY = Math.round((i / (SCROLL_STEPS - 1)) * (scrollHeight - viewport.height));
    const clampedY = Math.max(0, scrollY);

    await page.evaluate((y) => window.scrollTo(0, y), clampedY);
    await page.waitForTimeout(SETTLE_MS);

    const index = String(i + 1).padStart(2, '0');
    const tempPath = path.join(outputDir, `_tmp_${viewport.name}_${index}.png`);
    const finalPath = path.join(outputDir, `${viewport.name}_${index}.jpg`);

    await page.screenshot({ path: tempPath });

    await sharp(tempPath)
      .resize(OUTPUT_WIDTH)
      .jpeg({ quality: 90 })
      .toFile(finalPath);

    fs.unlinkSync(tempPath);
    console.log(`  Saved: ${finalPath}`);
  }
}

async function main() {
  const url = process.argv[2];

  if (!url) {
    console.error('Usage: node index.js <url>');
    process.exit(1);
  }

  try {
    new URL(url);
  } catch {
    console.error(`Invalid URL: ${url}`);
    process.exit(1);
  }

  const response = await prompts({
    type: 'select',
    name: 'stage',
    message: 'Is this BEFORE or AFTER?',
    choices: [
      { title: 'BEFORE', value: 'before' },
      { title: 'AFTER',  value: 'after'  },
    ],
  });

  if (!response.stage) {
    console.log('Cancelled.');
    process.exit(0);
  }

  const domain = domainSlug(url);
  const page   = pageSlug(url);
  const outputDir = path.join('screenshots', domain, response.stage, page);

  fs.mkdirSync(outputDir, { recursive: true });

  console.log(`\nCapturing ${url}`);
  console.log(`Stage : ${response.stage.toUpperCase()}`);
  console.log(`Output: ${outputDir}\n`);

  const browser = await chromium.launch();

  try {
    for (const viewport of VIEWPORTS) {
      console.log(`[${viewport.name} — ${viewport.width}px]`);
      const browserPage = await browser.newPage();
      await browserPage.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
      await captureViewport(browserPage, viewport, outputDir);
      await browserPage.close();
    }
  } finally {
    await browser.close();
  }

  console.log(`\nDone. 10 screenshots saved to: ${outputDir}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
