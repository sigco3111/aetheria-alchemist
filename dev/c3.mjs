const U='https://sigco3111.github.io/aetheria-alchemist/?r=11&q=low&bloom=0';
export default async (page,{shot}) => {
  page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url())});
  page.on('pageerror',e=>console.log('PAGEERR',e.message)); page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE_ERR',m.text())});
  await page.goto(U); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.click('#play'); await page.waitForTimeout(2200); await shot('p1-dialog');
  await page.evaluate(()=>{for(let i=0;i<4;i++)document.getElementById('dlgnext').click();});
  await page.evaluate(()=>{window.__g.addMoney(77);}); await page.waitForTimeout(2500); await shot('p2-play');
  await page.evaluate(()=>window.__g.tp(2)); await page.waitForTimeout(2500); await shot('p3-fire');
  await page.waitForTimeout(3500);
  const before=await page.evaluate(()=>window.__g.S.money);
  await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  console.log('SAVE', before, await page.evaluate(()=>window.__g.S.money), 'resetBtn', await page.evaluate(()=>!!document.getElementById('reset')));
};
