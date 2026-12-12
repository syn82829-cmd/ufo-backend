const test = require("node:test")
const assert = require("node:assert/strict")
const { casesData, pickWeightedDrop } = require("../data/casesData")
const { buildCaseCatalog, catalog } = require("../data/caseCatalog")

test("all paid cases expose all items, including zero-chance collector items, without changing weights", () => {
  assert.equal(catalog.cases.length, Object.keys(casesData).length)
  for (const entry of catalog.cases) {
    const source = casesData[entry.id]
    assert.equal(entry.price, source.price)
    assert.ok(entry.drops.length)
    assert.equal(new Set(entry.drops.map(d => d.id)).size, entry.drops.length)
    assert.deepEqual(entry.drops, source.drops)
  }
})

test("catalog version changes with the cost or distribution, without altering the source", () => {
  const copy = JSON.parse(JSON.stringify(casesData))
  const original = buildCaseCatalog(copy)
  assert.equal(original.version, catalog.version)
  copy.purplehole.price += 1
  const repriced = buildCaseCatalog(copy)
  assert.notEqual(repriced.version, original.version)
  copy.spacevault.drops[0].chance += 1
  assert.notEqual(buildCaseCatalog(copy).version, repriced.version)
  assert.equal(catalog.cases.find(c => c.id === "spacevault").drops.find(d => d.id === "unbear")?.chance, 0)
})


test("zero-weight items are visible but never picked, even at the boundary", () => {
  const drops = [
    { id: "display_only", chance: 0 },
    { id: "eligible", chance: 1 },
    { id: "display_only_tail", chance: 0 },
  ]
  for (let i = 0; i < 200; i++) {
    assert.equal(pickWeightedDrop(drops)?.id, "eligible")
  }
  assert.equal(pickWeightedDrop([{ id: "not_eligible", chance: 0 }]), null)
})
