export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.click('#play'); await page.waitForTimeout(2200); for (let i=0;i<4;i++){ await page.click('#dlgnext'); await page.waitForTimeout(200); }
  await page.evaluate(()=>{const g=window.__g; g.S.time=900; g.showWin();}); await page.waitForTimeout(300);
  await page.click('#voyage'); await page.waitForTimeout(300); await shot('v16-summary');
  await Promise.all([page.waitForNavigation(), page.click('#vgo')]);
  await page.waitForFunction(() => window.__g, { timeout: 60000 }); await page.waitForTimeout(500);
  await page.click('#play'); await page.waitForTimeout(2800); await shot('v16-dialog');
  await page.click('#dlgnext'); await page.waitForTimeout(200); await page.click('#dlgnext'); await page.waitForTimeout(800); await shot('v16-toast');
  console.log(await page.evaluate(()=>document.getElementById('vbadge').textContent));
  await page.click('#vbadge'); await page.waitForTimeout(500); await shot('v16-badge');
};
