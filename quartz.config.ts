import { QuartzConfig } from "./quartz/cfg"
import * as Plugin from "./quartz/plugins"
import { CustomOgImages } from "./quartz/plugins/emitters/ogImage"

const isDev = process.env.QUARTZ_DEV === "1"

/**
 * Quartz 4 Configuration
 *
 * See https://quartz.jzhao.xyz/configuration for more information.
 */
const config: QuartzConfig = {
  configuration: {
    pageTitle: "Northeast Larder",
    pageTitleSuffix: " | Northeast Larder",
    siteTagline: "Fermentation & Regional Food Lab",
    enableSPA: true,
    enablePopovers: true,
    analytics: {
      provider: "google",
      tagId: "G-2SG4LGTEHC",
    },
    locale: "en-US",
    baseUrl: "northeastlarder.com",
    ignorePatterns: ["private", "templates", ".obsidian"],
    defaultDateType: "modified",
    theme: {
      fontOrigin: "googleFonts",
      // Keep builds independent of the Google Fonts fetch; the deployed site loads the stylesheet from the CDN.
      cdnCaching: true,
      // Newsreader throughout; mono for code
      typography: {
        title: {
          name: "Newsreader",
          weights: [400, 500],
        },
        header: {
          name: "Newsreader",
          weights: [400, 500, 600],
          includeItalic: true,
        },
        body: {
          name: "Newsreader",
          weights: [400, 500, 600],
          includeItalic: true,
        },
        code: "IBM Plex Mono",
      },
      colors: {
        lightMode: {
          light: "#fefdfb",
          lightgray: "#f8f5ef",
          gray: "#d8cbb8",
          darkgray: "#3a3430",
          dark: "#000000",
          secondary: "#473d33",
          tertiary: "#a1887f",
          highlight: "rgba(188, 174, 153, 0.3)",
          textHighlight: "#fffacd88",
        },
      },
    },
  },
  plugins: {
    transformers: [
      Plugin.FrontMatter(),
      Plugin.CreatedModifiedDate({
        priority: ["frontmatter", "git", "filesystem"],
      }),
      Plugin.MultiColumnTransformer(),
      Plugin.SyntaxHighlighting({
        theme: {
          light: "github-light",
          dark: "github-dark",
        },
        keepBackground: false,
      }),
      Plugin.ObsidianFlavoredMarkdown({ enableInHtmlEmbed: false, mermaid: false }),
      Plugin.GitHubFlavoredMarkdown(),
      Plugin.TableOfContents(),
      Plugin.CrawlLinks({ markdownLinkResolution: "shortest" }),
      Plugin.PairingLinks(),
      Plugin.Description(),
      Plugin.CardListTransformer(),
      Plugin.ImageSEO(),
    ],
    filters: [Plugin.RemoveDrafts()],
    emitters: [
      Plugin.AliasRedirects(),
      Plugin.ComponentResources(),
      Plugin.ContentPage(),
      Plugin.FolderPage(),
      Plugin.TagPage(),
      Plugin.ContentIndex({
        enableSiteMap: true,
        enableRSS: true,
        // The feed carries the lab's own posts, not ingredient and source note edits.
        rssTags: ["BLOG", "PROJECT", "EXPERIMENT", "RECIPE", "EVENT"],
      }),
      Plugin.Assets(),
      Plugin.Static(),
      Plugin.NotFoundPage(),
      Plugin.Favicon(),

      // OG images are slow to generate (~12s for this site). Skip in local dev.
      ...(isDev
        ? []
        : [
            CustomOgImages({
              colorScheme: "lightMode",
              width: 1200,
              height: 630,
              excludeRoot: false,
            }),
          ]),
    ],
  },
}

export default config
