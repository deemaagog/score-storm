import { expect } from "@playwright/test"
import fs from "fs"
import path from "path"
import { test } from "../parametrized-test"

// todo: move to global setup
test.beforeEach(async ({ page, renderer }) => {
  page.setViewportSize({ width: 1600, height: 800 })
  await page.goto("/")
  await page.evaluate((renderer) => {
    window.scoreStorm.setRenderer(renderer === "svg" ? window.svgRenderer : window.canvasRenderer)
  }, renderer)
})

// todo: move to global setup
test.afterEach(async ({ page }) => {
  await page.evaluate(() => {
    window.scoreStorm.render()
  })

  // Take individual screenshots for each page element
  const pageElements = await page.locator(".ss-page").all()
  expect(pageElements).toHaveLength(2)
  for (let i = 0; i < pageElements.length; i++) {
    await expect(pageElements[i]).toHaveScreenshot(`page-${i}.png`)
  }
})

test("correctly renders multi page score", async ({ page }) => {
  const inputXmlString = fs.readFileSync(path.join(__dirname, "multi-page.musicxml"), "utf8")
  await page.evaluate((xml) => {
    window.setPageLayout()
    window.scoreStorm.setScore(window.getScoreFormMusicXml(xml))
  }, inputXmlString)
})
