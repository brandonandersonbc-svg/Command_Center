import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

const CREATE_TABLES = [
  `CREATE TABLE IF NOT EXISTS "Note" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "content" TEXT,
    "category" TEXT,
    "isPinned" INTEGER DEFAULT 0,
    "createdAt" TEXT NOT NULL,
    "updatedAt" TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS "Task" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT DEFAULT 'TODO',
    "priority" TEXT DEFAULT 'MEDIUM',
    "dueDate" TEXT,
    "category" TEXT,
    "completedAt" TEXT,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "WorkoutLog" (
    "id" TEXT PRIMARY KEY,
    "date" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "exercises" TEXT,
    "duration" INTEGER,
    "notes" TEXT,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "FinanceEntry" (
    "id" TEXT PRIMARY KEY,
    "type" TEXT NOT NULL,
    "category" TEXT,
    "amount" REAL NOT NULL,
    "description" TEXT,
    "date" TEXT NOT NULL,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "CalendarEvent" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "startTime" TEXT,
    "endTime" TEXT,
    "category" TEXT,
    "description" TEXT,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "NutritionLog" (
    "id" TEXT PRIMARY KEY,
    "date" TEXT NOT NULL,
    "meal" TEXT NOT NULL,
    "food" TEXT NOT NULL,
    "calories" INTEGER,
    "protein" REAL,
    "carbs" REAL,
    "fat" REAL,
    "notes" TEXT,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "SchoolCourse" (
    "id" TEXT PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT DEFAULT 'IN_PROGRESS',
    "grade" TEXT,
    "credits" INTEGER,
    "startDate" TEXT,
    "endDate" TEXT,
    "notes" TEXT,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "WorkProject" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT DEFAULT 'ACTIVE',
    "priority" TEXT DEFAULT 'MEDIUM',
    "notes" TEXT,
    "createdAt" TEXT NOT NULL
  )`,
]

export async function GET() {
  try {
    for (const sql of CREATE_TABLES) {
      try { await prisma.$executeRawUnsafe(sql) } catch {}
    }
    return NextResponse.json({ success: true, tables: CREATE_TABLES.length })
  } catch (error: any) {
    console.error("Setup error:", error)
    return NextResponse.json({ error: "Setup failed" }, { status: 500 })
  }
}
