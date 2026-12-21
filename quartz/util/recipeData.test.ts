import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { h } from "hastscript"
import { Root } from "hast"
import { extractRecipe } from "./recipeData"

describe("extractRecipe", () => {
  it("reads ingredients and named steps, and stops at the next heading", () => {
    const tree = h(null, [
      h("div", [h("h3", "Ingredients"), h("p", "75g Raw Barley"), h("p", "800g Water")]),
      h("div", [h("h3", "Equipment"), h("p", "Pan")]),
      h("h2", "Instructions"),
      h("ol", [
        h("li", [h("p", [h("strong", "Toast"), h("br"), "\nToast the barley."])]),
        h("li", "Boil for 15 minutes."),
      ]),
      h("h2", "Notes"),
      h("ul", [h("li", "Tastes of caramel.")]),
    ]) as Root
    assert.deepEqual(extractRecipe(tree), {
      ingredients: ["75g Raw Barley", "800g Water"],
      steps: [
        { "@type": "HowToStep", name: "Toast", text: "Toast the barley." },
        { "@type": "HowToStep", text: "Boil for 15 minutes." },
      ],
    })
  })
})
