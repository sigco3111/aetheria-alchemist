export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 }); await page.waitForTimeout(800);
  await page.click('#play'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const g=window.__g; g.spawnRobot(0); g.spawnRobot(0); g.player.pos.set(2,0,-2); });
  await page.waitForTimeout(1000); await shot('v8-idle');
  await page.keyboard.down('d'); await page.waitForTimeout(700); await shot('v8-walk1'); await page.waitForTimeout(260); await shot('v8-walk2');
  await page.keyboard.up('d');
  console.log(await page.evaluate(() => JSON.stringify({cur: window.__g.player.cur, anims: Object.keys(window.__g.player.anims||{}), r: window.__g.robots.map(r=>r.cur+':'+Object.keys(r.anims))})));
};
