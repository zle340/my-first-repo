const fs = require("fs");
const path = "D:\\¸´Ï°app¿ª·¢\\review-app-deliverables\\review-app\\src\\lib\\books\\search.ts";
let content = fs.readFileSync(path, "utf8");

// Replace the entire file content
content = content.replace(
  /import \{ BookCandidate \} from "@\/types"\n[\s\S]*export async function searchBook/,
  `import { BookCandidate } from "@/types"

const DOUBAN_SEARCH = "https://www.douban.com/search"

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"

function strExtract(text, start, end) {
  const si = text.indexOf(start)
  if (si === -1) return ""
  const from = si + start.length
  const ei = text.indexOf(end, from)
  if (ei === -1) return text.substring(from)
  return text.substring(from, ei)
}

function htmlDecode(text) {
  return text.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
}

async function searchDouban(query) {
  try {
    const url = DOUBAN_SEARCH + "?q=" + encodeURIComponent(query) + "&cat=1001"
    const res = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { "User-Agent": UA } })
    if (!res.ok) return []
    const html = await res.text()
    const results = []
    const parts = html.split('<div class="result">')
    for (let i = 1; i < parts.length; i++) {
      const block = parts[i]
      let closeCount = 0, closeIdx = -1
      for (let j = 0; j < block.length - 5; j++) {
        if (block.substring(j, j + 6) === "</div>") {
          closeCount++
          if (closeCount === 2) { closeIdx = j + 6; break }
        }
      }
      const rb = closeIdx > 0 ? block.substring(0, closeIdx) : block
      const titleMatch = rb.match(/title="([^"]+)"/)
      if (!titleMatch) continue
      const title = htmlDecode(titleMatch[1].trim())
      if (title.length < 2) continue
      const imgMatch = rb.match(/<img src="([^"]+)"/)
      const coverUrl = imgMatch ? imgMatch[1].replace(/^\/\//, "https://") : undefined
      const castPart = strExtract(rb, '<span class="subject-cast">', "</span>")
      let author, publisher
      if (castPart) {
        const parts2 = htmlDecode(castPart.trim()).split("/").map(s => s.trim())
        if (parts2.length >= 1) author = parts2[0]
        if (parts2.length >= 2) publisher = parts2[1]
      }
      const sidMatch = rb.match(/sid: (\\d+)/)
      results.push({ title, author, publisher, isbn: sidMatch ? sidMatch[1] : undefined, coverUrl })
    }
    return results.slice(0, 10).filter(r => r.title)
  } catch { return [] }
}

export async function searchBook`
);

// Replace the searchBook function body
content = content.replace(
  /\(query: string, type: "isbn" | "title"\)[\s\S]*\n\}/,
  `(query: string, type: "isbn" | "title"): Promise<BookCandidate[]> {
  let results = await searchDouban(query)
  if (results.length === 0 && type === "isbn") {
    results = await searchDouban("ISBN " + query)
  }
  const seen = new Set()
  return results.filter(r => {
    const key = r.title + "|" + (r.author || "") + "|" + (r.isbn || "")
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).slice(0, 10)
}`
);

fs.writeFileSync(path, content, "utf8");
console.log("Search.ts updated");
