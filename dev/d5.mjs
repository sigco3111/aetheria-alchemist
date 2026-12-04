export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.waitForTimeout(1500); await shot('d-title');
  await page.click('#play'); await page.waitForTimeout(5000); await shot('d-play');
};
