import { i18n } from "../i18n"
import { FullSlug, getFileExtension, joinSegments, pathToRoot } from "../util/path"
import { CSSResourceToStyleElement, JSResourceToScriptElement } from "../util/resources"
import { googleFontHref, googleFontSubsetHref } from "../util/theme"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { unescapeHTML } from "../util/escape"
import { extractRecipe } from "../util/recipeData"
import { Root } from "hast"
import { CustomOgImagesEmitterName } from "../plugins/emitters/ogImage"
export default (() => {
  const Head: QuartzComponent = ({
    cfg,
    fileData,
    externalResources,
    ctx,
    tree,
  }: QuartzComponentProps) => {
    const titleSuffix = cfg.pageTitleSuffix ?? ""

    // Create SEO-optimized titles
    const baseTitle = fileData.frontmatter?.title ?? i18n(cfg.locale).propertyDefaults.title
    const tags = fileData.frontmatter?.tags || []

    let title: string
    if (fileData.slug === "index") {
      title = cfg.siteTagline ? `${cfg.pageTitle} | ${cfg.siteTagline}` : cfg.pageTitle
    } else if (fileData.slug?.startsWith("tags/")) {
      // Several tags share a name with a note (Miso, Amazake, Shio Koji)
      title = `${baseTitle}: All Notes${titleSuffix}`
    } else {
      // Create descriptive titles based on content type and tags
      let titleContext = ""

      if (tags.includes("RECIPE")) {
        titleContext = "Recipe"
      } else if (tags.includes("PROJECT")) {
        titleContext = "Project"
      } else if (tags.includes("EXPERIMENT")) {
        titleContext = "Experiment"
      } else if (tags.includes("TECHNIQUE")) {
        titleContext = "Technique"
      } else if (tags.includes("BLOG")) {
        titleContext = "Blog"
      } else if (tags.includes("EVENT")) {
        titleContext = "Event"
      }

      if (titleContext) {
        title = `${baseTitle} ${titleContext}${titleSuffix}`
      } else {
        title = `${baseTitle}${titleSuffix}`
      }

      // Ensure title is within optimal SEO length (50-60 chars) while being descriptive
      if (title.length > 60) {
        title = baseTitle + titleSuffix
      }
    }
    const description =
      fileData.frontmatter?.socialDescription ??
      fileData.frontmatter?.description ??
      unescapeHTML(fileData.description?.trim() ?? i18n(cfg.locale).propertyDefaults.description)

    const { css, js, additionalHead } = externalResources

    // Link previews already show the site name (og:site_name) and domain, so
    // the social title is just the page name — the SEO suffix only gets it cut off.
    const socialTitle = fileData.slug === "index" ? cfg.pageTitle : baseTitle
    const articleTags = ["BLOG", "RECIPE", "EXPERIMENT", "PROJECT", "EVENT", "TECHNIQUE"]
    const ogType = tags.some((tag: string) => articleTags.includes(tag)) ? "article" : "website"

    const url = new URL(`https://${cfg.baseUrl ?? "example.com"}`)
    const path = url.pathname as FullSlug
    const baseDir = fileData.slug === "404" ? path : pathToRoot(fileData.slug!)
    const iconPath = joinSegments(baseDir, "favicon.ico")

    // Url of current page
    const socialUrl =
      fileData.slug === "404" ? url.toString() : joinSegments(url.toString(), fileData.slug!)

    const usesCustomOgImage = ctx.cfg.plugins.emitters.some(
      (e) => e.name === CustomOgImagesEmitterName,
    )
    const ogImageDefaultPath = `https://${cfg.baseUrl}/static/og-image.webp`

    // (svgFavicon removed — we now use an external file)

    return (
      <head>
        <title>{title}</title>
        <meta charSet="utf-8" />
        {cfg.theme.cdnCaching && cfg.theme.fontOrigin === "googleFonts" && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" />
            <link rel="stylesheet" href={googleFontHref(cfg.theme)} />
            {cfg.theme.typography.title && (
              <link rel="stylesheet" href={googleFontSubsetHref(cfg.theme, cfg.pageTitle)} />
            )}
          </>
        )}
        {/*
          No preconnect to cdnjs: the only thing that loads from it is the mermaid
          bundle in mermaid.inline.ts, and mermaid is disabled in quartz.config.ts.
          Re-add this if mermaid (or anything else on cdnjs) is ever turned back on.
        */}
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />

        <meta property="og:site_name" content={cfg.pageTitle}></meta>
        <meta property="og:title" content={socialTitle} />
        <meta property="og:type" content={ogType} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={socialTitle} />
        <meta name="twitter:description" content={description} />
        <meta property="og:description" content={description} />
        <meta property="og:image:alt" content={description} />

        {!usesCustomOgImage && (
          <>
            <meta property="og:image" content={ogImageDefaultPath} />
            <meta property="og:image:url" content={ogImageDefaultPath} />
            <meta name="twitter:image" content={ogImageDefaultPath} />
            <meta
              property="og:image:type"
              content={`image/${(getFileExtension(ogImageDefaultPath) ?? ".png").slice(1)}`}
            />
          </>
        )}

        {cfg.baseUrl && (
          <>
            <meta property="twitter:domain" content={cfg.baseUrl}></meta>
            <meta property="og:url" content={socialUrl}></meta>
            <meta property="twitter:url" content={socialUrl}></meta>
            <link rel="canonical" href={socialUrl} />
          </>
        )}

        {/* Favicon file (external SVG) */}
        <link rel="icon" href={iconPath} type="image/x-icon" />
        <meta name="description" content={description} />
        <meta name="generator" content="Quartz" />

        {/* Structured Data for Recipes */}
        {(() => {
          const tags = fileData.frontmatter?.tags || []
          const isRecipe = tags.includes("RECIPE")

          if (!isRecipe) return null

          const frontmatter = fileData.frontmatter || ({} as any)
          const { ingredients, steps } = extractRecipe(tree as Root)
          const recipeData = {
            "@context": "https://schema.org/",
            "@type": "Recipe",
            name: baseTitle,
            image: new URL(
              fileData.cardImage ??
                (usesCustomOgImage ? `/${fileData.slug}-og-image.webp` : "/static/og-image.webp"),
              url,
            ).href,
            description: description,
            author: {
              "@type": "Organization",
              name: "Northeast Larder",
              url: "https://northeastlarder.com",
            },
            publisher: {
              "@type": "Organization",
              name: "Northeast Larder",
              url: "https://northeastlarder.com",
            },
            ...(frontmatter.date && { datePublished: frontmatter.date }),
            ...(ingredients.length > 0 && { recipeIngredient: ingredients }),
            ...(steps.length > 0 && { recipeInstructions: steps }),
            recipeCategory: frontmatter.category || "Fermentation",
            keywords: frontmatter.keywords || tags.join(", "),
            ...(frontmatter.prep_time && { prepTime: `PT${frontmatter.prep_time}` }),
            ...(frontmatter.cook_time && { cookTime: `PT${frontmatter.cook_time}` }),
            ...(frontmatter.servings && { recipeYield: frontmatter.servings }),
          }

          return (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(recipeData, null, 2) }}
            />
          )
        })()}

        {css.map((resource) => CSSResourceToStyleElement(resource, true))}
        {js
          .filter((resource) => resource.loadTime === "beforeDOMReady")
          .map((res) => JSResourceToScriptElement(res, true))}
        {additionalHead.map((resource) => {
          if (typeof resource === "function") {
            return resource(fileData)
          } else {
            return resource
          }
        })}
      </head>
    )
  }

  return Head
}) satisfies QuartzComponentConstructor
