export default async (page) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.click('#play'); await page.waitForTimeout(4000);
  console.log(JSON.stringify(await page.evaluate(() => { const o=__g.player.model.obj; const b=new (o.position.constructor)(); let meshes=[]; o.traverse(c=>{ if(c.isMesh||c.isSkinnedMesh) meshes.push([c.name,c.visible,c.type,c.frustumCulled, c.material&&c.material.color&&c.material.color.getHexString(), c.material&&c.material.transparent, c.material&&c.material.opacity]); }); return {pos:o.position.toArray(), scale:o.scale.toArray(), vis:o.visible, parent:o.parent&&o.parent.type, meshes, pp:[__g.player.pos.x,__g.player.pos.y,__g.player.pos.z]}; })));
};
