export interface PageSize {
  width: number
  height: number
}

export interface PageMargins {
  top: number
  right: number
  bottom: number
  left: number
}

export interface ILayout {
  /** Page size in px */
  getPageDimensions(containerWidth: number): PageSize
  /** Page margins in px */
  getPageMargins(containerWidth: number): PageMargins
  /** Staff space (distance between two adjacent staff lines) in px */
  getStaffSpace(containerWidth: number): number
}
