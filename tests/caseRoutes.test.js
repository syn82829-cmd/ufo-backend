const test = require("node:test")
const assert = require("node:assert/strict")
const express = require("express")
const { once } = require("node:events")
const { catalog } = require("../data/caseCatalog")

test("catalog is read-only and a stale version cannot start the debit transaction", async t => {
  let transactions = 0
  let debit
  const mockDb = {
    $transaction: async fn => {
      transactions++
      return fn({
        user: {
          findUnique: async () => ({ id: 1, balance: 9000 }),
          updateMany: async ({ data }) => {
            debit = data.balance.decrement
            return { count: 1 }
          },
        },
        inventoryItem: { create: async ({ data }) => ({ id: 42, ...data }) },
        transaction: { create: async () => {} },
      })
    },
  }
  // Node's test runner isolates this file. No Prisma connection or external services.
  const path = require.resolve("../lib/prisma")
  require.cache[path] = { exports: mockDb }
  const app = express()
  app.use(express.json(), require("../routes/caseRoutes"))
  const server = app.listen(0, "127.0.0.1")
  t.after(() => server.close())
  await once(server, "listening")
  const host = "http://127.0.0.1:" + server.address().port
  const response = await fetch(host + "/case/catalog")
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), catalog)
  const open = version => fetch(host + "/case/open", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ telegram_id: "1", caseId: "purplehole", price: 1, catalogVersion: version }),
  })
  const stale = await open("old")
  assert.equal(stale.status, 409)
  assert.equal((await stale.json()).error, "catalog_changed")
  assert.equal(transactions, 0)
  for (const version of [catalog.version, undefined]) {
    const current = await open(version)
    assert.equal(current.status, 200)
    const result = await current.json()
    assert.equal(result.drop.id, 42)
    assert.equal(debit, catalog.cases.find(entry => entry.id === "purplehole").price)
  }
  assert.equal(transactions, 2)
})
