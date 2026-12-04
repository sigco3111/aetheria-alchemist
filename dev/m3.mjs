export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.click('#play'); await page.waitForTimeout(2200); await shot('m3-a');
  await page.evaluate(()=>{ document.getElementById('dlgnext').click(); }); await page.waitForTimeout(500);
  await page.evaluate(()=>{ document.getElementById('dlgnext').click(); }); await page.waitForTimeout(500); await shot('m3-b');
  await page.evaluate(()=>{ document.getElementById('dlgnext').click(); }); await page.waitForTimeout(500); await shot('m3-c');
};
