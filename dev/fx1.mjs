export default async (page, { shot }) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0&fx=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.click('#play'); await page.waitForTimeout(3000);
  console.log('fx', await page.evaluate(() => typeof window.effekseer));
  await page.evaluate(() => { __g.mineAll(); }); await page.waitForTimeout(350);
  await shot('fx-a'); await page.waitForTimeout(500); await shot('fx-b');
};
