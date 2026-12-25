import { useContext, useEffect, useRef } from "react"
import cx from "classnames"
import { FlowLayout, PageLayout } from "@score-storm/core"
import { ScoreStormContext } from "../ScoreStormProvider"
// import Renderer from "@score-storm/svg-renderer"
import Renderer from "@score-storm/canvas-renderer"
import { Cursor } from "./Cursor"
import { debounce } from "../utils"
import { useAppearance } from "../AppearanceProvider"
import styles from "./Score.module.css"

export const Score = () => {
  const rootElementRef = useRef<HTMLDivElement>(null)
  const { scoreStorm } = useContext(ScoreStormContext)
  const { layout, flowStaffSpace, pageStaffSpace } = useAppearance()

  useEffect(() => {
    scoreStorm.setRenderer(new Renderer(rootElementRef.current!))
  }, [])

  // Runs after the layout styles are applied, so the score is rendered with the final container width
  useEffect(() => {
    scoreStorm.setLayout(
      layout === "page"
        ? new PageLayout({ staffSpace: pageStaffSpace })
        : new FlowLayout({ staffSpace: flowStaffSpace }),
    )
    scoreStorm.render()
  }, [scoreStorm, layout, flowStaffSpace, pageStaffSpace])

  // Add resize observer logic
  useEffect(() => {
    if (!rootElementRef.current) return
    let didInitial = false
    const debouncedRender = debounce(() => {
      scoreStorm.render()
    }, 100)
    const handleResize = () => {
      if (!didInitial) {
        didInitial = true
        return
      }
      debouncedRender()
    }
    const observer = new window.ResizeObserver(handleResize)
    observer.observe(rootElementRef.current)
    return () => {
      observer.disconnect()
    }
  }, [scoreStorm])

  return (
    <div className={cx(styles.wrapper, { [styles.paged]: layout === "page" })}>
      <div className={styles.container} ref={rootElementRef}>
        <Cursor />
      </div>
    </div>
  )
}
