const U='https://sigco3111.github.io/aetheria-alchemist/?r=11&q=low&bloom=0';
export default async (page,{shot}) => {
  page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url())});
  page.on('pageerror',e=>console.log('PAGEERR',e.message));
  await page.goto(U); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.click('#play'); await page.waitForTimeout(2000);
  await page.evaluate(()=>{for(let i=0;i<4;i++)document.getElementById('dlgnext').click();});
  await page.evaluate(()=>{const g=window.__g; g.tp(1); g.player.pos.x=g.islands[1].cx+2; g.player.pos.z=0; g.spawnMeteor(1); const m=g.meteors[g.meteors.length-1]; m.x=g.islands[1].cx+5; m.z=1;});
  await page.waitForTimeout(1200); await shot('s4-meteor');
  await page.evaluate(()=>{const g=window.__g; g.tp(4); g.spawnRobot(4); g.spawnRobot(4); g.startLaunch();});
  await page.waitForTimeout(5500); await shot('s5-takeoff');
  await page.waitForTimeout(6500);
  await page.evaluate(()=>window.__g.showWin()); await page.waitForTimeout(800); await shot('s6-win');
};
