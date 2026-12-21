import { Root } from "hast"
import { visit } from "unist-util-visit"
import { QuartzPluginData } from "../plugins/vfile"
import { FullSlug, resolveRelative, simplifySlug } from "./path"

type SlugIndex = { exact: Set<string>; byLowercase: Map<string, FullSlug> }

const indexCache = new WeakMap<QuartzPluginData[], SlugIndex>()

function getSlugIndex(allFiles: QuartzPluginData[]): SlugIndex {
  const cached = indexCache.get(allFiles)
  if (cached) return cached

  const exact = new Set<string>()
  const byLowercase = new Map<string, FullSlug>()
  // Aliases first, so a real page always wins over an alias of the same name.
  for (const file of allFiles) {
    for (const alias of file.aliases ?? []) byLowercase.set(alias.toLowerCase(), file.slug!)
  }
  for (const file of allFiles) {
    exact.add(file.slug!)
    byLowercase.set(file.slug!.toLowerCase(), file.slug!)
  }

  const index = { exact, byLowercase }
  indexCache.set(allFiles, index)
  return index
}

/** The published page a slug leads to (following aliases, ignoring case), if there is one. */
export function findPageSlug(slug: string, allFiles: QuartzPluginData[]): FullSlug | undefined {
  const index = getSlugIndex(allFiles)
  if (index.exact.has(slug)) return slug as FullSlug
  return index.byLowercase.get(slug.toLowerCase())
}

/**
 * Links to notes that aren't published yet become muted text instead of leading
 * to a 404. Links that only match by alias or letter case go straight to the page.
 */
export function resolvePageLinks(root: Root, slug: FullSlug, allFiles: QuartzPluginData[]) {
  visit(root, "element", (node) => {
    if (node.tagName !== "a") return
    const target = node.properties["data-slug"] ?? node.properties.dataSlug
    const href = node.properties.href
    if (typeof target !== "string" || typeof href !== "string") return
    // Tag listings and attachments are published but have no source note.
    if (target === "" || target === "tags" || /^(tags|assets|static)\//i.test(target)) return

    const page = findPageSlug(target, allFiles)
    if (!page) {
      node.tagName = "span"
      node.properties = { className: ["unresolved-link"] }
    } else if (page !== target) {
      const hash = href.includes("#") ? href.slice(href.indexOf("#")) : ""
      node.properties.href = resolveRelative(slug, simplifySlug(page)) + hash
      node.properties["data-slug"] = page
    }
  })
}
