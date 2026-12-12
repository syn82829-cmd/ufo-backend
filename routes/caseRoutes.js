const express = require("express")
const prisma = require("../lib/prisma")
const { casesData, pickWeightedDrop } = require("../data/casesData")
const { emitLiveDrop } = require("../live/liveDropsEmitter")

const { catalog } = require("../data/caseCatalog")
const router = express.Router()

router.get("/case/catalog", (_req, res) => {
  res.set("Cache-Control", "no-cache")
  res.json(catalog)
})

router.post("/case/open", async (req, res) => {
  try {
    const { telegram_id, caseId } = req.body

    if (!telegram_id || !caseId) {
      return res.status(400).json({ error: "telegram_id and caseId are required" })
    }

    // Old app versions do not send a version. Updated clients must see any
    // price or contents change before they can confirm a new purchase.
    if (req.body.catalogVersion != null && req.body.catalogVersion !== catalog.version) {
      return res.status(409).json({ error: "catalog_changed" })
    }

    const caseConfig = casesData[caseId]
    if (!caseConfig) {
      return res.status(404).json({ error: "case not found" })
    }

    const winner = pickWeightedDrop(caseConfig.drops)
    if (!winner) {
      return res.status(400).json({ error: "no drops available in case" })
    }

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { telegram_id: BigInt(telegram_id) }
      })

      if (!user) {
        throw new Error("User not found")
      }

      const debit = await tx.user.updateMany({
        where: {
          id: user.id,
          balance: { gte: caseConfig.price },
        },
        data: {
          balance: { decrement: caseConfig.price },
          cases_opened: { increment: 1 },
        }
      })

      if (debit.count !== 1) {
        throw new Error("Insufficient balance")
      }

      const updatedUser = await tx.user.findUnique({
        where: { id: user.id },
      })

      const inventoryItem = await tx.inventoryItem.create({
        data: {
          userId: user.id,
          dropId: winner.id,
          dropName: winner.name,
          caseId: caseConfig.id,
          priceStars: Number(winner.priceStars || 0),
          priceGems: winner.priceGems || null,
          png: winner.png,
          lottie: winner.lottie || null,
        }
      })

      await tx.transaction.create({
        data: {
          userId: user.id,
          amount: caseConfig.price,
          type: "case"
        }
      })

      return {
        balance: updatedUser.balance,
        inventoryItem,
      }
    })

    emitLiveDrop({
      image: `/drops/${result.inventoryItem.png}.webp`,
      name: result.inventoryItem.dropName,
      price: result.inventoryItem.priceStars || 0,
    })

    res.json({
      balance: result.balance,
      drop: result.inventoryItem,
    })
  } catch (error) {
    console.error("OPEN CASE ERROR:", error)
    res.status(500).json({ error: error.message || "open case error" })
  }
})

module.exports = router
