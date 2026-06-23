"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BookCandidate } from "@/types"
import { toast } from "sonner"
import { Search, BookOpen, ChevronLeft } from "lucide-react"
import Link from "next/link"

export default function NewBookPage() {
  const router = useRouter()
  const [searchType, setSearchType] = useState<"isbn" | "title">("title")
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<BookCandidate[]>([])
  const [searched, setSearched] = useState(false)

  async function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const q = form.get("query") as string
    const publisher = searchType === "title" ? (form.get("publisher") as string) : ""

    let query = q
    if (searchType === "title" && publisher) {
      query = `${q} ${publisher}`
    }

    const res = await fetch(`/api/books/search?q=${encodeURIComponent(query)}&type=${searchType}`)
    const data = await res.json()
    setResults(data)
    setSearched(true)
    setLoading(false)
  }

  async function handleSelect(book: BookCandidate) {
    const res = await fetch("/api/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(book),
    })
    if (res.ok) {
      const data = await res.json()
      toast.success("书籍添加成功")
      router.push(`/books/${data.id}/upload`)
    } else {
      const err = await res.json()
      toast.error(err.error || "添加失败")
    }
  }

  async function handleManualAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const book = {
      title: form.get("title") as string,
      author: form.get("author") as string,
      publisher: form.get("publisher") as string,
      isbn: form.get("isbn") as string,
    }
    if (!book.title) {
      toast.error("书名不能为空")
      return
    }
    await handleSelect(book)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link href="/books">
          <Button variant="ghost" size="icon">
            <ChevronLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="text-xl font-bold">添加书籍</h1>
      </div>

      <Tabs defaultValue="search" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="search">联网搜索</TabsTrigger>
          <TabsTrigger value="manual">手动录入</TabsTrigger>
        </TabsList>

        <TabsContent value="search" className="space-y-4">
          <div className="flex gap-2">
            <Button
              variant={searchType === "title" ? "default" : "outline"}
              size="sm"
              onClick={() => setSearchType("title")}
            >
              书名搜索
            </Button>
            <Button
              variant={searchType === "isbn" ? "default" : "outline"}
              size="sm"
              onClick={() => setSearchType("isbn")}
            >
              ISBN搜索
            </Button>
          </div>

          <form onSubmit={handleSearch} className="space-y-3">
            <div className="space-y-2">
              <Label>{searchType === "isbn" ? "ISBN" : "书名"}</Label>
              <Input
                name="query"
                placeholder={searchType === "isbn" ? "输入10位或13位ISBN" : "输入书名"}
                required
              />
            </div>
            {searchType === "title" && (
              <div className="space-y-2">
                <Label>出版社 / 主编（可选）</Label>
                <Input name="publisher" placeholder="如：高等教育出版社" />
              </div>
            )}
            <Button type="submit" className="w-full gap-2" disabled={loading}>
              <Search className="h-4 w-4" />
              {loading ? "搜索中..." : "搜索"}
            </Button>
          </form>

          {searched && results.length === 0 && (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                未找到匹配书籍，请尝试其他关键词或手动录入
              </CardContent>
            </Card>
          )}

          <div className="space-y-2">
            {results.map((book, i) => (
              <Card
                key={i}
                className="hover:border-emerald-200 cursor-pointer transition-colors"
                onClick={() => handleSelect(book)}
              >
                <CardContent className="flex items-center gap-3 p-3">
                  {book.coverUrl ? (
                    <img src={book.coverUrl} alt={book.title} className="h-14 w-10 object-cover rounded" />
                  ) : (
                    <div className="h-14 w-10 bg-stone-200 rounded flex items-center justify-center">
                      <BookOpen className="h-4 w-4 text-stone-400" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm truncate">{book.title}</h4>
                    <p className="text-xs text-muted-foreground truncate">
                      {book.author || "未知作者"} · {book.publisher || ""}
                    </p>
                    {book.isbn && <p className="text-xs text-stone-400">ISBN: {book.isbn}</p>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="manual">
          <form onSubmit={handleManualAdd} className="space-y-3">
            <div className="space-y-2">
              <Label>书名 *</Label>
              <Input name="title" placeholder="如：高等数学（第七版）" required />
            </div>
            <div className="space-y-2">
              <Label>作者</Label>
              <Input name="author" placeholder="如：同济大学数学系" />
            </div>
            <div className="space-y-2">
              <Label>出版社</Label>
              <Input name="publisher" placeholder="如：高等教育出版社" />
            </div>
            <div className="space-y-2">
              <Label>ISBN</Label>
              <Input name="isbn" placeholder="如：9787040396638" />
            </div>
            <Button type="submit" className="w-full">确认添加</Button>
          </form>
        </TabsContent>
      </Tabs>
    </div>
  )
}