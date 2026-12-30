// Run with the static server and Playwright, like browser.cjs.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");
const base = process.env.BABY_APPS_URL || "http://localhost:8000";

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:1024,height:768}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(base+"/play/index.html?app=computers");
    const subjects=await page.evaluate(()=>[...new Set([...Object.keys(PlayCatalog),...Object.keys(Experiments)])]);
    let chapters=0;
    for(const id of subjects){
      await page.goto(base+"/play/index.html?app="+id);
      const tabs=page.locator('[role="tablist"][aria-label="Chapters"] [role="tab"]');
      const total=await tabs.count();
      if(total){
        assert.equal(await page.locator('select[aria-label="Chapter"]').count(),0,id+" no duplicate chapter select");
        for(let n=0;n<total;n++){
          await tabs.nth(n).click();
          assert.equal(await page.locator(".answer-card").getAttribute("aria-expanded"),"true",id+" solution");
          assert.ok((await page.locator(".answer-card strong").innerText()).length>0,id);
          chapters++;
        }
      }
    }
    await page.goto(base+"/play/index.html?practice=linear_algebra");
    await page.locator('[role="tablist"][aria-label="Chapters"]').getByRole("tab",{name:"Matrix multiplication",exact:true}).click();
    const card=page.locator(".answer-card");
    await page.getByText("Hide solutions",{exact:true}).click();
    assert.equal(await card.getAttribute("aria-expanded"),"false");
    await card.click();
    assert.equal(await card.getAttribute("aria-expanded"),"true");
    await page.getByText("New game ↻").click();
    assert.equal(await card.getAttribute("aria-expanded"),"false");
    console.log("PASS",chapters,"chapter launches and solution controls");

    await page.goto(base+"/baby_reader/index.html");
    await page.getByLabel("Language",{exact:true}).selectOption("zh");
    await page.getByRole("button",{name:"My books"}).click();
    const upload=page.getByLabel("Import Markdown or library backup");
    const picture="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jMwoAAAAASUVORK5CYII=";
    await upload.setInputFiles({name:"猫.md",mimeType:"text/markdown",buffer:Buffer.from("# 小猫回家\n![猫]("+picture+")\n小猫回家了。\n---\n门开了。")});
    await page.getByText("Imported 1 stories.").waitFor({state:"attached"});
    const download=page.waitForEvent("download");
    await page.getByText("Export my books").click();
    const backup=JSON.parse(fs.readFileSync(await (await download).path(),"utf8"));
    assert.equal(backup.books[0].zh.pages.length,2);
    assert.equal(backup.books[0].images[0],picture);
    await page.reload();
    await page.getByLabel("Find a book").fill("小猫回家");
    await page.locator(".book-cover").first().click();
    assert.equal(await page.locator(".book-text").innerText(),"小猫回家了。");
    await page.getByText("Page →",{exact:true}).click();
    assert.equal(await page.locator(".book-text").innerText(),"门开了。");
    const other=await browser.newPage();
    await other.goto(base+"/baby_reader/index.html");
    await other.getByRole("button",{name:"My books"}).click();
    await other.getByLabel("Import Markdown or library backup").setInputFiles({name:"library.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(backup))});
    await other.getByText("Imported 1 stories.").waitFor({state:"attached"});
    await other.getByText("Done",{exact:true}).click();
    await other.getByLabel("Language",{exact:true}).selectOption("zh");
    await other.getByLabel("Find a book").fill("小猫回家");
    assert.equal(await other.locator(".book-cover").count(),1);
    assert.deepEqual(errors,[]);
    console.log("PASS illustrated Markdown import, persistence, pagination and JSON restoration in a fresh browser context");
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
