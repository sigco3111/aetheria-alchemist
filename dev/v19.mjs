export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.click('#play'); await page.waitForTimeout(2000); for (let i=0;i<4;i++){ await page.click('#dlgnext'); await page.waitForTimeout(200); }
  await page.evaluate(() => { const g=window.__g; g.tp(1); g.player.pos.x=g.islands[1].cx+2; g.player.pos.z=0; g.player.stack=8; g.spawnRobot(1); const r=g.robots[g.robots.length-1]; r.pos.set(g.islands[1].cx+3.5,0,0.5); r.carry=3; r.state='sell'; window.__r=r;
    g.spawnMeteor(1); const m=g.meteors[g.meteors.length-1]; m.x=g.islands[1].cx+3; m.z=0; });
  for (let i=0;i<14;i++){ await page.waitForTimeout(400); const o=await page.evaluate(()=>{const g=window.__g; if(!g.meteors[0].hit){window.__r.pos.set(g.meteors[0].x+0.5,0,0.3);}return JSON.stringify({n:g.meteors.length,t:g.meteors[0]&&g.meteors[0].t,hit:g.meteors[0]&&g.meteors[0].hit,stack:g.player.stack,carry:window.__r.carry,rs:window.__r.stun})}); console.log(o); if(i==4) await shot('v19-a'); if(i==5) await shot('v19-b'); if(i==10) await shot('v19-c'); }
};
