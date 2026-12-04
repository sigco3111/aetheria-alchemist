export default async (page, { shot }) => {
  const tag = page.viewportSize().width > 800 ? 'pc' : 'ph';
  await page.goto('https://sigco3111.github.io/moondust-outpost/?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.click('#play'); await page.waitForTimeout(2500);
  await shot('live-' + tag);
};
