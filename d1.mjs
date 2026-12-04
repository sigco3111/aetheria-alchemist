export default async (page, { shot }) => {
  await page.goto('http://localhost:8124/index.html?q=low&bloom=0');
  await page.waitForFunction(() => window.__g, { timeout: 60000 });
  await page.click('#play');
  await page.waitForTimeout(12000);
  await shot('d-play');
  console.log(JSON.stringify(await page.evaluate(() => { const g=__g; let meshes=0, vis=0, tris=0, lights=0; g.scene.traverse(o=>{ if(o.isMesh){meshes++; if(o.visible) vis++;} if(o.isLight) lights++;}); const i=g.renderer.info; return { cam:g.camera.position.toArray().map(v=>+v.toFixed(1)), pl:[g.player.pos.x,g.player.pos.z], meshes, vis, lights, calls:i.render.calls, tris:i.render.triangles, geos:i.memory.geometries, progs:i.programs.length, fps:g.G.fps }; })));
};
