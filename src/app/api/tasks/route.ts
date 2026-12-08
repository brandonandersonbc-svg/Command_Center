import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

function genId() {
  return "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const status = url.searchParams.get("status")
    const priority = url.searchParams.get("priority")
    const category = url.searchParams.get("category")
    const myDay = url.searchParams.get("myDay")
    const pinned = url.searchParams.get("pinned")
    const due = url.searchParams.get("due")
    const overdue = url.searchParams.get("overdue")
    const search = url.searchParams.get("search")

    const conditions: string[] = []

    if (status) {
      const statuses = status.split(",").map(s => `'${s.trim()}'`).join(",")
      conditions.push(`"status" IN (${statuses})`)
    }
    if (priority) {
      conditions.push(`"priority" = '${priority.replace(/'/g, "''")}'`)
    }
    if (category) {
      conditions.push(`"category" = '${category.replace(/'/g, "''")}'`)
    }
    if (myDay === "true") {
      conditions.push(`"isMyDay" = 1`)
    }
    if (pinned === "true") {
      conditions.push(`"isPinned" = 1`)
    }
    if (overdue === "true") {
      const t = today()
      conditions.push(`"dueDate" < '${t}' AND "status" NOT IN ('COMPLETED', 'CANCELLED')`)
    }
    if (due === "today") {
      conditions.push(`"dueDate" = '${today()}'`)
    } else if (due === "week") {
      const t = today()
      const weekEnd = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
      conditions.push(`"dueDate" >= '${t}' AND "dueDate" <= '${weekEnd}'`)
    } else if (due === "upcoming") {
      conditions.push(`"dueDate" >= '${today()}' AND "status" NOT IN ('COMPLETED', 'CANCELLED')`)
    }
    if (search) {
      const s = search.replace(/'/g, "''")
      conditions.push(`("title" LIKE '%${s}%' OR "description" LIKE '%${s}%' OR "notes" LIKE '%${s}%')`)
    }

    let q = `SELECT * FROM "Task"`
    if (conditions.length > 0) q += ` WHERE ${conditions.join(" AND ")}`
    q += ` ORDER BY "isPinned" DESC, "sortOrder" ASC, "createdAt" DESC`

    const tasks: any[] = await prisma.$queryRawUnsafe(q)

    const t = today()
    const weekEnd = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)

    const summary = {
      total: tasks.filter(t => t.status !== "CANCELLED").length,
      todo: tasks.filter(t => t.status === "TODO").length,
      inProgress: tasks.filter(t => t.status === "IN_PROGRESS").length,
      blocked: tasks.filter(t => t.status === "BLOCKED").length,
      completed: tasks.filter(t => t.status === "COMPLETED").length,
      overdue: tasks.filter(tk => tk.dueDate && tk.dueDate < t && !["COMPLETED", "CANCELLED"].includes(tk.status)).length,
      dueToday: tasks.filter(tk => tk.dueDate === t && !["COMPLETED", "CANCELLED"].includes(tk.status)).length,
      dueThisWeek: tasks.filter(tk => tk.dueDate && tk.dueDate >= t && tk.dueDate <= weekEnd && !["COMPLETED", "CANCELLED"].includes(tk.status)).length,
      completedThisWeek: tasks.filter(tk => tk.completedAt && tk.completedAt >= weekAgo).length,
      myDay: tasks.filter(t => t.isMyDay === 1 && !["COMPLETED", "CANCELLED"].includes(t.status)).length,
    }

    return NextResponse.json({ tasks, summary })
  } catch (error: any) {
    console.error("Tasks GET error:", error)
    return NextResponse.json({ error: "Failed to fetch tasks" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { title, description, priority, dueDate, dueTime, category, tags, parentId, subtasks, isRecurring, recurrence, recurrenceEnd, isPinned, isMyDay, notes } = body

    if (!title?.trim()) return NextResponse.json({ error: "Title required" }, { status: 400 })

    const id = genId()
    const now = new Date().toISOString()

    await prisma.$executeRawUnsafe(
      `INSERT INTO "Task" ("id", "title", "description", "status", "priority", "dueDate", "dueTime", "category", "tags", "parentId", "subtasks", "isRecurring", "recurrence", "recurrenceEnd", "isPinned", "isMyDay", "sortOrder", "notes", "createdAt", "updatedAt")
       VALUES (?, ?, ?, 'TODO', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
      id,
      title.trim(),
      description || null,
      priority || "MEDIUM",
      dueDate || null,
      dueTime || null,
      category || null,
      tags || null,
      parentId || null,
      subtasks ? JSON.stringify(subtasks) : null,
      isRecurring ? 1 : 0,
      recurrence || null,
      recurrenceEnd || null,
      isPinned ? 1 : 0,
      isMyDay ? 1 : 0,
      notes || null,
      now,
      now
    )

    return NextResponse.json({ task: { id, title: title.trim(), status: "TODO" }, created: true })
  } catch (error: any) {
    console.error("Tasks POST error:", error)
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const { id } = body
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 })

    const now = new Date().toISOString()
    const sets: string[] = []
    const vals: unknown[] = []

    const allowed = [
      "title", "description", "status", "priority", "dueDate", "dueTime",
      "category", "tags", "parentId", "subtasks", "isRecurring", "recurrence",
      "recurrenceEnd", "isPinned", "isMyDay", "sortOrder", "notes",
    ]

    for (const field of allowed) {
      if (body[field] !== undefined) {
        if (field === "subtasks" && typeof body[field] !== "string") {
          sets.push(`"${field}" = ?`)
          vals.push(JSON.stringify(body[field]))
        } else {
          sets.push(`"${field}" = ?`)
          vals.push(body[field])
        }
      }
    }

    if (body.status === "COMPLETED") {
      sets.push(`"completedAt" = ?`)
      vals.push(now)

      // Handle recurring: create next instance
      const existing: any[] = await prisma.$queryRawUnsafe(`SELECT * FROM "Task" WHERE "id" = ?`, id)
      if (existing.length > 0 && existing[0].isRecurring === 1 && existing[0].recurrence) {
        const task = existing[0]
        const nextId = genId()
        const baseDate = task.dueDate || today()
        let nextDate = baseDate
        const d = new Date(baseDate + "T12:00:00")
        if (task.recurrence === "DAILY") { d.setDate(d.getDate() + 1); nextDate = d.toISOString().slice(0, 10) }
        else if (task.recurrence === "WEEKLY") { d.setDate(d.getDate() + 7); nextDate = d.toISOString().slice(0, 10) }
        else if (task.recurrence === "MONTHLY") { d.setMonth(d.getMonth() + 1); nextDate = d.toISOString().slice(0, 10) }

        if (!task.recurrenceEnd || nextDate <= task.recurrenceEnd) {
          await prisma.$executeRawUnsafe(
            `INSERT INTO "Task" ("id", "title", "description", "status", "priority", "dueDate", "dueTime", "category", "tags", "isRecurring", "recurrence", "recurrenceEnd", "isPinned", "isMyDay", "sortOrder", "notes", "createdAt", "updatedAt")
             VALUES (?, ?, ?, 'TODO', ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)`,
            nextId, task.title, task.description, task.priority, nextDate, task.dueTime,
            task.category, task.tags, task.recurrence, task.recurrenceEnd,
            task.isPinned, 0, task.sortOrder, task.notes, now, now
          )
        }
      }
    }

    if (body.status && body.status !== "COMPLETED") {
      sets.push(`"completedAt" = NULL`)
    }

    sets.push(`"updatedAt" = ?`)
    vals.push(now)
    vals.push(id)

    if (sets.length > 1) {
      await prisma.$executeRawUnsafe(
        `UPDATE "Task" SET ${sets.join(", ")} WHERE "id" = ?`,
        ...vals
      )
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Tasks PUT error:", error)
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url)
    const id = url.searchParams.get("id")
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 })

    await prisma.$executeRawUnsafe(`DELETE FROM "Task" WHERE "id" = ?`, id)
    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Tasks DELETE error:", error)
    return NextResponse.json({ error: "Failed to delete task" }, { status: 500 })
  }
}
