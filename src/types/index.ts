export type ReviewStatus = "unreviewed" | "basic" | "mastered" | "proficient"
export type Difficulty = "easy" | "medium" | "hard"

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  unreviewed: "未复习",
  basic: "略懂",
  mastered: "掌握",
  proficient: "熟练",
}

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: "易",
  medium: "中",
  hard: "难",
}

export const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  easy: "bg-green-100 text-green-700",
  medium: "bg-yellow-100 text-yellow-700",
  hard: "bg-red-100 text-red-700",
}

export const REVIEW_STATUS_COLORS: Record<ReviewStatus, string> = {
  unreviewed: "bg-gray-100 text-gray-500",
  basic: "bg-blue-100 text-blue-700",
  mastered: "bg-green-100 text-green-700",
  proficient: "bg-amber-100 text-amber-700",
}

export interface BookCandidate {
  title: string
  author?: string
  publisher?: string
  isbn?: string
  coverUrl?: string
}

export interface KnowledgePointItem {
  id: string
  name: string
  importance: number
  difficulty: Difficulty
  summary: string | null
  order: number
  reviewStatus: ReviewStatus
  hasExplanation: boolean
  hasExtension: boolean
  nextReviewAt?: string | null
  reviewCount?: number
}

export interface ChapterWithProgress {
  id: string
  title: string
  order: number
  pointsGenerated: boolean
  totalPoints: number
  completedPoints: number
  progressPercent: number
  duePoints?: number
}