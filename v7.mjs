export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 }); await page.waitForTimeout(800);
  await shot('v7-title');
  await page.click('#play'); await page.waitForTimeout(2000);
  await page.evaluate(() => { const g=window.__g; g.spawnRobot(0); g.spawnRobot(0); g.player.pos.set(5,0,-4); });
  await page.waitForTimeout(3500); await shot('v7-play');
  await page.evaluate(() => { const g=window.__g; g.tp(4); g.player.pos.set(g.islands[4].cx+3,0,-2); });
  await page.waitForTimeout(3500); await shot('v7-ship');
  await page.evaluate(() => window.__g.startLaunch()); await page.waitForTimeout(5500); await shot('v7-launch');
};
