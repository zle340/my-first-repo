"use client"

import FlashcardsReview from "@/components/FlashcardReview"
import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import {
  ChevronLeft,
  Star,
  Loader2,
  Sparkles,
  Lightbulb,
  BookOpen,
  Layers,
  List,
} from "lucide-react"
import { toast } from "sonner"
import {
  type KnowledgePointItem,
  type ReviewStatus,
  type Difficulty,
  REVIEW_STATUS_LABELS,
  REVIEW_STATUS_COLORS,
  DIFFICULTY_LABELS,
  DIFFICULTY_COLORS,
} from "@/types"

const STATUS_ORDER: ReviewStatus[] = ["unreviewed", "basic", "mastered", "proficient"]

export default function ChapterReviewPage() {
  const params = useParams()
  const bookId = params.bookId as string
  const chapterId = params.chapterId as string

  const [points, setPoints] = useState<KnowledgePointItem[]>([])
  const [chapterTitle, setChapterTitle] = useState("")
  const [generated, setGenerated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [explanation, setExplanation] = useState<Record<string, string | null>>({})
  const [extensions, setExtensions] = useState<Record<string, { question: string; answer: string }[] | null>>({})
  const [loadingExplain, setLoadingExplain] = useState<Record<string, boolean>>({})
  const [loadingExtend, setLoadingExtend] = useState<Record<string, boolean>>({})
  const [reviewMode, setReviewMode] = useState(false)

  const fetchPoints = useCallback(async () => {
    const res = await fetch(`/api/chapters/${chapterId}/knowledge-points`)
    const data = await res.json()
    setChapterTitle(data.chapterTitle)
    setGenerated(data.generated)
    setPoints((data.points || []).sort((a: any, b: any) => {
      const aDue = a.nextReviewAt ? new Date(a.nextReviewAt).getTime() : 0
      const bDue = b.nextReviewAt ? new Date(b.nextReviewAt).getTime() : 0
      const now = Date.now()
      const aOverdue = aDue > 0 && aDue <= now ? 1 : 0
      const bOverdue = bDue > 0 && bDue <= now ? 1 : 0
      return bOverdue - aOverdue || b.importance - a.importance
    }))
    setLoading(false)
  }, [chapterId])

  useEffect(() => {
    fetchPoints()
  }, [fetchPoints])

  async function handleGenerate() {
    setGenerating(true)
    const res = await fetch(`/api/chapters/${chapterId}/knowledge-points/generate`, {
      method: "POST",
    })
    if (res.ok) {
      toast.success("知识点生成成功")
      await fetchPoints()
    } else {
      toast.error("生成失败，请重试")
    }
    setGenerating(false)
  }

  async function handleExplain(id: string) {
    if (explanation[id] !== undefined) return
    setLoadingExplain((prev) => ({ ...prev, [id]: true }))
    const res = await fetch(`/api/knowledge-points/${id}/explanation`, { method: "POST" })
    if (res.ok) {
      const data = await res.json()
      setExplanation((prev) => ({ ...prev, [id]: data.explanation }))
    } else {
      toast.error("解析生成失败")
    }
    setLoadingExplain((prev) => ({ ...prev, [id]: false }))
  }

  async function handleFlashcardStatusChange(kpId: string, newStatus: ReviewStatus) {
    setPoints((prev) =>
      prev.map((p) => (p.id === kpId ? { ...p, reviewStatus: newStatus } : p))
    )
    const res = await fetch(`/api/knowledge-points/${kpId}/progress`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    })
    if (!res.ok) {
      setPoints((prev) =>
        prev.map((p) => (p.id === kpId ? { ...p, reviewStatus: p.reviewStatus } : p))
      )
      toast.error("更新失败")
    }
  }

  async function handleExtend(id: string) {
    if (extensions[id] !== undefined) return
    setLoadingExtend((prev) => ({ ...prev, [id]: true }))
    const res = await fetch(`/api/knowledge-points/${id}/extension`, { method: "POST" })
    if (res.ok) {
      const data = await res.json()
      setExtensions((prev) => ({ ...prev, [id]: data.extension }))
    } else {
      toast.error("拓展生成失败")
    }
    setLoadingExtend((prev) => ({ ...prev, [id]: false }))
  }

  async function handleStatusChange(kpId: string, currentStatus: ReviewStatus) {
    const idx = STATUS_ORDER.indexOf(currentStatus)
    const nextStatus = STATUS_ORDER[(idx + 1) % STATUS_ORDER.length]

    // 乐观更新
    setPoints((prev) =>
      prev.map((p) => (p.id === kpId ? { ...p, reviewStatus: nextStatus } : p))
    )

    const res = await fetch(`/api/knowledge-points/${kpId}/progress`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    })
    if (!res.ok) {
      // 回滚
      setPoints((prev) =>
        prev.map((p) => (p.id === kpId ? { ...p, reviewStatus: currentStatus } : p))
      )
      toast.error("更新失败")
    }
  }

  const completed = points.filter(
    (p) => p.reviewStatus === "mastered" || p.reviewStatus === "proficient"
  ).length
  const progressPercent = points.length > 0 ? Math.round((completed / points.length) * 100) : 0

  function renderStars(count: number) {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-3.5 w-3.5 ${i < count ? "fill-amber-400 text-amber-400" : "text-stone-200"}`}
      />
    ))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link href={`/books/${bookId}`}>
          <Button variant="ghost" size="icon">
            <ChevronLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-bold truncate">{chapterTitle}</h1>
        </div>
      </div>

      {!generated ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <Sparkles className="h-12 w-12 text-stone-300 mb-3" />
            <p className="text-muted-foreground mb-4">该章节尚未生成知识点</p>
            <Button onClick={handleGenerate} disabled={generating} className="gap-2">
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  AI 生成中...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  生成知识点
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* 进度条 */}
          <Card>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">复习进度</span>
                <span className="font-semibold">
                  {completed}/{points.length} · {progressPercent}%
                </span>
              </div>
              <Progress value={progressPercent} className="h-2" />
              <div className="flex items-center justify-center pt-1">
                <div className="bg-stone-100 rounded-lg p-0.5 flex gap-0.5">
                  <button
                    onClick={() => setReviewMode(false)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                      !reviewMode
                        ? "bg-white text-stone-900 shadow-sm"
                        : "text-stone-500 hover:text-stone-700"
                    }`}
                  >
                    <List className="h-4 w-4" />
                    列表
                  </button>
                  <button
                    onClick={() => setReviewMode(true)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                      reviewMode
                        ? "bg-white text-stone-900 shadow-sm"
                        : "text-stone-500 hover:text-stone-700"
                    }`}
                  >
                    <Layers className="h-4 w-4" />
                    复习
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>

          {reviewMode ? (
            <FlashcardsReview
              points={points}
              onStatusChange={handleFlashcardStatusChange}
              onExplain={handleExplain}
              onExtend={handleExtend}
              explanation={explanation}
              extensions={extensions}
              loadingExplain={loadingExplain}
              loadingExtend={loadingExtend}
              onExit={() => setReviewMode(false)}
            />
          ) : (
            <Accordion className="space-y-2">
            {points.map((point, idx) => (
              <AccordionItem key={point.id} value={point.id} className="border rounded-lg bg-white">
                <Card className="border-0 shadow-none">
                  <CardContent className="p-0">
                    <AccordionTrigger className="px-4 py-3 hover:no-underline">
                      <div className="flex items-center gap-3 flex-1 min-w-0 text-left">
                        <span className="text-sm text-muted-foreground w-5 shrink-0">{idx + 1}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm truncate">{point.name}</span>
                            <div className="flex shrink-0">{renderStars(point.importance)}</div>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge
                              variant="outline"
                              className={`text-xs px-1.5 py-0 ${DIFFICULTY_COLORS[point.difficulty as Difficulty]}`}
                            >
                              {DIFFICULTY_LABELS[point.difficulty as Difficulty]}
                            </Badge>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                handleStatusChange(point.id, point.reviewStatus)
                              }}
                              className={`text-xs px-1.5 py-0 rounded-full border cursor-pointer transition-colors ${
                                REVIEW_STATUS_COLORS[point.reviewStatus]
                              }`}
                            >
                              {REVIEW_STATUS_LABELS[point.reviewStatus]}
                            </button>
                          </div>
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-4 pb-4 space-y-3">
                      {point.summary && (
                        <p className="text-sm text-muted-foreground">{point.summary}</p>
                      )}

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1"
                          onClick={() => handleExplain(point.id)}
                          disabled={loadingExplain[point.id]}
                        >
                          {loadingExplain[point.id] ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Lightbulb className="h-3.5 w-3.5" />
                          )}
                          解析
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1"
                          onClick={() => handleExtend(point.id)}
                          disabled={loadingExtend[point.id]}
                        >
                          {loadingExtend[point.id] ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <BookOpen className="h-3.5 w-3.5" />
                          )}
                          拓展
                        </Button>
                      </div>

                      {explanation[point.id] && (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                          <p className="text-sm font-medium text-emerald-800 mb-1">解析</p>
                          <p className="text-sm text-emerald-900">{explanation[point.id]}</p>
                        </div>
                      )}

                      {extensions[point.id] && extensions[point.id]!.length > 0 && (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                          <p className="text-sm font-medium text-amber-800 mb-2">拓展例题</p>
                          {extensions[point.id]!.map((item, ei) => (
                            <div key={ei} className="mb-2 last:mb-0">
                              <p className="text-sm font-medium text-amber-900">题{ei + 1}：{item.question}</p>
                              <p className="text-sm text-amber-800 mt-1">{item.answer}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </AccordionContent>
                  </CardContent>
                </Card>
              </AccordionItem>
            ))}
          </Accordion>
          )}

        </>
      )}
    </div>
  )
}