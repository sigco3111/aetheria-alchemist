export default async (page,{shot}) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.click('#play'); await page.waitForTimeout(6000);
  await shot('d-play');
  console.log(JSON.stringify(await page.evaluate(() => { const o=__g.player.model.obj; const THREEBox=o.children[0]; return {rs:THREEBox.scale.x, rp:THREEBox.position.y}; })));
};
