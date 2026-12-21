import { resolveRelative } from "../util/path"
import { findPageSlug } from "../util/resolvePageLinks"
import { parsePairings } from "../util/pairings"
import { classNames } from "../util/lang"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import style from "./styles/pairings.scss"

const Pairings: QuartzComponent = ({ fileData, allFiles, displayClass }: QuartzComponentProps) => {
  const pairings = parsePairings(fileData.frontmatter?.pairing)
  if (pairings.length === 0) return null

  return (
    <aside class={classNames(displayClass, "pairings")} aria-labelledby="pairings-title">
      <h2 id="pairings-title">Pairs well with</h2>
      <ul>
        {pairings.map(({ label, slug }) => {
          const pageSlug = findPageSlug(slug, allFiles)
          return (
            <li>
              {pageSlug ? (
                <a href={resolveRelative(fileData.slug!, pageSlug)} class="internal">
                  {label}
                </a>
              ) : (
                <span class="unresolved-link">{label}</span>
              )}
            </li>
          )
        })}
      </ul>
    </aside>
  )
}

Pairings.css = style

export default (() => Pairings) satisfies QuartzComponentConstructor
