export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 }); await page.waitForTimeout(800);
  await page.click('#play'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const g=window.__g; g.tp(4); g.player.pos.set(g.islands[4].cx+3,0,-2); });
  await page.waitForTimeout(2000);
  await page.evaluate(() => window.__g.startLaunch());
  for (let k=0;k<8;k++){ await page.waitForTimeout(3000); const t=await page.evaluate(()=>JSON.stringify({t:window.__g.G.launching,done:window.__g.S.done,win:!document.getElementById('win').classList.contains('hidden')})); console.log(k,t); if(k==2||k==4||k==6) await shot('v13-l'+k); }
  await shot('v13-end');
};
