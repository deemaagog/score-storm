import { expect } from "@playwright/test"
import fs from "fs"
import path from "path"
import { test } from "../parametrized-test"

// todo: move to global setup
test.beforeEach(async ({ page, renderer }) => {
  page.setViewportSize({ width: 2800, height: 800 })
  await page.goto("/")
  await page.evaluate((renderer) => {
    window.scoreStorm.setRenderer(renderer === "svg" ? window.svgRenderer : window.canvasRenderer)
    window.scoreStorm.setSettings({ debug: { bBoxes: true } })
  }, renderer)
})

// todo: move to global setup
test.afterEach(async ({ page }) => {
  await page.evaluate(() => {
    window.scoreStorm.render()
  })

  await expect(page.locator(".ss-page")).toHaveScreenshot()
})

test("stave is correctly vertically positioned", async ({ page }) => {
  const inputXmlString = fs.readFileSync(path.join(__dirname, "stave-positioning.musicxml"), "utf8")
  await page.evaluate((xml) => {
    window.scoreStorm.setScore(window.getScoreFormMusicXml(xml))
  }, inputXmlString)
})
