export default async (page,{shot}) => {
  page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url())});
  await page.goto('https://sigco3111.github.io/aetheria-alchemist/?r=10&q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.evaluate(()=>{localStorage.clear();localStorage.setItem('aeth.meta',JSON.stringify({voyages:2,shards:2}));}); await page.reload(); await page.waitForFunction(() => window.__g, { timeout: 90000 });
  await page.click('#play'); await page.waitForTimeout(2500);
  await page.evaluate(()=>{document.getElementById('dlg').classList.add('hidden');window.__g.G.dialog=false;window.__g.G.paused=false;window.__g.addMoney(30);window.__g.toast('낙석! -8 수정 · 배낭을 비웠어요',9);});
  await page.waitForTimeout(700);
  console.log(await page.evaluate(()=>{const t=document.getElementById('toast').getBoundingClientRect(),h=document.getElementById('hud-tl').getBoundingClientRect();return JSON.stringify({toastTop:t.top,hudBottom:h.bottom,badge:(document.getElementById('vbadge')||{}).textContent})}));
  await shot('live-t');
};
