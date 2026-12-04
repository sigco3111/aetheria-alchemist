export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.click('#play'); await page.waitForTimeout(2200); for (let i=0;i<4;i++){ await page.click('#dlgnext'); await page.waitForTimeout(200); }
  await page.evaluate(() => { const g=window.__g; g.tp(4); g.player.pos.set(g.islands[4].cx+1,0,-1); g.spawnRobot(4); g.spawnRobot(4); });
  await page.waitForTimeout(2500); await shot('v17-a');
  await page.evaluate(() => window.__g.startLaunch());
  await page.waitForTimeout(2200); await shot('v17-b');
  await page.waitForTimeout(3500); await shot('v17-c');
  await page.waitForTimeout(6000);
  console.log(await page.evaluate(()=>JSON.stringify({win:!document.getElementById('win').classList.contains('hidden'),py:window.__g.player.pos.y})));
  await shot('v17-d');
  await page.click('#keep'); await page.waitForTimeout(1500); await shot('v17-e');
  console.log(await page.evaluate(()=>JSON.stringify({py:window.__g.player.pos.y,x:window.__g.player.pos.x,l:window.__g.G.launching})));
};
