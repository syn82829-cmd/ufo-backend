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


test("every paid case contains the five shared gifts without duplicate IDs", () => {
  const ids = ["diamond", "dring", "cup", "rock", "podarok"]
  const source = casesData.spacetrash.drops
  for (const item of Object.values(casesData)) {
    for (const id of ids) {
      const matches = item.drops.filter(d => d.id === id)
      assert.equal(matches.length, 1, item.id + ":" + id)
      const canonical = source.find(d => d.id === id)
      for (const key of ["name", "png", "lottie", "priceStars"]) {
        assert.equal(matches[0][key], canonical[key], item.id + ":" + id + ":" + key)
      }
    }
  }
})
test("Matrix and Space Trash retain their full original themed collections", () => {
  for (const [id, expected] of Object.entries({
    matrix: ["mdoll","mbear","mring","matrix","mcl","mkey","mcookie","mtime","stars_300","diamond","dring","cup","rock","podarok","stars_15","stars_5"],
    spacetrash: ["soska","froggo","box1","egg","metch","raketa","ufopoo","diamond","dring","cup","rock","podarok","stars_15","stars_5"],
  })) {
    assert.deepEqual(casesData[id].drops.map(d => d.id), expected)
  }
  assert.ok(casesData.darkenergy.drops.every(d => !d.lottie?.includes("darkenegry")))
})
