"use client"

import { useState, useCallback, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  ChevronLeft,
  ChevronRight,
  Star,
  Loader2,
  Lightbulb,
  BookOpen,
  RotateCcw,
  RotateCw,
} from "lucide-react"
import { toast } from "sonner"
import {
  type KnowledgePointItem,
  type ReviewStatus,
  type Difficulty,
  REVIEW_STATUS_LABELS,
  DIFFICULTY_LABELS,
  DIFFICULTY_COLORS,
} from "@/types"

const STATUS_ORDER: ReviewStatus[] = ["unreviewed", "basic", "mastered", "proficient"]

const STATUS_RATING_LABELS: Record<ReviewStatus, string> = {
  unreviewed: "需要复习",
  basic: "基本掌握",
  mastered: "已掌握",
  proficient: "很熟练",
}

const STATUS_RATING_COLORS: Record<ReviewStatus, string> = {
  unreviewed: "bg-red-100 text-red-700 hover:bg-red-200 border-red-200",
  basic: "bg-yellow-100 text-yellow-700 hover:bg-yellow-200 border-yellow-200",
  mastered: "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border-emerald-200",
  proficient: "bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-200",
}

interface FlashcardsReviewProps {
  points: KnowledgePointItem[]
  onStatusChange: (kpId: string, newStatus: ReviewStatus) => Promise<void>
  onExplain: (id: string) => Promise<void>
  onExtend: (id: string) => Promise<void>
  explanation: Record<string, string | null>
  extensions: Record<string, { question: string; answer: string }[] | null>
  loadingExplain: Record<string, boolean>
  loadingExtend: Record<string, boolean>
  onExit: () => void
}

export default function FlashcardsReview({
  points,
  onStatusChange,
  onExplain,
  onExtend,
  explanation,
  extensions,
  loadingExplain,
  loadingExtend,
  onExit,
}: FlashcardsReviewProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [animDir, setAnimDir] = useState<"left" | "right" | null>(null)

  const current = points[currentIndex]
  const total = points.length

  const goNext = useCallback(() => {
    if (currentIndex < total - 1) {
      setAnimDir("left")
      setTimeout(() => {
        setCurrentIndex((i) => i + 1)
        setFlipped(false)
        setAnimDir(null)
      }, 150)
    }
  }, [currentIndex, total])

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setAnimDir("right")
      setTimeout(() => {
        setCurrentIndex((i) => i - 1)
        setFlipped(false)
        setAnimDir(null)
      }, 150)
    }
  }, [currentIndex])

  const handleRate = useCallback(
    async (status: ReviewStatus) => {
      await onStatusChange(current.id, status)
      // 自动翻到下一张
      setTimeout(() => goNext(), 300)
    },
    [current, onStatusChange, goNext]
  )

  // 键盘快捷键
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === " ") {
        e.preventDefault()
        setFlipped((prev) => !prev)
      } else if (e.key === "ArrowLeft") {
        goPrev()
      } else if (e.key === "ArrowRight") {
        goNext()
      } else if (["1", "2", "3", "4"].includes(e.key)) {
        const idx = parseInt(e.key) - 1
        if (STATUS_ORDER[idx]) handleRate(STATUS_ORDER[idx])
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [goNext, goPrev, handleRate])
  if (!current) return null

  const completed = points.filter(
    (p) => p.reviewStatus === "mastered" || p.reviewStatus === "proficient"
  ).length
  const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0
  const currentCompleted =
    current.reviewStatus === "mastered" || current.reviewStatus === "proficient"

  function renderStars(count: number) {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${i < count ? "fill-amber-400 text-amber-400" : "text-stone-200"}`}
      />
    ))
  }

  return (
    <div className="space-y-4">
      {/* 顶部导航 */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onExit} className="gap-1">
          <RotateCw className="h-4 w-4" />
          返回列表
        </Button>
        <span className="text-sm text-muted-foreground">
          {currentIndex + 1} / {total}
        </span>
      </div>

      {/* 全局进度 */}
      <Progress value={progressPercent} className="h-1.5" />

      {/* 卡片区域 */}
      <div className="relative" style={{ minHeight: "360px" }}>
        <div
          onClick={() => setFlipped(!flipped)}
          className={`cursor-pointer transition-all duration-200 ${
            animDir === "left"
              ? "-translate-x-4 opacity-0"
              : animDir === "right"
              ? "translate-x-4 opacity-0"
              : "translate-x-0 opacity-100"
          }`}
        >
          <div
            className={`bg-white rounded-xl border-2 transition-all duration-300 p-6 ${
              flipped
                ? "border-emerald-300 shadow-lg"
                : "border-stone-200 shadow-sm hover:shadow-md hover:border-stone-300"
            }`}
          >
            {!flipped ? (
              /* 正面：知识点名称 */
              <div className="flex flex-col items-center justify-center text-center py-8 space-y-4">
                <div className="flex items-center gap-1">{renderStars(current.importance)}</div>
                <Badge
                  variant="outline"
                  className={`text-xs ${DIFFICULTY_COLORS[current.difficulty as Difficulty]}`}
                >
                  {DIFFICULTY_LABELS[current.difficulty as Difficulty]}
                </Badge>
                <h3 className="text-xl font-bold leading-relaxed">{current.name}</h3>
                {current.summary && (
                  <p className="text-sm text-muted-foreground max-w-md">{current.summary}</p>
                )}
                <p className="text-xs text-stone-400 mt-4">点击卡片翻转查看详情</p>
              </div>
            ) : (
              /* 背面：详解与操作 */
              <div className="space-y-4 py-4">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold">{current.name}</span>
                  <div className="flex shrink-0">{renderStars(current.importance)}</div>
                </div>

                {/* 当前掌握状态 */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">当前状态：</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full border font-medium ${
                      currentCompleted
                        ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                        : "bg-stone-100 text-stone-600 border-stone-200"
                    }`}
                  >
                    {REVIEW_STATUS_LABELS[current.reviewStatus]}
                  </span>
                </div>

                {/* 解析 */}
                {explanation[current.id] ? (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                    <p className="text-sm font-medium text-emerald-800 mb-1">通俗解析</p>
                    <p className="text-sm text-emerald-900 leading-relaxed">
                      {explanation[current.id]}
                    </p>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={(e) => {
                      e.stopPropagation()
                      onExplain(current.id)
                    }}
                    disabled={loadingExplain[current.id]}
                  >
                    {loadingExplain[current.id] ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Lightbulb className="h-3.5 w-3.5" />
                    )}
                    查看解析
                  </Button>
                )}

                {/* 例题 */}
                {extensions[current.id] && extensions[current.id]!.length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <p className="text-sm font-medium text-amber-800 mb-2">例题</p>
                    {extensions[current.id]!.map((item, ei) => (
                      <div key={ei} className="mb-2 last:mb-0">
                        <p className="text-sm font-medium text-amber-900">
                          题{ei + 1}：{item.question}
                        </p>
                        <details className="mt-1">
                          <summary className="text-xs text-amber-600 cursor-pointer hover:text-amber-800">
                            查看答案
                          </summary>
                          <p className="text-sm text-amber-800 mt-1">{item.answer}</p>
                        </details>
                      </div>
                    ))}
                  </div>
                )}

                {!extensions[current.id] && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={(e) => {
                      e.stopPropagation()
                      onExtend(current.id)
                    }}
                    disabled={loadingExtend[current.id]}
                  >
                    {loadingExtend[current.id] ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <BookOpen className="h-3.5 w-3.5" />
                    )}
                    查看例题
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 评分按钮 */}
      <div className="space-y-3">
        <p className="text-xs text-center text-muted-foreground">你对这个知识点掌握得怎么样？</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STATUS_ORDER.map((status) => (
            <button
              key={status}
              onClick={() => handleRate(status)}
              className={`px-3 py-2.5 rounded-lg border text-sm font-medium transition-all active:scale-95 ${
                STATUS_RATING_COLORS[status]
              } ${
                current.reviewStatus === status
                  ? "ring-2 ring-offset-1 ring-stone-400"
                  : ""
              }`}
            >
              {STATUS_RATING_LABELS[status]}
            </button>
          ))}
        </div>
      </div>

      {/* 导航按钮 */}
      <div className="flex items-center justify-between gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={goPrev}
          disabled={currentIndex === 0}
          className="gap-1"
        >
          <ChevronLeft className="h-4 w-4" />
          上一个
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setFlipped(!flipped)}
          className="gap-1"
        >
          <RotateCw className="h-4 w-4" />
          {flipped ? "收起" : "翻转"}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={goNext}
          disabled={currentIndex >= total - 1}
          className="gap-1"
        >
          下一个
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* 键盘快捷键提示 */}
      <p className="text-xs text-center text-stone-400">
        空格=翻转 · ← → 切换 · 1-4 评分
      </p>
    </div>
  )
}
