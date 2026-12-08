import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

function gid() { return 'cc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }

export async function GET() {
  try {
    const courses: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM "Course" ORDER BY
        CASE "status"
          WHEN 'ACTIVE' THEN 0
          WHEN 'NOT_STARTED' THEN 1
          WHEN 'COMPLETED' THEN 2
        END,
        "sortOrder" ASC`
    )

    const totalCourses = courses.length
    const totalCredits = courses.reduce((s: number, c: any) => s + (Number(c.credits) || 0), 0)
    const completed = courses.filter((c: any) => c.status === "COMPLETED")
    const active = courses.filter((c: any) => c.status === "ACTIVE")
    const remaining = courses.filter((c: any) => c.status === "NOT_STARTED")
    const completedCredits = completed.reduce((s: number, c: any) => s + (Number(c.credits) || 0), 0)
    const activeCredits = active.reduce((s: number, c: any) => s + (Number(c.credits) || 0), 0)
    const remainingCredits = remaining.reduce((s: number, c: any) => s + (Number(c.credits) || 0), 0)
    const percentComplete = totalCredits > 0 ? Math.round((completedCredits / totalCredits) * 1000) / 10 : 0

    const semesterEnd = "2027-05-01"
    const now = new Date()
    const endDate = new Date(semesterEnd + "T23:59:59")
    const daysRemaining = Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / 86400000))

    // Completed this semester (after Dec 1, 2026 as an approximation)
    const semesterStart = "2026-12-01"
    const completedThisSemester = completed.filter((c: any) => c.completedDate && c.completedDate >= semesterStart)
    const creditsThisSemester = completedThisSemester.reduce((s: number, c: any) => s + (Number(c.credits) || 0), 0)

    return NextResponse.json({
      courses,
      summary: {
        totalCourses,
        totalCredits,
        completedCourses: completed.length,
        completedCredits,
        activeCourses: active.length,
        activeCredits,
        remainingCourses: remaining.length,
        remainingCredits,
        percentComplete,
        semesterEnd,
        daysRemaining,
        completedThisSemester: completedThisSemester.length,
        creditsThisSemester,
      },
    })
  } catch (error: any) {
    console.error("School API error:", error)
    return NextResponse.json({ error: "Failed to load courses" }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const { id, status, completedDate, grade, notes } = body

    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 })

    const now = new Date().toISOString()
    const sets: string[] = [`"updatedAt" = ?`]
    const vals: any[] = [now]

    if (status) {
      sets.push(`"status" = ?`)
      vals.push(status)
      if (status === "COMPLETED") {
        sets.push(`"completedDate" = ?`)
        vals.push(completedDate || now.slice(0, 10))
      }
      if (status === "ACTIVE" || status === "NOT_STARTED") {
        sets.push(`"completedDate" = NULL`)
      }
    }
    if (grade !== undefined) { sets.push(`"grade" = ?`); vals.push(grade) }
    if (notes !== undefined) { sets.push(`"notes" = ?`); vals.push(notes) }

    vals.push(id)
    await prisma.$executeRawUnsafe(
      `UPDATE "Course" SET ${sets.join(", ")} WHERE "id" = ?`,
      ...vals
    )

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("School API error:", error)
    return NextResponse.json({ error: "Failed to update course" }, { status: 500 })
  }
}
