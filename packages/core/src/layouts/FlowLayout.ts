import { ILayout, PageMargins, PageSize } from "./ILayout"

export class FlowLayout implements ILayout {
  getPageDimensions(containerWidth: number): PageSize {
    return { width: containerWidth, height: Infinity }
  }

  getPageMargins(): PageMargins {
    return { top: 0, right: 0, bottom: 0, left: 0 }
  }
}
