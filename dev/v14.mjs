export default async (page,{shot}) => {
  page.on('dialog', d => d.dismiss());
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 }); await page.waitForTimeout(800);
  await page.evaluate(()=>localStorage.clear());
  await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 60000 }); await page.waitForTimeout(800);
  await page.click('#play'); await page.waitForTimeout(3500); await shot('v14-intro');
  for (let i=0;i<4;i++){ await page.click('#dlgnext'); await page.waitForTimeout(250); }
  console.log('dlg hidden', await page.evaluate(()=>document.getElementById('dlg').classList.contains('hidden')+' paused '+window.__g.G.paused));
  await page.evaluate(()=>window.__g.addMoney(3000)); await page.waitForTimeout(500);
  await page.click('#b-tree'); await page.waitForTimeout(400); await shot('v14-tree0');
  await (await page.$$('.tnode'))[1].click(); await (await page.$$('.tnode'))[0].click(); await page.waitForTimeout(300); await shot('v14-tree1');
  console.log(await page.evaluate(()=>JSON.stringify({tree:window.__g.S.tree,money:window.__g.S.money})));
  await page.click('#treeclose'); await page.waitForTimeout(300);
  await page.evaluate(()=>{const g=window.__g; g.S.time=800; g.S.mined=120; g.S.sold=100; g.showWin();}); await page.waitForTimeout(500); await shot('v14-win');
  await page.evaluate(()=>{delete navigator.canShare;}); await page.click('#share'); await page.waitForTimeout(800); await shot('v14-card');
};
