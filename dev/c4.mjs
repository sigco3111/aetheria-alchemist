export default async (page,{shot}) => {
  page.on('pageerror',e=>console.log('PAGEERR',e.message)); page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE_ERR',m.text())});
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0'); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.click('#play'); await page.waitForTimeout(1500);
  await page.evaluate(()=>{window.__g.addMoney(77); window.dispatchEvent(new Event('pagehide'));});
  await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  console.log('SAVE', await page.evaluate(()=>window.__g.S.money));
  await page.evaluate(()=>{window.__g.addMoney(5);}); 
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true}); document.dispatchEvent(new Event('visibilitychange'));});
  await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  console.log('SAVE2', await page.evaluate(()=>window.__g.S.money));
};
