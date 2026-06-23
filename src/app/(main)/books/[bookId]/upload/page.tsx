"use client"

import { useState, useRef, use } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ChevronLeft, Upload, Image, Loader2 } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"

export default function UploadPage({
  params,
}: {
  params: Promise<{ bookId: string }>
}) {
  const router = useRouter()
  // Next.js 16: use() to unwrap params synchronously
  const { bookId } = use(params)
  const [markdown, setMarkdown] = useState("")
  const [loading, setLoading] = useState(false)
  const [ocrText, setOcrText] = useState("")
  const [ocrLoading, setOcrLoading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  async function handleMarkdownSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!markdown.trim()) {
      toast.error("请输入大纲内容")
      return
    }
    setLoading(true)
    const res = await fetch("/api/outline/parse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookId, markdown }),
    })
    setLoading(false)
    if (res.ok) {
      toast.success("大纲解析成功")
      router.push(`/books/${bookId}`)
      router.refresh()
    } else {
      const errData = await res.json().catch(() => ({})); toast.error(errData.error || "解析失败，请检查格式")
    }
  }

  async function handleOCR(file: File) {
    setOcrLoading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const res = await fetch("/api/ocr", { method: "POST", body: formData })
      const result = await res.json()
      if (result.error) { toast.error(result.error); return }
      setOcrText(result.text)
      toast.success("文字识别完成，请确认和编辑")
    } catch {
      toast.error("OCR 识别失败，请重试")
    }
    setOcrLoading(false)
  }

  async function handleOCRSubmit() {
    if (!ocrText.trim()) {
      toast.error("识别结果为空")
      return
    }
    setLoading(true)
    const res = await fetch("/api/outline/parse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookId, markdown: ocrText }),
    })
    setLoading(false)
    if (res.ok) {
      toast.success("大纲解析成功")
      router.push(`/books/${bookId}`)
      router.refresh()
    } else {
      const errData = await res.json().catch(() => ({})); toast.error(errData.error || "解析失败，请检查格式")
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link href={`/books/${bookId}`}>
          <Button variant="ghost" size="icon">
            <ChevronLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="text-xl font-bold">上传大纲</h1>
      </div>

      <Tabs defaultValue="markdown" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="markdown">文本粘贴</TabsTrigger>
          <TabsTrigger value="image">图片上传</TabsTrigger>
        </TabsList>

        <TabsContent value="markdown">
          <Card>
            <CardContent className="pt-4">
              <form onSubmit={handleMarkdownSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Markdown 大纲</Label>
                  <p className="text-xs text-muted-foreground">
                    格式：一级标题 = 章节名，二级标题 = 小节名，列表项 = 知识点提示
                  </p>
                  <Textarea
                    value={markdown}
                    onChange={(e) => setMarkdown(e.target.value)}
                    placeholder={`# 第一章 函数与极限
- 函数的概念
- 极限的定义
- 无穷小与无穷大

# 第二章 导数与微分
- 导数的定义
- 求导法则
- 高阶导数`}
                    className="min-h-[300px] font-mono text-sm"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      解析中...
                    </>
                  ) : (
                    "解析大纲"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="image">
          <Card>
            <CardContent className="pt-4 space-y-4">
              {!ocrText && (
                <div
                  className="border-2 border-dashed border-stone-300 rounded-lg p-8 text-center hover:border-emerald-300 transition-colors cursor-pointer"
                  onClick={() => fileRef.current?.click()}
                >
                  {ocrLoading ? (
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 className="h-8 w-8 text-emerald-600 animate-spin" />
                      <p className="text-sm text-muted-foreground">AI 识别中...</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <Image className="h-8 w-8 text-stone-400" />
                      <p className="text-sm text-muted-foreground">
                        点击上传教材图片（JPG/PNG/WebP）
                      </p>
                      <p className="text-xs text-stone-400">单张不超过 10MB</p>
                    </div>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) handleOCR(file)
                    }}
                  />
                </div>
              )}

              {ocrText && (
                <div className="space-y-3">
                  <Label>识别结果（可编辑）</Label>
                  <Textarea
                    value={ocrText}
                    onChange={(e) => setOcrText(e.target.value)}
                    className="min-h-[200px] font-mono text-sm"
                  />
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        setOcrText("")
                        if (fileRef.current) fileRef.current.value = ""
                      }}
                    >
                      重新上传
                    </Button>
                    <Button className="flex-1" onClick={handleOCRSubmit} disabled={loading}>
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          解析中...
                        </>
                      ) : (
                        "确认并解析"
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}