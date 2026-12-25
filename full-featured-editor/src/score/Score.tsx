import { useContext, useEffect, useRef } from "react"
import cx from "classnames"
import { FlowLayout, PageLayout } from "@score-storm/core"
import { ScoreStormContext } from "../ScoreStormProvider"
// import Renderer from "@score-storm/svg-renderer"
import Renderer from "@score-storm/canvas-renderer"
import { Cursor } from "./Cursor"
import { debounce } from "../utils"
import { LayoutMode } from "../LayoutSwitcher"
import styles from "./Score.module.css"

// px, the staff size the editor has always used in flow mode
const FLOW_STAFF_SPACE = 11.2

export const Score = ({ layout }: { layout: LayoutMode }) => {
  const rootElementRef = useRef<HTMLDivElement>(null)
  const { scoreStorm } = useContext(ScoreStormContext)

  useEffect(() => {
    scoreStorm.setRenderer(new Renderer(rootElementRef.current!))
  }, [])

  // Runs after the layout styles are applied, so the score is rendered with the final container width
  useEffect(() => {
    scoreStorm.setLayout(layout === "page" ? new PageLayout() : new FlowLayout({ staffSpace: FLOW_STAFF_SPACE }))
    scoreStorm.render()
  }, [scoreStorm, layout])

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
