export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 }); await page.waitForTimeout(800);
  await page.click('#play'); await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__g.player.pos.set(-5,0,-3); });
  await page.waitForTimeout(3500); await shot('v12-workshop');
  await page.evaluate(() => { const g=window.__g; g.tp(4); g.player.pos.set(g.islands[4].cx+3,0,-2); });
  await page.waitForTimeout(2500);
  await page.evaluate(() => window.__g.startLaunch());
  await page.waitForTimeout(5000); await shot('v12-launch-a');
  await page.waitForTimeout(2500); await shot('v12-launch-b');
  await page.waitForTimeout(3500); await shot('v12-launch-c');
  console.log(await page.evaluate(() => JSON.stringify({win: !document.getElementById('win').classList.contains('hidden'), done: window.__g.S.done})));
};
