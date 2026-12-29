export type Question = { prompt: string; options: string[]; audio?: string[] }
export type Section = { heading: string; body: string; code?: string }
export type Line = { speaker: string; you: boolean; text: string; translation: string }
export type Lesson = {
  id: string
  title: string
  summary: string
  minutes: number
  sections: Section[]
  dialog?: Line[]
  quiz: Question[]
}
export type Course = { id: string; title: string; tagline: string; lessons: Lesson[] }
export type TestSection = { title: string; instruction: string; passage?: string; questions: Question[] }
export type Simulation = { minutes: number; sections: TestSection[] }
export type Answers = (number | null)[]
export type Result = { correct: boolean; answer: number; explanation: string }
export type Grade = { correct: number; total: number; results: Result[] }

async function request<T>(path: string, answers?: Answers): Promise<T> {
  const res = await fetch(
    `/api${path}`,
    answers && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers }),
    },
  )
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export const getCourses = () => request<Course[]>('/courses')
export const getSimulation = () => request<Simulation>('/toefl/simulation')
export const gradeSimulation = (answers: Answers) => request<Grade>('/toefl/simulation/grade', answers)
export const gradeLesson = (course: string, lesson: string, answers: Answers) =>
  request<Grade>(`/courses/${course}/lessons/${lesson}/grade`, answers)
