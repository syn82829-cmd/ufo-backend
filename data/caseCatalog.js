const { createHash } = require("node:crypto")
const { casesData } = require("./casesData")

// The shop, demo and reel share the set used by the server's weighted draw.
// Send display data only. Never accept prices or weights from the browser.
function buildCaseCatalog(config) {
  const cases = Object.values(config).map(({ id, price, drops }) => ({
    id,
    price,
    drops: drops
      .filter(drop => drop.chance > 0)
      .map(({ id, name, chance, png, lottie, priceStars, priceGems }) => ({
        id, name, chance, png, lottie, priceStars, priceGems,
      })),
  }))
  const version = createHash("sha256").update(JSON.stringify(cases)).digest("hex").slice(0, 20)
  return { version, cases }
}

const catalog = buildCaseCatalog(casesData)

module.exports = { catalog, buildCaseCatalog }
