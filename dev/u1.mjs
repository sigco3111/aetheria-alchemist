export default async (page,{shot}) => {
  for (const u of ['a','b','c']) {
    await page.goto('http://localhost:8124/index.html?q=low&bloom=0&ui='+u);
    await page.waitForFunction(() => window.__g, { timeout: 60000 }); await page.waitForTimeout(800);
    await shot('ui-'+u+'-title');
    await page.click('#play'); await page.waitForTimeout(4500); await shot('ui-'+u+'-play');
  }
};
