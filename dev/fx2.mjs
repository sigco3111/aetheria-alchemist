export default async (page, { shot }) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.waitForTimeout(8000);
  console.log('loaded');
  await page.evaluate(() => __g.start());
  await page.waitForTimeout(6000);
  console.log(await page.evaluate(() => JSON.stringify({fps: __g.G.fps, t: __g.G.time})));
  await page.evaluate(() => { __g.mineAll(); }); await page.waitForTimeout(600);
  await shot('fx-a');
};
