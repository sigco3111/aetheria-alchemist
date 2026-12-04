export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.click('#play'); await page.waitForTimeout(2000); for (let i=0;i<4;i++){ await page.click('#dlgnext'); await page.waitForTimeout(200); }
  await page.evaluate(() => { const g=window.__g; g.tp(1); g.player.pos.x=g.islands[1].cx+2; g.player.pos.z=0; g.player.stack=8; g.spawnRobot(1); g.robots[0].pos.set(g.islands[1].cx+3.5,0,0.5); g.robots[0].carry=3; g.robots[0].state='sell';
    g.spawnMeteor(1); const m=g.meteors[g.meteors.length-1]; m.x=g.islands[1].cx+3; m.z=0; });
  await page.waitForTimeout(1300); await shot('v18-a');
  await page.waitForTimeout(900); await shot('v18-b');
  console.log(await page.evaluate(()=>JSON.stringify({stack:window.__g.player.stack,carry:window.__g.robots[0].carry,stun:window.__g.robots[0].stun,pst:window.__g.player.stun})));
  await page.waitForTimeout(2500); await shot('v18-c');
  console.log(await page.evaluate(()=>JSON.stringify({stun:window.__g.robots[0].stun})));
};
