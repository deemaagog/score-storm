import ScoreStorm, { IRenderer, IGraphical, PageParameters } from "@score-storm/core"
import { GlobalFonts, SvgExportFlag } from "@napi-rs/canvas"
import { Page, SvgFlagOrUndefined } from "./Page"

type NodeSkiaRendererOptions<TSvgFlag extends SvgFlagOrUndefined = undefined> = {
  width: number
  svgExportFlag?: TSvgFlag
}

export class NodeSkiaRenderer<TSvgFlag extends SvgFlagOrUndefined = undefined> implements IRenderer {
  containerWidth: number
  isInitialized: boolean = false
  svgExportFlag?: TSvgFlag
  pages: Page<TSvgFlag>[] = []
  currentPage: Page<TSvgFlag> | null = null

  constructor(opts: NodeSkiaRendererOptions<TSvgFlag>) {
    this.containerWidth = opts.width
    this.svgExportFlag = opts.svgExportFlag
  }

  getContainerWidth() {
    return this.containerWidth
  }

  init(_scoreStorm: ScoreStorm) {
    this.isInitialized = true
  }

  destroy() {
    this.isInitialized = false
  }

  createPage(parameters: PageParameters) {
    const page = new Page<TSvgFlag>(this.svgExportFlag)
    page.setup(parameters)
    this.pages.push(page)
    this.currentPage = page

    // // create white background
    this.setColor("white")
    this.drawRect(0, 0, parameters.width, parameters.height)
  }

  clear() {}

  postRender(): void {}

  setColor(color: string) {
    this.currentPage!.context.fillStyle = color
  }

  getColor(): string {
    return this.currentPage!.context.fillStyle as string
  }

  drawRect(x: number, y: number, width: number, height: number) {
    this.currentPage!.context.fillRect(x, y, width, height)
  }

  drawCircle(x: number, y: number, radius: number) {
    this.currentPage!.context.beginPath()
    this.currentPage!.context.arc(x, y, radius, 0, 2 * Math.PI)
    this.currentPage!.context.fill()
  }

  drawPolygon(points: [number, number][]) {
    const { context } = this.currentPage!
    context.beginPath()
    points.forEach(([x, y], i) => (i === 0 ? context.moveTo(x, y) : context.lineTo(x, y)))
    context.closePath()
    context.fill()
  }

  drawGlyph(glyph: string, x: number, y: number) {
    this.currentPage!.context.fillText(glyph, x, y)
  }

  renderInGroup(_: IGraphical, renderCallback: () => void) {
    renderCallback()
  }
}

export default NodeSkiaRenderer
export { GlobalFonts, SvgExportFlag }
