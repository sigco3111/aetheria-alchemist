export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.click('#play'); await page.waitForTimeout(2200); await shot('m4-a');
  await page.evaluate(()=>{ window.__g.showDialog(['@g조심해! 하늘에서 낙석이 떨어져. 붉은 링을 봐!']); }); await page.waitForTimeout(600); await shot('m4-b');
};
