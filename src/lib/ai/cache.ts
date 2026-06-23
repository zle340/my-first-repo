import { prisma } from "@/lib/prisma"

export async function getOrGenerateExplanation(knowledgePointId: string): Promise<string> {
  const cached = await prisma.knowledgePointCache.findUnique({
    where: { knowledgePointId },
  })
  if (cached?.explanation) return cached.explanation

  throw new Error("NOT_CACHED")
}

export async function getOrGenerateExtension(
  knowledgePointId: string
): Promise<{ question: string; answer: string }[]> {
  const cached = await prisma.knowledgePointCache.findUnique({
    where: { knowledgePointId },
  })
  if (cached?.extension) {
    try {
      return JSON.parse(cached.extension)
    } catch {
      // fallback
    }
  }
  throw new Error("NOT_CACHED")
}

export async function saveExplanation(knowledgePointId: string, text: string) {
  await prisma.knowledgePointCache.upsert({
    where: { knowledgePointId },
    create: { knowledgePointId, explanation: text, explanationAt: new Date() },
    update: { explanation: text, explanationAt: new Date() },
  })
}

export async function saveExtension(
  knowledgePointId: string,
  items: { question: string; answer: string }[]
) {
  await prisma.knowledgePointCache.upsert({
    where: { knowledgePointId },
    create: {
      knowledgePointId,
      extension: JSON.stringify(items),
      extensionAt: new Date(),
    },
    update: {
      extension: JSON.stringify(items),
      extensionAt: new Date(),
    },
  })
}