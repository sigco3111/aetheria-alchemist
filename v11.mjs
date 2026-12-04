export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 }); await page.waitForTimeout(800);
  await page.evaluate(()=>{document.getElementById('reset').classList.remove('hidden');document.getElementById('play').textContent='이어하기';});
  await shot('v11-title');
  await page.click('#play'); await page.waitForTimeout(1500); await page.click('#b-pause'); await page.waitForTimeout(500); await shot('v11-pause');
  await page.evaluate(()=>{window.__g.G.paused=true;document.getElementById('pause').classList.add('hidden');document.getElementById('win').classList.remove('hidden')}); await page.waitForTimeout(300); await shot('v11-win');
};
