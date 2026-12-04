const U='https://sigco3111.github.io/aetheria-alchemist/?r=11&q=low&bloom=0';
export default async (page,{shot}) => {
  page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url())});
  page.on('pageerror',e=>console.log('PAGEERR',e.message));
  await page.goto(U); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.click('#play'); await page.waitForTimeout(2200); await shot('s2-dialog');
  await page.evaluate(()=>{const g=window.__g; for(let i=0;i<4;i++)document.getElementById('dlgnext').click();});
  await page.evaluate(()=>{const g=window.__g; g.addMoney(400); g.player.stack=0;}); await page.waitForTimeout(1500); await shot('s1-play');
  await page.evaluate(()=>window.__g.openTree()); await page.waitForTimeout(700); await shot('s3-notes');
};
