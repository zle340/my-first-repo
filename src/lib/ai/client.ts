import { createOpenAI } from "@ai-sdk/openai"
import { generateObject, generateText } from "ai"
import { z } from "zod"
import { generateMockKnowledgePoints, generateMockExplanation, generateMockExtension } from "./mock"

const baseURL = process.env.DEEPSEEK_BASE_URL || "https://apihub.agnes-ai.com/v1"
const apiKey = process.env.DEEPSEEK_API_KEY
const MODEL_NAME = "agnes-2.0-flash"

const model = apiKey
  ? createOpenAI({ apiKey, baseURL,  })
  : null

export const KnowledgePointSchema = z.object({
  knowledgePoints: z.array(
    z.object({
      name: z.string().min(1, "名称不能为空"),
      importance: z.number().int().min(1).max(5),
      difficulty: z.enum(["easy", "medium", "hard"]),
      summary: z.string().min(1, "摘要不能为空"),
    })
  ),
})

export async function generateKnowledgePoints(
  bookTitle: string,
  chapterTitle: string,
  outline: string
): Promise<z.infer<typeof KnowledgePointSchema>> {
  const prompt = `书籍：《${bookTitle}》
章节：${chapterTitle}
大纲内容：
${outline}

请根据以上大纲，生成该章节的重要知识点和考点。`

  const system = `你是一位资深的教育专家和教材编写者。你的任务是根据提供的章节大纲，提取和生成该章节的重要知识点与考点。

要求：
1. 知识点数量根据章节内容量决定（5-20个）
2. 按重要程度排序（5星最重要，1星最次要），5星和4星各不超过30%
3. 难度标注：easy（基础概念）、medium（需要理解）、hard（难点或综合运用）
4. summary 字段用一句话概括该知识点
5. 必须返回严格JSON格式`

  if (!model) {
    return { knowledgePoints: generateMockKnowledgePoints(chapterTitle, outline) }
  }

  try {
    const result = await generateObject({
      model: model(MODEL_NAME),
      schema: KnowledgePointSchema,
      system,
      prompt,
      temperature: 0.3,
    })
    return result.object
  } catch (err) {
    console.error("AI generation failed:", err)
    return { knowledgePoints: generateMockKnowledgePoints(chapterTitle, outline) }
  }
}

export async function generateExplanation(
  bookTitle: string,
  chapterTitle: string,
  pointName: string,
  difficulty: string
): Promise<string> {
  const system = `你是一位耐心的老师，擅长用通俗易懂的语言解释复杂概念。
要求：
1. 用日常生活中常见的例子来帮助理解
2. 先一句话概述，再展开说明
3. 控制在200-400字
4. 不要使用过多公式，用语言描述为主
5. 直接返回说明文字，不要加标题或分点`

  const prompt = `书籍：《${bookTitle}》
章节：${chapterTitle}
知识点：${pointName}
难度：${difficulty}

请用通俗的语言解释这个知识点。`

  if (!model) {
    return generateMockExplanation(pointName)
  }

  try {
    const result = await generateText({
      model: model(MODEL_NAME),
      system,
      prompt,
      maxOutputTokens: 600,
    })
    return result.text
  } catch {
    return generateMockExplanation(pointName)
  }
}

export async function generateExtension(
  bookTitle: string,
  chapterTitle: string,
  pointName: string,
  difficulty: string
): Promise<{ question: string; answer: string }[]> {
  const system = `你是一位经验丰富的出题老师。请根据知识点生成1-2道典型例题。

要求：
1. 返回严格JSON格式：[{"question": "...", "answer": "..."}]
2. 题目难度与知识点难度匹配
3. 解析要详细，包含解题步骤
4. 尽量结合实际应用场景`

  const prompt = `书籍：《${bookTitle}》
章节：${chapterTitle}
知识点：${pointName}
难度：${difficulty}

请生成1-2道例题。`

  const ExtensionSchema = z.object({
    items: z.array(
      z.object({
        question: z.string(),
        answer: z.string(),
      })
    ),
  })

  if (!model) {
    return generateMockExtension(pointName, difficulty)
  }

  try {
    const result = await generateObject({
      model: model(MODEL_NAME),
      schema: ExtensionSchema,
      system,
      prompt,
      temperature: 0.5,
    })
    return result.object.items
  } catch {
    return generateMockExtension(pointName, difficulty)
  }
}