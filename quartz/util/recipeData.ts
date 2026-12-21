import { Element, Root } from "hast"
import { toString } from "hast-util-to-string"
import { visit, SKIP } from "unist-util-visit"

export type RecipeStep = { "@type": "HowToStep"; name?: string; text: string }

const clean = (text: string) => text.replace(/\s+/g, " ").trim()

function toStep(node: Element): RecipeStep {
  const text = clean(toString(node))
  // Steps are written as "**Name**<br>What to do"
  const holder =
    node.children.find((c): c is Element => c.type === "element" && c.tagName === "p") ?? node
  const first = holder.children.find((c) => c.type !== "text" || c.value.trim() !== "")
  if (first?.type === "element" && first.tagName === "strong") {
    const name = clean(toString(first)).replace(/:$/, "")
    const rest = clean(text.slice(clean(toString(first)).length)).replace(/^:\s*/, "")
    if (rest) return { "@type": "HowToStep", name, text: rest }
  }
  return { "@type": "HowToStep", text }
}

/** Reads the items under a note's "Ingredients" and "Instructions" headings. */
export function extractRecipe(tree: Root): { ingredients: string[]; steps: RecipeStep[] } {
  const ingredients: string[] = []
  const steps: RecipeStep[] = []
  let section: "ingredients" | "steps" | null = null

  visit(tree, "element", (node) => {
    if (/^h[1-6]$/.test(node.tagName)) {
      const heading = clean(toString(node)).toLowerCase()
      section = heading.startsWith("ingredients")
        ? "ingredients"
        : heading.startsWith("instructions")
          ? "steps"
          : null
      return SKIP
    }
    if (section && (node.tagName === "li" || node.tagName === "p")) {
      const text = clean(toString(node))
      if (text) {
        if (section === "ingredients") ingredients.push(text)
        else if (node.tagName === "li") steps.push(toStep(node))
      }
      return SKIP
    }
  })

  return { ingredients, steps }
}
