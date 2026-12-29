import type { Question } from './api.ts'

export type Group = { passage?: string; talk?: string[]; indexes: number[] }

export function groupQuestions(questions: Question[]): Group[] {
  const groups: Group[] = []
  questions.forEach(({ passage, talk }, i) => {
    if (!groups.length || passage || talk) groups.push({ passage, talk, indexes: [] })
    groups[groups.length - 1].indexes.push(i)
  })
  return groups
}
