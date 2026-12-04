export default async (page) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.click('#play'); await page.waitForTimeout(3000);
  console.log(JSON.stringify(await page.evaluate(() => { const o=__g.player.model.obj; const out=[]; o.updateMatrixWorld(true); o.traverse(c=>{ if(c.isSkinnedMesh||c.name==='Pistol'){ c.geometry.computeBoundingBox(); out.push([c.name,c.geometry.boundingBox.min.toArray().map(v=>+v.toFixed(2)),c.geometry.boundingBox.max.toArray().map(v=>+v.toFixed(2)),c.scale.toArray(),c.position.toArray().map(v=>+v.toFixed(2)), c.parent.name, c.parent.scale.toArray()]); } }); return {out, rootscale:o.children[0].scale.toArray(), rootpos:o.children[0].position.toArray(), names:o.children[0].children.map(x=>x.name+':'+x.type)}; })));
};
