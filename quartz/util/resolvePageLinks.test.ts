import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { Element, Root } from "hast"
import { QuartzPluginData } from "../plugins/vfile"
import { FullSlug } from "./path"
import { resolvePageLinks } from "./resolvePageLinks"

const files = [
  { slug: "Koji" },
  { slug: "Camellia-sinensis", aliases: ["tea"] },
] as unknown as QuartzPluginData[]

function resolve(target: string, href = `./${target}`): Element {
  const link: Element = {
    type: "element",
    tagName: "a",
    properties: { href, "data-slug": target },
    children: [{ type: "text", value: target }],
  }
  const root: Root = { type: "root", children: [link] }
  resolvePageLinks(root, "Miso" as FullSlug, files)
  return link
}

describe("resolvePageLinks", () => {
  it("leaves links to published notes alone", () => {
    const link = resolve("Koji", "./Koji#spores")
    assert.equal(link.tagName, "a")
    assert.equal(link.properties.href, "./Koji#spores")
  })

  it("turns links to missing notes into plain text", () => {
    const link = resolve("Umami")
    assert.equal(link.tagName, "span")
    assert.equal(link.properties.href, undefined)
    assert.deepEqual(link.children, [{ type: "text", value: "Umami" }])
  })

  it("follows aliases and letter case to the real page, keeping the anchor", () => {
    assert.equal(resolve("Tea", "./Tea#oolong").properties.href, "./Camellia-sinensis#oolong")
    assert.equal(resolve("koji").properties.href, "./Koji")
  })

  it("ignores tag listings and attachments", () => {
    assert.equal(resolve("tags/RECIPE").tagName, "a")
    assert.equal(resolve("Assets/Attachments/menu.pdf").tagName, "a")
  })
})
