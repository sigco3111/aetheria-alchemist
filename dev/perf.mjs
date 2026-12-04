export default async (page, { shot }) => {
  for (const q of ['sig=0', 'sig=1']) {
    await page.goto(`http://localhost:8124/index.html?q=low&bloom=0&${q}`);
    await page.waitForFunction(() => window.__g, { timeout: 60000 });
    await page.click('#play'); await page.waitForTimeout(1500);
    const r = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 > 6000) res(n / 6); else requestAnimationFrame(f); }; f(); }));
    console.log(q, 'raf fps', r.toFixed(1));
  }
};
