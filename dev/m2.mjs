export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.click('#play'); await page.waitForTimeout(2500); await page.evaluate(()=>{document.getElementById('dlg').classList.add('hidden');});
  await page.evaluate(()=>{const g=window.__g; g.player.pos.set(-1.5,0,3.4);});
  await page.waitForTimeout(2500); await shot('m2-a');
};
