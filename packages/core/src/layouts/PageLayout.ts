import { ILayout, PageMargins, PageSize } from "./ILayout"

export interface PageLayoutOptions {
  /** Page size in mm, A4 by default */
  pageSize?: PageSize
  /** Page margins in mm, 15 on each side by default */
  margins?: Partial<PageMargins>
  /** Staff space (distance between two adjacent staff lines) in mm, 1.75 by default (a 7 mm staff) */
  staffSpace?: number
}

const A4: PageSize = { width: 210, height: 297 }
const DEFAULT_MARGINS: PageMargins = { top: 15, right: 15, bottom: 15, left: 15 }
const DEFAULT_STAFF_SPACE = 1.75

/**
 * Multi page layout. The page and the staff size are described in mm and scaled to fill the container width.
 */
export class PageLayout implements ILayout {
  private pageSize: PageSize
  private margins: PageMargins
  private staffSpace: number

  constructor(options: PageLayoutOptions = {}) {
    this.pageSize = options.pageSize ?? A4
    this.margins = { ...DEFAULT_MARGINS, ...options.margins }
    this.staffSpace = options.staffSpace ?? DEFAULT_STAFF_SPACE
  }

  getPageDimensions(containerWidth: number): PageSize {
    return { width: containerWidth, height: this.pageSize.height * this.getPxPerMm(containerWidth) }
  }

  getPageMargins(containerWidth: number): PageMargins {
    const pxPerMm = this.getPxPerMm(containerWidth)
    return {
      top: this.margins.top * pxPerMm,
      right: this.margins.right * pxPerMm,
      bottom: this.margins.bottom * pxPerMm,
      left: this.margins.left * pxPerMm,
    }
  }

  getStaffSpace(containerWidth: number): number {
    return this.staffSpace * this.getPxPerMm(containerWidth)
  }

  private getPxPerMm(containerWidth: number): number {
    return containerWidth / this.pageSize.width
  }
}
