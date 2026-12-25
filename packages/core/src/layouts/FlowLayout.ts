import { ILayout, PageMargins, PageSize } from "./ILayout"

// px, the same size the default score has always been rendered at
const DEFAULT_STAFF_SPACE = 16

export interface FlowLayoutOptions {
  /** Staff space in px, 16 by default */
  staffSpace?: number
}

export class FlowLayout implements ILayout {
  private staffSpace: number

  constructor(options: FlowLayoutOptions = {}) {
    this.staffSpace = options.staffSpace ?? DEFAULT_STAFF_SPACE
  }

  getPageDimensions(containerWidth: number): PageSize {
    return { width: containerWidth, height: Infinity }
  }

  getPageMargins(): PageMargins {
    return { top: 0, right: 0, bottom: 0, left: 0 }
  }

  getStaffSpace(): number {
    return this.staffSpace
  }
}
