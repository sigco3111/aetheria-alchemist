export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 }); await page.waitForTimeout(800);
  await page.click('#play'); await page.waitForTimeout(2000);
  await page.evaluate(() => { window.__g.player.pos.set(2,0,-2); });
  await page.waitForTimeout(500); await shot('v10-joy');
  await page.click('#b-ctrl'); await page.waitForTimeout(300);
  const p0 = await page.evaluate(() => [window.__g.player.pos.x, window.__g.player.pos.z]);
  const vp = page.viewportSize();
  await page.mouse.click(vp.width*0.3, vp.height*0.62); await page.waitForTimeout(500); await shot('v10-tap-start');
  await page.waitForTimeout(1500); await shot('v10-tap-moving');
  const p1 = await page.evaluate(() => [window.__g.player.pos.x, window.__g.player.pos.z, window.__g.tap.tx, window.__g.tap.tz, window.__g.tap.on]);
  console.log(JSON.stringify({p0,p1}));
  await page.waitForTimeout(3000);
  console.log(JSON.stringify(await page.evaluate(() => [window.__g.player.pos.x, window.__g.player.pos.z, window.__g.tap.on])));
};
