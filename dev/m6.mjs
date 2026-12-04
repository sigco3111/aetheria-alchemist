export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.evaluate(()=>localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.click('#play'); await page.waitForTimeout(2000); await page.evaluate(()=>{document.getElementById('dlg').classList.add('hidden');window.__g.G.dialog=false;window.__g.G.paused=false;});
  await page.evaluate(()=>{window.__g.META.voyages=2; window.__g.META.shards=2; window.__g.addMoney(30); });
  await page.evaluate(()=>{ window.__g.toast ? window.__g.toast('낙석! -8 수정 · 배낭을 비웠어요',9) : 0; });
  await page.waitForTimeout(600);
  console.log(await page.evaluate(()=>{const t=document.getElementById('toast').getBoundingClientRect(),h=document.getElementById('hud-tl').getBoundingClientRect(),r=document.querySelector('#hud-tr, #hud-tr .panel')?.getBoundingClientRect();return JSON.stringify({toast:[t.top,t.bottom,t.left,t.right],hud:[h.top,h.bottom,h.right],hasToastFn:!!window.__g.toast})}));
  await shot('t-a');
};
