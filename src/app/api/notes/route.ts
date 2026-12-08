import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

function gid() { return 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const search = url.searchParams.get("search") || ""
    const category = url.searchParams.get("category") || ""

    let q = `SELECT * FROM "Note" WHERE 1=1`
    if (search) q += ` AND (LOWER("title") LIKE '%${search.toLowerCase().replace(/'/g, "''")}%' OR LOWER("content") LIKE '%${search.toLowerCase().replace(/'/g, "''")}%')`
    if (category) q += ` AND "category" = '${category.replace(/'/g, "''")}'`
    q += ` ORDER BY "isPinned" DESC, "updatedAt" DESC, "createdAt" DESC`

    const notes: any[] = await prisma.$queryRawUnsafe(q)
    return NextResponse.json({ notes })
  } catch (error) {
    console.error("Notes GET error:", error)
    return NextResponse.json({ notes: [] })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { title, content, category, tags } = body
    if (!title?.trim()) return NextResponse.json({ error: "Title required" }, { status: 400 })

    const id = gid()
    const now = new Date().toISOString()

    await prisma.$executeRawUnsafe(
      `INSERT INTO "Note" ("id","title","content","category","tags","isPinned","createdAt","updatedAt") VALUES (?,?,?,?,?,0,?,?)`,
      id, title.trim(), content || "", category || "Quick Thought", tags || "", now, now
    )

    return NextResponse.json({ note: { id, title: title.trim(), content, category: category || "Quick Thought", tags, isPinned: 0, createdAt: now, updatedAt: now } })
  } catch (error) {
    console.error("Notes POST error:", error)
    return NextResponse.json({ error: "Failed to create note" }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const { id, title, content, category, tags, isPinned } = body
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 })

    const now = new Date().toISOString()
    const sets: string[] = [`"updatedAt" = ?`]
    const vals: any[] = [now]

    if (title !== undefined) { sets.push(`"title" = ?`); vals.push(title) }
    if (content !== undefined) { sets.push(`"content" = ?`); vals.push(content) }
    if (category !== undefined) { sets.push(`"category" = ?`); vals.push(category) }
    if (tags !== undefined) { sets.push(`"tags" = ?`); vals.push(tags) }
    if (isPinned !== undefined) { sets.push(`"isPinned" = ?`); vals.push(isPinned) }

    vals.push(id)
    await prisma.$executeRawUnsafe(`UPDATE "Note" SET ${sets.join(", ")} WHERE "id" = ?`, ...vals)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Notes PUT error:", error)
    return NextResponse.json({ error: "Failed to update note" }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url)
    const id = url.searchParams.get("id")
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 })

    await prisma.$executeRawUnsafe(`DELETE FROM "Note" WHERE "id" = ?`, id)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Notes DELETE error:", error)
    return NextResponse.json({ error: "Failed to delete note" }, { status: 500 })
  }
}
