export default async (page,{shot}) => {
  const errs=[]; page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url())});
  await page.goto('https://sigco3111.github.io/aetheria-alchemist/?r=9&q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.click('#play'); await page.waitForTimeout(2500); await shot('L-a');
  await page.evaluate(()=>document.getElementById('dlgnext').click()); await page.waitForTimeout(400);
  await page.evaluate(()=>document.getElementById('dlgnext').click()); await page.waitForTimeout(500); await shot('L-b');
  console.log(await page.evaluate(()=>[document.getElementById('dport').getAttribute('src'),document.getElementById('dport').naturalWidth,window.__g.VERSION||''].join(' ')));
};
