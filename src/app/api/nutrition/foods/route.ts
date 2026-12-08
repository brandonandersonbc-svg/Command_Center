import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

function gid() { return 'cc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const search = url.searchParams.get("search")
    const category = url.searchParams.get("category")

    let q = `SELECT * FROM "Food" WHERE 1=1`
    if (search) q += ` AND LOWER("name") LIKE '%${search.toLowerCase().replace(/'/g, "''")}%'`
    if (category) q += ` AND "category" = '${category.replace(/'/g, "''")}'`
    q += ` ORDER BY "name" LIMIT 100`

    const foods: any[] = await prisma.$queryRawUnsafe(q)
    return NextResponse.json({ foods })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch foods" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, brand, category, servingSize, servingUnit, calories, protein, carbs, fat, fiber, sugar, sodium } = body
    if (!name || calories === undefined) return NextResponse.json({ error: "name and calories required" }, { status: 400 })

    const id = gid()
    const now = new Date().toISOString()
    await prisma.$executeRawUnsafe(
      `INSERT INTO "Food" ("id","name","brand","category","servingSize","servingUnit","calories","protein","carbs","fat","fiber","sugar","sodium","isCustom","createdAt") VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`,
      id, name, brand || null, category || 'Custom', servingSize || 1, servingUnit || 'serving', calories, protein || 0, carbs || 0, fat || 0, fiber || 0, sugar || 0, sodium || 0, now
    )
    return NextResponse.json({ food: { id, name, calories } })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to add food" }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url)
    const id = url.searchParams.get("id")
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 })
    await prisma.$executeRawUnsafe(`DELETE FROM "Food" WHERE "id" = ? AND "isCustom" = 1`, id)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 })
  }
}
