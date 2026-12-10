import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

const CREATE_TABLES = [
  `CREATE TABLE IF NOT EXISTS "Note" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "content" TEXT,
    "category" TEXT,
    "tags" TEXT,
    "isPinned" INTEGER DEFAULT 0,
    "color" TEXT,
    "createdAt" TEXT NOT NULL,
    "updatedAt" TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS "Note_category_idx" ON "Note"("category")`,
  `CREATE INDEX IF NOT EXISTS "Note_isPinned_idx" ON "Note"("isPinned")`,
  `CREATE TABLE IF NOT EXISTS "Task" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT DEFAULT 'TODO',
    "priority" TEXT DEFAULT 'MEDIUM',
    "dueDate" TEXT,
    "dueTime" TEXT,
    "category" TEXT,
    "tags" TEXT,
    "parentId" TEXT,
    "subtasks" TEXT,
    "isRecurring" INTEGER DEFAULT 0,
    "recurrence" TEXT,
    "recurrenceEnd" TEXT,
    "isPinned" INTEGER DEFAULT 0,
    "isMyDay" INTEGER DEFAULT 0,
    "sortOrder" INTEGER DEFAULT 0,
    "completedAt" TEXT,
    "notes" TEXT,
    "createdAt" TEXT NOT NULL,
    "updatedAt" TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS "Task_status_idx" ON "Task"("status")`,
  `CREATE INDEX IF NOT EXISTS "Task_dueDate_idx" ON "Task"("dueDate")`,
  `CREATE INDEX IF NOT EXISTS "Task_category_idx" ON "Task"("category")`,
  `CREATE INDEX IF NOT EXISTS "Task_isPinned_idx" ON "Task"("isPinned")`,
  `CREATE TABLE IF NOT EXISTS "Exercise" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "muscleGroup" TEXT NOT NULL,
    "secondaryMuscles" TEXT,
    "equipmentType" TEXT NOT NULL,
    "category" TEXT,
    "videoUrl" TEXT,
    "thumbnailUrl" TEXT,
    "instructions" TEXT,
    "tips" TEXT,
    "difficulty" TEXT DEFAULT 'INTERMEDIATE',
    "createdAt" TEXT NOT NULL,
    "updatedAt" TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS "Exercise_muscleGroup_idx" ON "Exercise"("muscleGroup")`,
  `CREATE INDEX IF NOT EXISTS "Exercise_equipmentType_idx" ON "Exercise"("equipmentType")`,
  `CREATE TABLE IF NOT EXISTS "WorkoutRoutine" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "type" TEXT NOT NULL,
    "targetMuscles" TEXT,
    "estimatedDuration" INTEGER,
    "difficulty" TEXT DEFAULT 'INTERMEDIATE',
    "exercises" TEXT NOT NULL,
    "isActive" INTEGER DEFAULT 1,
    "createdAt" TEXT NOT NULL,
    "updatedAt" TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS "WorkoutLog" (
    "id" TEXT PRIMARY KEY,
    "routineId" TEXT,
    "routineName" TEXT,
    "date" TEXT NOT NULL,
    "startTime" TEXT,
    "endTime" TEXT,
    "duration" INTEGER,
    "exercises" TEXT NOT NULL,
    "notes" TEXT,
    "rating" INTEGER,
    "bodyweight" REAL,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "WorkoutLog_date_idx" ON "WorkoutLog"("date")`,
  `CREATE TABLE IF NOT EXISTS "PersonalRecord" (
    "id" TEXT PRIMARY KEY,
    "exerciseId" TEXT,
    "exerciseName" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "value" REAL NOT NULL,
    "unit" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "previousRecord" REAL,
    "notes" TEXT,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "PersonalRecord_exerciseName_idx" ON "PersonalRecord"("exerciseName")`,
  `CREATE TABLE IF NOT EXISTS "Food" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "brand" TEXT,
    "category" TEXT,
    "servingSize" REAL DEFAULT 1,
    "servingUnit" TEXT DEFAULT 'serving',
    "calories" REAL NOT NULL,
    "protein" REAL DEFAULT 0,
    "carbs" REAL DEFAULT 0,
    "fat" REAL DEFAULT 0,
    "fiber" REAL DEFAULT 0,
    "sugar" REAL DEFAULT 0,
    "sodium" REAL DEFAULT 0,
    "isCustom" INTEGER DEFAULT 0,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "Food_name_idx" ON "Food"("name")`,
  `CREATE INDEX IF NOT EXISTS "Food_category_idx" ON "Food"("category")`,
  `CREATE TABLE IF NOT EXISTS "FoodLog" (
    "id" TEXT PRIMARY KEY,
    "date" TEXT NOT NULL,
    "meal" TEXT NOT NULL,
    "foodId" TEXT,
    "foodName" TEXT NOT NULL,
    "servings" REAL DEFAULT 1,
    "calories" REAL NOT NULL,
    "protein" REAL DEFAULT 0,
    "carbs" REAL DEFAULT 0,
    "fat" REAL DEFAULT 0,
    "notes" TEXT,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "FoodLog_date_idx" ON "FoodLog"("date")`,
  `CREATE INDEX IF NOT EXISTS "FoodLog_meal_idx" ON "FoodLog"("meal")`,
  `CREATE TABLE IF NOT EXISTS "NutritionDay" (
    "id" TEXT PRIMARY KEY,
    "date" TEXT NOT NULL UNIQUE,
    "targetCalories" INTEGER DEFAULT 2500,
    "targetProtein" INTEGER DEFAULT 180,
    "targetCarbs" INTEGER DEFAULT 300,
    "targetFat" INTEGER DEFAULT 80,
    "totalCalories" REAL DEFAULT 0,
    "totalProtein" REAL DEFAULT 0,
    "totalCarbs" REAL DEFAULT 0,
    "totalFat" REAL DEFAULT 0,
    "bodyweight" REAL,
    "waterGlasses" INTEGER DEFAULT 0,
    "notes" TEXT,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "CalendarEvent" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "startTime" TEXT,
    "endTime" TEXT,
    "category" TEXT,
    "color" TEXT,
    "linkedRoutineId" TEXT,
    "description" TEXT,
    "isCompleted" INTEGER DEFAULT 0,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS "CalendarEvent_date_idx" ON "CalendarEvent"("date")`,
  `CREATE INDEX IF NOT EXISTS "CalendarEvent_category_idx" ON "CalendarEvent"("category")`,
  `CREATE TABLE IF NOT EXISTS "FinanceEntry" (
    "id" TEXT PRIMARY KEY,
    "type" TEXT NOT NULL,
    "category" TEXT,
    "amount" REAL NOT NULL,
    "description" TEXT,
    "date" TEXT NOT NULL,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "Course" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "credits" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NOT_STARTED',
    "category" TEXT,
    "completedDate" TEXT,
    "grade" TEXT,
    "notes" TEXT,
    "sortOrder" INTEGER DEFAULT 0,
    "createdAt" TEXT NOT NULL,
    "updatedAt" TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS "Course_status_idx" ON "Course"("status")`,
  `CREATE TABLE IF NOT EXISTS "WorkProject" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT DEFAULT 'ACTIVE',
    "priority" TEXT DEFAULT 'MEDIUM',
    "notes" TEXT,
    "createdAt" TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS "PortfolioPosition" (
    "id" TEXT PRIMARY KEY,
    "asset" TEXT NOT NULL UNIQUE,
    "qty" REAL NOT NULL,
    "avgCost" REAL NOT NULL,
    "updatedAt" TEXT NOT NULL
  )`,
]

export async function GET() {
  try {
    for (const sql of CREATE_TABLES) {
      try { await prisma.$executeRawUnsafe(sql) } catch {}
    }

    // Seed exercises if empty
    let exerciseSeeded = false
    try {
      const exerciseCount: any[] = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as cnt FROM "Exercise"`)
      if (Number(exerciseCount[0]?.cnt || 0) === 0) {
        await seedExercises()
        exerciseSeeded = true
      }
    } catch (e: any) { console.error("Exercise seed error:", e.message) }

    // Seed foods if empty
    let foodSeeded = false
    try {
      const foodCount: any[] = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as cnt FROM "Food"`)
      if (Number(foodCount[0]?.cnt || 0) === 0) {
        await seedFoods()
        foodSeeded = true
      }
    } catch (e: any) { console.error("Food seed error:", e.message) }

    // Seed courses if empty
    let coursesSeeded = false
    try {
      const courseCount: any[] = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as cnt FROM "Course"`)
      if (Number(courseCount[0]?.cnt || 0) === 0) {
        await seedCourses()
        coursesSeeded = true
      }
    } catch (e: any) { console.error("Course seed error:", e.message) }

    return NextResponse.json({ success: true, tables: CREATE_TABLES.length, exerciseSeeded, foodSeeded, coursesSeeded })
  } catch (error: any) {
    console.error("Setup error:", error)
    return NextResponse.json({ error: "Setup failed", details: error.message }, { status: 500 })
  }
}

function gid() { return 'cc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }

async function seedExercises() {
  const now = new Date().toISOString()
  const exercises = [
    // CHEST
    { name: "Barbell Bench Press", muscleGroup: "Chest", secondaryMuscles: "Triceps, Shoulders", equipmentType: "Barbell", difficulty: "INTERMEDIATE", description: "Lie on a flat bench, grip barbell slightly wider than shoulder width, lower to chest and press up." },
    { name: "Incline Barbell Bench Press", muscleGroup: "Chest", secondaryMuscles: "Shoulders, Triceps", equipmentType: "Barbell", difficulty: "INTERMEDIATE", description: "Bench set at 30-45 degrees, press barbell from upper chest." },
    { name: "Decline Barbell Bench Press", muscleGroup: "Chest", secondaryMuscles: "Triceps", equipmentType: "Barbell", difficulty: "INTERMEDIATE", description: "Bench set at decline angle, press barbell from lower chest." },
    { name: "Dumbbell Bench Press", muscleGroup: "Chest", secondaryMuscles: "Triceps, Shoulders", equipmentType: "Dumbbell", difficulty: "BEGINNER", description: "Lie on flat bench, press dumbbells from chest level upward." },
    { name: "Dumbbell Flyes", muscleGroup: "Chest", secondaryMuscles: "Shoulders", equipmentType: "Dumbbell", difficulty: "BEGINNER", description: "Lie on flat bench, arms extended, lower dumbbells in an arc to the sides." },
    { name: "Incline Dumbbell Press", muscleGroup: "Chest", secondaryMuscles: "Shoulders, Triceps", equipmentType: "Dumbbell", difficulty: "INTERMEDIATE", description: "Incline bench at 30-45 degrees, press dumbbells upward." },
    { name: "Push-Ups", muscleGroup: "Chest", secondaryMuscles: "Triceps, Shoulders, Core", equipmentType: "Bodyweight", difficulty: "BEGINNER", description: "Hands shoulder-width apart, lower body to floor and push up." },
    { name: "Diamond Push-Ups", muscleGroup: "Chest", secondaryMuscles: "Triceps", equipmentType: "Bodyweight", difficulty: "INTERMEDIATE", description: "Hands together forming a diamond shape, perform push-up." },
    { name: "Cable Crossover", muscleGroup: "Chest", secondaryMuscles: "Shoulders", equipmentType: "Cable", difficulty: "INTERMEDIATE", description: "Stand between cable stations, bring handles together in front of chest." },
    { name: "Chest Dips", muscleGroup: "Chest", secondaryMuscles: "Triceps, Shoulders", equipmentType: "Bodyweight", difficulty: "INTERMEDIATE", description: "Lean forward on dip bars, lower body and press up." },
    // BACK
    { name: "Pull-Ups", muscleGroup: "Back", secondaryMuscles: "Biceps, Forearms", equipmentType: "Bodyweight", difficulty: "INTERMEDIATE", description: "Hang from bar with overhand grip, pull chin above bar." },
    { name: "Chin-Ups", muscleGroup: "Back", secondaryMuscles: "Biceps", equipmentType: "Bodyweight", difficulty: "INTERMEDIATE", description: "Hang from bar with underhand grip, pull chin above bar." },
    { name: "Barbell Bent-Over Row", muscleGroup: "Back", secondaryMuscles: "Biceps, Core", equipmentType: "Barbell", difficulty: "INTERMEDIATE", description: "Hinge at hips, pull barbell to lower chest." },
    { name: "Dumbbell Row", muscleGroup: "Back", secondaryMuscles: "Biceps", equipmentType: "Dumbbell", difficulty: "BEGINNER", description: "One arm on bench, row dumbbell to hip." },
    { name: "T-Bar Row", muscleGroup: "Back", secondaryMuscles: "Biceps, Core", equipmentType: "Barbell", difficulty: "INTERMEDIATE", description: "Straddle barbell, row with T-bar handle to chest." },
    { name: "Lat Pulldown", muscleGroup: "Back", secondaryMuscles: "Biceps", equipmentType: "Cable", difficulty: "BEGINNER", description: "Pull wide bar down to upper chest from overhead cable." },
    { name: "Seated Cable Row", muscleGroup: "Back", secondaryMuscles: "Biceps", equipmentType: "Cable", difficulty: "BEGINNER", description: "Sit at cable row station, pull handle to midsection." },
    { name: "Deadlift", muscleGroup: "Back", secondaryMuscles: "Hamstrings, Glutes, Core", equipmentType: "Barbell", difficulty: "ADVANCED", description: "Stand with barbell over feet, hinge and grip bar, drive through legs to stand." },
    { name: "Kettlebell Row", muscleGroup: "Back", secondaryMuscles: "Biceps", equipmentType: "Kettlebell", difficulty: "BEGINNER", description: "Hinge forward, row kettlebell to hip." },
    { name: "Face Pulls", muscleGroup: "Back", secondaryMuscles: "Rear Delts", equipmentType: "Cable", difficulty: "BEGINNER", description: "Pull rope attachment toward face at cable station, squeeze shoulder blades." },
    // SHOULDERS
    { name: "Overhead Press", muscleGroup: "Shoulders", secondaryMuscles: "Triceps, Core", equipmentType: "Barbell", difficulty: "INTERMEDIATE", description: "Stand, press barbell from shoulders overhead." },
    { name: "Dumbbell Shoulder Press", muscleGroup: "Shoulders", secondaryMuscles: "Triceps", equipmentType: "Dumbbell", difficulty: "BEGINNER", description: "Seated or standing, press dumbbells overhead." },
    { name: "Lateral Raises", muscleGroup: "Shoulders", secondaryMuscles: "", equipmentType: "Dumbbell", difficulty: "BEGINNER", description: "Stand with dumbbells at sides, raise arms out to sides to shoulder height." },
    { name: "Front Raises", muscleGroup: "Shoulders", secondaryMuscles: "", equipmentType: "Dumbbell", difficulty: "BEGINNER", description: "Stand with dumbbells at front, raise arms forward to shoulder height." },
    { name: "Arnold Press", muscleGroup: "Shoulders", secondaryMuscles: "Triceps", equipmentType: "Dumbbell", difficulty: "INTERMEDIATE", description: "Start with palms facing you, rotate and press overhead." },
    { name: "Kettlebell Press", muscleGroup: "Shoulders", secondaryMuscles: "Triceps, Core", equipmentType: "Kettlebell", difficulty: "INTERMEDIATE", description: "Clean kettlebell to shoulder, press overhead." },
    { name: "Pike Push-Ups", muscleGroup: "Shoulders", secondaryMuscles: "Triceps", equipmentType: "Bodyweight", difficulty: "INTERMEDIATE", description: "In pike position (hips high), lower head toward floor and push up." },
    { name: "Reverse Flyes", muscleGroup: "Shoulders", secondaryMuscles: "Upper Back", equipmentType: "Dumbbell", difficulty: "BEGINNER", description: "Bent over, raise dumbbells out to sides targeting rear delts." },
    // BICEPS
    { name: "Barbell Curl", muscleGroup: "Biceps", secondaryMuscles: "Forearms", equipmentType: "Barbell", difficulty: "BEGINNER", description: "Stand with barbell, curl to shoulders." },
    { name: "Dumbbell Curl", muscleGroup: "Biceps", secondaryMuscles: "Forearms", equipmentType: "Dumbbell", difficulty: "BEGINNER", description: "Stand with dumbbells, curl to shoulders alternating or together." },
    { name: "Hammer Curl", muscleGroup: "Biceps", secondaryMuscles: "Forearms, Brachialis", equipmentType: "Dumbbell", difficulty: "BEGINNER", description: "Curl with neutral grip (palms facing each other)." },
    { name: "Preacher Curl", muscleGroup: "Biceps", secondaryMuscles: "", equipmentType: "Barbell", difficulty: "INTERMEDIATE", description: "Arms on preacher bench, curl barbell up." },
    { name: "Concentration Curl", muscleGroup: "Biceps", secondaryMuscles: "", equipmentType: "Dumbbell", difficulty: "BEGINNER", description: "Seated, elbow on inner thigh, curl dumbbell." },
    { name: "Cable Curl", muscleGroup: "Biceps", secondaryMuscles: "Forearms", equipmentType: "Cable", difficulty: "BEGINNER", description: "Curl from low cable position." },
    { name: "Incline Dumbbell Curl", muscleGroup: "Biceps", secondaryMuscles: "", equipmentType: "Dumbbell", difficulty: "INTERMEDIATE", description: "Seated on incline bench, curl dumbbells for extra stretch." },
    // TRICEPS
    { name: "Close-Grip Bench Press", muscleGroup: "Triceps", secondaryMuscles: "Chest", equipmentType: "Barbell", difficulty: "INTERMEDIATE", description: "Bench press with narrow grip, emphasizing triceps." },
    { name: "Tricep Dips", muscleGroup: "Triceps", secondaryMuscles: "Chest, Shoulders", equipmentType: "Bodyweight", difficulty: "INTERMEDIATE", description: "On dip bars, keep body upright, lower and press." },
    { name: "Skull Crushers", muscleGroup: "Triceps", secondaryMuscles: "", equipmentType: "Barbell", difficulty: "INTERMEDIATE", description: "Lie on bench, lower barbell toward forehead, extend arms." },
    { name: "Tricep Pushdown", muscleGroup: "Triceps", secondaryMuscles: "", equipmentType: "Cable", difficulty: "BEGINNER", description: "Push cable attachment down from chest level, keeping elbows pinned." },
    { name: "Overhead Tricep Extension", muscleGroup: "Triceps", secondaryMuscles: "", equipmentType: "Dumbbell", difficulty: "BEGINNER", description: "Hold dumbbell overhead with both hands, lower behind head, extend." },
    { name: "Kickbacks", muscleGroup: "Triceps", secondaryMuscles: "", equipmentType: "Dumbbell", difficulty: "BEGINNER", description: "Bent over, extend arm backward squeezing tricep." },
    // LEGS - QUADS
    { name: "Barbell Back Squat", muscleGroup: "Legs (Quads)", secondaryMuscles: "Glutes, Hamstrings, Core", equipmentType: "Barbell", difficulty: "INTERMEDIATE", description: "Bar on upper back, squat down to parallel or below." },
    { name: "Front Squat", muscleGroup: "Legs (Quads)", secondaryMuscles: "Glutes, Core", equipmentType: "Barbell", difficulty: "ADVANCED", description: "Bar on front shoulders, squat keeping torso upright." },
    { name: "Goblet Squat", muscleGroup: "Legs (Quads)", secondaryMuscles: "Glutes, Core", equipmentType: "Kettlebell", difficulty: "BEGINNER", description: "Hold kettlebell at chest, squat deep." },
    { name: "Leg Press", muscleGroup: "Legs (Quads)", secondaryMuscles: "Glutes", equipmentType: "Machine", difficulty: "BEGINNER", description: "Press platform away from body using legs." },
    { name: "Leg Extension", muscleGroup: "Legs (Quads)", secondaryMuscles: "", equipmentType: "Machine", difficulty: "BEGINNER", description: "Extend legs against padded lever." },
    { name: "Walking Lunges", muscleGroup: "Legs (Quads)", secondaryMuscles: "Glutes, Hamstrings", equipmentType: "Dumbbell", difficulty: "INTERMEDIATE", description: "Step forward into lunge, alternate legs walking forward." },
    { name: "Bulgarian Split Squat", muscleGroup: "Legs (Quads)", secondaryMuscles: "Glutes", equipmentType: "Dumbbell", difficulty: "INTERMEDIATE", description: "Rear foot elevated on bench, squat on front leg." },
    { name: "Bodyweight Squat", muscleGroup: "Legs (Quads)", secondaryMuscles: "Glutes", equipmentType: "Bodyweight", difficulty: "BEGINNER", description: "Stand and squat using bodyweight only." },
    { name: "Pistol Squat", muscleGroup: "Legs (Quads)", secondaryMuscles: "Glutes, Core", equipmentType: "Bodyweight", difficulty: "ADVANCED", description: "Single leg squat, other leg extended forward." },
    // LEGS - HAMSTRINGS
    { name: "Romanian Deadlift", muscleGroup: "Legs (Hamstrings)", secondaryMuscles: "Glutes, Lower Back", equipmentType: "Barbell", difficulty: "INTERMEDIATE", description: "Hinge at hips with slight knee bend, lower barbell along legs." },
    { name: "Dumbbell Romanian Deadlift", muscleGroup: "Legs (Hamstrings)", secondaryMuscles: "Glutes", equipmentType: "Dumbbell", difficulty: "BEGINNER", description: "Same as barbell RDL but with dumbbells." },
    { name: "Leg Curl", muscleGroup: "Legs (Hamstrings)", secondaryMuscles: "", equipmentType: "Machine", difficulty: "BEGINNER", description: "Curl legs against padded lever, lying face down." },
    { name: "Good Mornings", muscleGroup: "Legs (Hamstrings)", secondaryMuscles: "Lower Back, Glutes", equipmentType: "Barbell", difficulty: "INTERMEDIATE", description: "Bar on back, hinge forward at hips keeping back straight." },
    { name: "Nordic Hamstring Curl", muscleGroup: "Legs (Hamstrings)", secondaryMuscles: "", equipmentType: "Bodyweight", difficulty: "ADVANCED", description: "Kneel, slowly lower body forward using hamstring control." },
    // LEGS - GLUTES
    { name: "Hip Thrust", muscleGroup: "Legs (Glutes)", secondaryMuscles: "Hamstrings", equipmentType: "Barbell", difficulty: "INTERMEDIATE", description: "Upper back on bench, barbell on hips, thrust hips upward." },
    { name: "Glute Bridge", muscleGroup: "Legs (Glutes)", secondaryMuscles: "Hamstrings", equipmentType: "Bodyweight", difficulty: "BEGINNER", description: "Lie on back, feet flat, drive hips upward." },
    { name: "Cable Pull-Through", muscleGroup: "Legs (Glutes)", secondaryMuscles: "Hamstrings", equipmentType: "Cable", difficulty: "BEGINNER", description: "Face away from low cable, hinge and pull through legs." },
    { name: "Kettlebell Swing", muscleGroup: "Legs (Glutes)", secondaryMuscles: "Hamstrings, Core, Shoulders", equipmentType: "Kettlebell", difficulty: "INTERMEDIATE", description: "Hinge and swing kettlebell to shoulder height using hip drive." },
    { name: "Sumo Deadlift", muscleGroup: "Legs (Glutes)", secondaryMuscles: "Quads, Hamstrings", equipmentType: "Barbell", difficulty: "INTERMEDIATE", description: "Wide stance deadlift emphasizing glutes and inner thigh." },
    // CALVES
    { name: "Standing Calf Raise", muscleGroup: "Calves", secondaryMuscles: "", equipmentType: "Machine", difficulty: "BEGINNER", description: "Stand on edge of platform, raise heels as high as possible." },
    { name: "Seated Calf Raise", muscleGroup: "Calves", secondaryMuscles: "", equipmentType: "Machine", difficulty: "BEGINNER", description: "Seated, raise heels with weight on knees." },
    { name: "Single-Leg Calf Raise", muscleGroup: "Calves", secondaryMuscles: "", equipmentType: "Bodyweight", difficulty: "BEGINNER", description: "Stand on one foot on edge of step, raise heel." },
    // CORE
    { name: "Plank", muscleGroup: "Core", secondaryMuscles: "Shoulders", equipmentType: "Bodyweight", difficulty: "BEGINNER", description: "Hold push-up position on forearms, body straight." },
    { name: "Hanging Leg Raise", muscleGroup: "Core", secondaryMuscles: "Hip Flexors", equipmentType: "Bodyweight", difficulty: "INTERMEDIATE", description: "Hang from bar, raise legs to parallel or higher." },
    { name: "Ab Wheel Rollout", muscleGroup: "Core", secondaryMuscles: "Shoulders", equipmentType: "Bodyweight", difficulty: "ADVANCED", description: "Kneel with ab wheel, roll forward extending body, roll back." },
    { name: "Russian Twist", muscleGroup: "Core", secondaryMuscles: "Obliques", equipmentType: "Bodyweight", difficulty: "BEGINNER", description: "Seated, lean back, rotate torso side to side." },
    { name: "Cable Woodchop", muscleGroup: "Core", secondaryMuscles: "Obliques, Shoulders", equipmentType: "Cable", difficulty: "INTERMEDIATE", description: "Rotate and pull cable diagonally across body." },
    { name: "Dead Bug", muscleGroup: "Core", secondaryMuscles: "", equipmentType: "Bodyweight", difficulty: "BEGINNER", description: "Lie on back, extend opposite arm and leg while keeping core tight." },
    { name: "Mountain Climbers", muscleGroup: "Core", secondaryMuscles: "Shoulders, Hip Flexors", equipmentType: "Bodyweight", difficulty: "BEGINNER", description: "In push-up position, alternate driving knees toward chest." },
    { name: "Turkish Get-Up", muscleGroup: "Core", secondaryMuscles: "Shoulders, Full Body", equipmentType: "Kettlebell", difficulty: "ADVANCED", description: "From lying to standing while holding kettlebell overhead." },
    // FULL BODY
    { name: "Barbell Clean and Press", muscleGroup: "Full Body", secondaryMuscles: "Legs, Back, Shoulders", equipmentType: "Barbell", difficulty: "ADVANCED", description: "Clean barbell to shoulders then press overhead." },
    { name: "Thrusters", muscleGroup: "Full Body", secondaryMuscles: "Quads, Shoulders", equipmentType: "Barbell", difficulty: "INTERMEDIATE", description: "Front squat into overhead press in one movement." },
    { name: "Burpees", muscleGroup: "Full Body", secondaryMuscles: "Chest, Legs, Core", equipmentType: "Bodyweight", difficulty: "INTERMEDIATE", description: "Drop to push-up, jump feet forward, jump up." },
    { name: "Man Makers", muscleGroup: "Full Body", secondaryMuscles: "Everything", equipmentType: "Dumbbell", difficulty: "ADVANCED", description: "Push-up, row each arm, clean, press — with dumbbells." },
    { name: "Kettlebell Clean and Press", muscleGroup: "Full Body", secondaryMuscles: "Legs, Core, Shoulders", equipmentType: "Kettlebell", difficulty: "INTERMEDIATE", description: "Clean kettlebell to rack position, press overhead." },
    { name: "Battle Ropes", muscleGroup: "Full Body", secondaryMuscles: "Shoulders, Core", equipmentType: "Bodyweight", difficulty: "BEGINNER", description: "Alternate slamming heavy ropes up and down." },
    { name: "Box Jumps", muscleGroup: "Full Body", secondaryMuscles: "Quads, Glutes, Calves", equipmentType: "Bodyweight", difficulty: "INTERMEDIATE", description: "Jump onto a box or platform, step or jump down." },
    { name: "Farmers Walk", muscleGroup: "Full Body", secondaryMuscles: "Forearms, Core, Traps", equipmentType: "Dumbbell", difficulty: "BEGINNER", description: "Hold heavy dumbbells at sides, walk with good posture." },
    { name: "Kettlebell Snatch", muscleGroup: "Full Body", secondaryMuscles: "Shoulders, Hips", equipmentType: "Kettlebell", difficulty: "ADVANCED", description: "Swing kettlebell from between legs to overhead in one motion." },
    { name: "Wall Balls", muscleGroup: "Full Body", secondaryMuscles: "Quads, Shoulders", equipmentType: "Bodyweight", difficulty: "INTERMEDIATE", description: "Squat with medicine ball, throw to target on wall." },
    // BAND EXERCISES
    { name: "Band Pull-Apart", muscleGroup: "Shoulders", secondaryMuscles: "Upper Back", equipmentType: "Band", difficulty: "BEGINNER", description: "Hold band at arm's length, pull apart squeezing shoulder blades." },
    { name: "Band Squat", muscleGroup: "Legs (Quads)", secondaryMuscles: "Glutes", equipmentType: "Band", difficulty: "BEGINNER", description: "Stand on band, squat with band over shoulders." },
    { name: "Band Rows", muscleGroup: "Back", secondaryMuscles: "Biceps", equipmentType: "Band", difficulty: "BEGINNER", description: "Anchor band, pull toward torso squeezing back." },
    { name: "Band Bicep Curl", muscleGroup: "Biceps", secondaryMuscles: "", equipmentType: "Band", difficulty: "BEGINNER", description: "Stand on band, curl handles upward." },
    { name: "Band Tricep Pushdown", muscleGroup: "Triceps", secondaryMuscles: "", equipmentType: "Band", difficulty: "BEGINNER", description: "Anchor band above, push down extending arms." },
  ]

  for (const ex of exercises) {
    const id = gid()
    await prisma.$executeRawUnsafe(
      `INSERT OR IGNORE INTO "Exercise" ("id","name","description","muscleGroup","secondaryMuscles","equipmentType","difficulty","createdAt") VALUES (?,?,?,?,?,?,?,?)`,
      id, ex.name, ex.description, ex.muscleGroup, ex.secondaryMuscles, ex.equipmentType, ex.difficulty, now
    )
  }
}

async function seedFoods() {
  const now = new Date().toISOString()
  const foods = [
    // PROTEINS
    { name: "Chicken Breast (cooked)", category: "Protein", servingSize: 4, servingUnit: "oz", calories: 187, protein: 35, carbs: 0, fat: 4 },
    { name: "Salmon (cooked)", category: "Protein", servingSize: 4, servingUnit: "oz", calories: 234, protein: 25, carbs: 0, fat: 14 },
    { name: "Tuna (canned, water)", category: "Protein", servingSize: 3, servingUnit: "oz", calories: 90, protein: 20, carbs: 0, fat: 1 },
    { name: "Ground Beef 90/10 (cooked)", category: "Protein", servingSize: 4, servingUnit: "oz", calories: 200, protein: 22, carbs: 0, fat: 11 },
    { name: "Whole Eggs", category: "Protein", servingSize: 1, servingUnit: "large", calories: 72, protein: 6, carbs: 0.4, fat: 5 },
    { name: "Egg Whites", category: "Protein", servingSize: 3, servingUnit: "large", calories: 51, protein: 11, carbs: 0.5, fat: 0 },
    { name: "Greek Yogurt (plain, nonfat)", category: "Protein", servingSize: 1, servingUnit: "cup", calories: 130, protein: 22, carbs: 8, fat: 0 },
    { name: "Whey Protein Shake", category: "Protein", servingSize: 1, servingUnit: "scoop", calories: 120, protein: 25, carbs: 3, fat: 1 },
    { name: "Turkey Breast (cooked)", category: "Protein", servingSize: 4, servingUnit: "oz", calories: 153, protein: 34, carbs: 0, fat: 1 },
    { name: "Shrimp (cooked)", category: "Protein", servingSize: 4, servingUnit: "oz", calories: 112, protein: 24, carbs: 1, fat: 1 },
    { name: "Sirloin Steak (cooked)", category: "Protein", servingSize: 4, servingUnit: "oz", calories: 207, protein: 33, carbs: 0, fat: 8 },
    { name: "Pork Chop (cooked)", category: "Protein", servingSize: 4, servingUnit: "oz", calories: 187, protein: 30, carbs: 0, fat: 7 },
    { name: "Tofu (firm)", category: "Protein", servingSize: 4, servingUnit: "oz", calories: 88, protein: 10, carbs: 2, fat: 5 },
    { name: "Cottage Cheese (low-fat)", category: "Protein", servingSize: 1, servingUnit: "cup", calories: 183, protein: 28, carbs: 6, fat: 5 },
    { name: "Beef Jerky", category: "Protein", servingSize: 1, servingUnit: "oz", calories: 82, protein: 14, carbs: 3, fat: 1 },
    // CARBS
    { name: "White Rice (cooked)", category: "Carbs", servingSize: 1, servingUnit: "cup", calories: 204, protein: 4, carbs: 44, fat: 0.4 },
    { name: "Brown Rice (cooked)", category: "Carbs", servingSize: 1, servingUnit: "cup", calories: 216, protein: 5, carbs: 45, fat: 1.8 },
    { name: "Oatmeal (dry)", category: "Carbs", servingSize: 0.5, servingUnit: "cup", calories: 150, protein: 5, carbs: 27, fat: 3 },
    { name: "Sweet Potato (baked)", category: "Carbs", servingSize: 1, servingUnit: "medium", calories: 103, protein: 2, carbs: 24, fat: 0 },
    { name: "White Potato (baked)", category: "Carbs", servingSize: 1, servingUnit: "medium", calories: 161, protein: 4, carbs: 37, fat: 0 },
    { name: "Pasta (cooked)", category: "Carbs", servingSize: 1, servingUnit: "cup", calories: 220, protein: 8, carbs: 43, fat: 1.3 },
    { name: "White Bread", category: "Carbs", servingSize: 1, servingUnit: "slice", calories: 79, protein: 3, carbs: 15, fat: 1 },
    { name: "Wheat Bread", category: "Carbs", servingSize: 1, servingUnit: "slice", calories: 81, protein: 4, carbs: 14, fat: 1 },
    { name: "Banana", category: "Carbs", servingSize: 1, servingUnit: "medium", calories: 105, protein: 1.3, carbs: 27, fat: 0.4 },
    { name: "Apple", category: "Carbs", servingSize: 1, servingUnit: "medium", calories: 95, protein: 0.5, carbs: 25, fat: 0.3 },
    { name: "Blueberries", category: "Carbs", servingSize: 1, servingUnit: "cup", calories: 84, protein: 1, carbs: 21, fat: 0.5 },
    { name: "Quinoa (cooked)", category: "Carbs", servingSize: 1, servingUnit: "cup", calories: 222, protein: 8, carbs: 39, fat: 3.6 },
    { name: "Flour Tortilla", category: "Carbs", servingSize: 1, servingUnit: "large", calories: 160, protein: 4, carbs: 27, fat: 4 },
    { name: "Bagel", category: "Carbs", servingSize: 1, servingUnit: "medium", calories: 270, protein: 10, carbs: 53, fat: 1.5 },
    { name: "Granola", category: "Carbs", servingSize: 0.5, servingUnit: "cup", calories: 200, protein: 5, carbs: 32, fat: 7 },
    // FATS
    { name: "Olive Oil", category: "Fats", servingSize: 1, servingUnit: "tbsp", calories: 119, protein: 0, carbs: 0, fat: 14 },
    { name: "Peanut Butter", category: "Fats", servingSize: 2, servingUnit: "tbsp", calories: 190, protein: 7, carbs: 7, fat: 16 },
    { name: "Almond Butter", category: "Fats", servingSize: 2, servingUnit: "tbsp", calories: 196, protein: 7, carbs: 6, fat: 18 },
    { name: "Almonds", category: "Fats", servingSize: 1, servingUnit: "oz", calories: 164, protein: 6, carbs: 6, fat: 14 },
    { name: "Avocado", category: "Fats", servingSize: 0.5, servingUnit: "medium", calories: 120, protein: 1.5, carbs: 6, fat: 11 },
    { name: "Cheddar Cheese", category: "Fats", servingSize: 1, servingUnit: "oz", calories: 113, protein: 7, carbs: 0.4, fat: 9 },
    { name: "Butter", category: "Fats", servingSize: 1, servingUnit: "tbsp", calories: 102, protein: 0, carbs: 0, fat: 12 },
    { name: "Coconut Oil", category: "Fats", servingSize: 1, servingUnit: "tbsp", calories: 121, protein: 0, carbs: 0, fat: 14 },
    { name: "Walnuts", category: "Fats", servingSize: 1, servingUnit: "oz", calories: 185, protein: 4, carbs: 4, fat: 18 },
    { name: "Dark Chocolate (70%)", category: "Fats", servingSize: 1, servingUnit: "oz", calories: 170, protein: 2, carbs: 13, fat: 12 },
    // VEGETABLES
    { name: "Broccoli", category: "Vegetables", servingSize: 1, servingUnit: "cup", calories: 55, protein: 4, carbs: 11, fat: 0.6 },
    { name: "Spinach (raw)", category: "Vegetables", servingSize: 2, servingUnit: "cups", calories: 14, protein: 2, carbs: 2, fat: 0 },
    { name: "Mixed Greens", category: "Vegetables", servingSize: 2, servingUnit: "cups", calories: 18, protein: 2, carbs: 3, fat: 0 },
    { name: "Bell Pepper", category: "Vegetables", servingSize: 1, servingUnit: "medium", calories: 30, protein: 1, carbs: 7, fat: 0 },
    { name: "Asparagus", category: "Vegetables", servingSize: 6, servingUnit: "spears", calories: 20, protein: 2, carbs: 4, fat: 0 },
    { name: "Green Beans", category: "Vegetables", servingSize: 1, servingUnit: "cup", calories: 34, protein: 2, carbs: 8, fat: 0 },
    { name: "Mushrooms", category: "Vegetables", servingSize: 1, servingUnit: "cup", calories: 15, protein: 2, carbs: 2, fat: 0 },
    { name: "Onion", category: "Vegetables", servingSize: 0.5, servingUnit: "medium", calories: 22, protein: 0.5, carbs: 5, fat: 0 },
    { name: "Tomato", category: "Vegetables", servingSize: 1, servingUnit: "medium", calories: 22, protein: 1, carbs: 5, fat: 0 },
    { name: "Cucumber", category: "Vegetables", servingSize: 0.5, servingUnit: "medium", calories: 8, protein: 0.3, carbs: 2, fat: 0 },
    { name: "Carrots", category: "Vegetables", servingSize: 1, servingUnit: "medium", calories: 25, protein: 0.6, carbs: 6, fat: 0 },
    { name: "Zucchini", category: "Vegetables", servingSize: 1, servingUnit: "medium", calories: 33, protein: 2, carbs: 6, fat: 0.6 },
    // COMMON MEALS
    { name: "Protein Shake (whey + milk)", category: "Meals", servingSize: 1, servingUnit: "shake", calories: 270, protein: 35, carbs: 15, fat: 5 },
    { name: "Protein Bar", category: "Meals", servingSize: 1, servingUnit: "bar", calories: 230, protein: 20, carbs: 25, fat: 8 },
    { name: "Chicken Burrito", category: "Meals", servingSize: 1, servingUnit: "burrito", calories: 580, protein: 35, carbs: 60, fat: 20 },
    { name: "Pizza Slice (cheese)", category: "Meals", servingSize: 1, servingUnit: "slice", calories: 285, protein: 12, carbs: 36, fat: 10 },
    { name: "Cheeseburger", category: "Meals", servingSize: 1, servingUnit: "burger", calories: 530, protein: 28, carbs: 40, fat: 27 },
    { name: "Grilled Chicken Salad", category: "Meals", servingSize: 1, servingUnit: "bowl", calories: 350, protein: 38, carbs: 15, fat: 15 },
    { name: "Chicken and Rice Bowl", category: "Meals", servingSize: 1, servingUnit: "bowl", calories: 450, protein: 40, carbs: 50, fat: 8 },
    { name: "Steak and Potatoes", category: "Meals", servingSize: 1, servingUnit: "plate", calories: 550, protein: 42, carbs: 40, fat: 18 },
    { name: "Oatmeal with Protein", category: "Meals", servingSize: 1, servingUnit: "bowl", calories: 310, protein: 30, carbs: 35, fat: 5 },
    { name: "Turkey Sandwich", category: "Meals", servingSize: 1, servingUnit: "sandwich", calories: 350, protein: 25, carbs: 35, fat: 10 },
  ]

  for (const f of foods) {
    const id = gid()
    await prisma.$executeRawUnsafe(
      `INSERT OR IGNORE INTO "Food" ("id","name","category","servingSize","servingUnit","calories","protein","carbs","fat","isCustom","createdAt") VALUES (?,?,?,?,?,?,?,?,?,0,?)`,
      id, f.name, f.category, f.servingSize, f.servingUnit, f.calories, f.protein, f.carbs, f.fat, now
    )
  }
}

async function seedCourses() {
  const now = new Date().toISOString()
  const courses = [
    { name: "Applied Probability and Statistics", credits: 3, status: "COMPLETED", sortOrder: 1 },
    { name: "Scripting & Programming Applications", credits: 4, status: "COMPLETED", sortOrder: 2 },
    { name: "Introduction to Communication", credits: 3, status: "COMPLETED", sortOrder: 3 },
    { name: "Composition: Successful", credits: 3, status: "COMPLETED", sortOrder: 4 },
    { name: "American Politics & the US Constitution", credits: 3, status: "COMPLETED", sortOrder: 5 },
    { name: "Software Design and Quality Assurance", credits: 3, status: "COMPLETED", sortOrder: 6 },
    { name: "Web Development Foundations", credits: 3, status: "COMPLETED", sortOrder: 7 },
    { name: "Data Management - Foundations", credits: 3, status: "COMPLETED", sortOrder: 8 },
    { name: "Data Management - Applications", credits: 4, status: "COMPLETED", sortOrder: 9 },
    { name: "Network and Security - Foundations", credits: 3, status: "COMPLETED", sortOrder: 10 },
    { name: "Practical Applications of Prompt", credits: 2, status: "COMPLETED", sortOrder: 11 },
    { name: "Linux Foundations", credits: 3, status: "COMPLETED", sortOrder: 12 },
    { name: "Java Fundamentals", credits: 3, status: "COMPLETED", sortOrder: 13 },
    { name: "Introduction to Computer Science", credits: 4, status: "COMPLETED", sortOrder: 14 },
    { name: "Intro to Systems Thinking & Apps", credits: 3, status: "COMPLETED", sortOrder: 15 },
    { name: "Computer Architecture", credits: 3, status: "COMPLETED", sortOrder: 16 },
    { name: "Operating Systems for Comp Scientists", credits: 3, status: "ACTIVE", sortOrder: 17 },
    { name: "Java Frameworks", credits: 3, status: "ACTIVE", sortOrder: 18 },
    { name: "Version Control", credits: 1, status: "ACTIVE", sortOrder: 19 },
    { name: "Calculus I", credits: 4, status: "ACTIVE", sortOrder: 20 },
    { name: "Ethics in Technology", credits: 3, status: "NOT_STARTED", sortOrder: 21 },
    { name: "Health, Fitness, and Wellness", credits: 4, status: "NOT_STARTED", sortOrder: 22 },
    { name: "Fundamentals of Information Security", credits: 3, status: "NOT_STARTED", sortOrder: 23 },
    { name: "Business of IT - Applications", credits: 4, status: "NOT_STARTED", sortOrder: 24 },
    { name: "Natural Science Lab", credits: 2, status: "NOT_STARTED", sortOrder: 25 },
    { name: "Advanced Java", credits: 3, status: "NOT_STARTED", sortOrder: 26 },
    { name: "Discrete Mathematics I", credits: 4, status: "NOT_STARTED", sortOrder: 27 },
    { name: "Discrete Mathematics II", credits: 4, status: "NOT_STARTED", sortOrder: 28 },
    { name: "Data Structures and Algorithms II", credits: 4, status: "NOT_STARTED", sortOrder: 29 },
    { name: "Formal Languages Overview", credits: 3, status: "NOT_STARTED", sortOrder: 30 },
    { name: "Back-End Programming", credits: 3, status: "NOT_STARTED", sortOrder: 31 },
    { name: "Applied Algorithms and Reasoning", credits: 3, status: "NOT_STARTED", sortOrder: 32 },
    { name: "Software Engineering", credits: 4, status: "NOT_STARTED", sortOrder: 33 },
    { name: "Intro to AI for Comp Scientists", credits: 2, status: "NOT_STARTED", sortOrder: 34 },
    { name: "AI Optimization for Comp Scientists", credits: 3, status: "NOT_STARTED", sortOrder: 35 },
    { name: "AI & Machine Learning Foundations", credits: 3, status: "NOT_STARTED", sortOrder: 36 },
    { name: "Computer Science Project with Team", credits: 3, status: "NOT_STARTED", sortOrder: 37 },
  ]
  for (const c of courses) {
    const id = gid()
    await prisma.$executeRawUnsafe(
      `INSERT OR IGNORE INTO "Course" ("id","name","credits","status","sortOrder","createdAt") VALUES (?,?,?,?,?,?)`,
      id, c.name, c.credits, c.status, c.sortOrder, now
    )
  }
}
