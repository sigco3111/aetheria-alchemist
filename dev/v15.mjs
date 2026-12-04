export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.click('#play'); await page.waitForTimeout(2200); for (let i=0;i<4;i++){ await page.click('#dlgnext'); await page.waitForTimeout(200); }
  await page.evaluate(()=>{const g=window.__g; g.S.time=900; g.S.tree.market=2; g.S.money=500; g.showWin();}); await page.waitForTimeout(300);
  await Promise.all([page.waitForNavigation(), page.click('#voyage')]);
  await page.waitForFunction(() => window.__g, { timeout: 60000 }); await page.waitForTimeout(500);
  console.log(await page.evaluate(()=>JSON.stringify({meta:window.__g.META,tree:window.__g.S.tree,money:window.__g.S.money, bridge:window.__g.rings.find(r=>r.kind==='bridge').cost})));
  await shot('v15-title2'); await page.click('#play'); await page.waitForTimeout(3000);
  console.log(await page.evaluate(()=>document.getElementById('dlg').classList.contains('hidden')));
};
