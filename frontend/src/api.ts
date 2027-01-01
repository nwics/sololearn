/** passage dan talk ada di soal pertama dan berlaku untuk soal-soal sesudahnya. */
export type Question = { prompt: string; options: string[]; audio?: string[]; passage?: string; talk?: string[] }
export type ProjectFile = { path: string; content: string }
export type Section = {
  heading: string
  body: string
  files?: ProjectFile[]
  code?: string
  output?: string
  list?: string[]
}
export type Line = { speaker: string; you: boolean; text: string; translation: string }
export type Source = { name: string; topic: string; url: string }
export type Lesson = {
  id: string
  title: string
  module?: string
  summary: string
  minutes: number
  sections: Section[]
  dialog?: Line[]
  sources?: Source[]
  quiz: Question[]
}
export type Course = { id: string; title: string; tagline: string; lessons: Lesson[] }
export type TestSection = { title: string; instruction: string; questions: Question[] }
export type Simulation = { id: string; title: string; minutes: number; sections: TestSection[] }
export type Answers = (number | null)[]
export type Result = { correct: boolean; answer: number; explanation: string; notes?: (string | null)[] | null }
export type Grade = { correct: number; total: number; results: Result[] }

export type InterviewQuestion = { id: string; track: 'backend' | 'devops'; topic: string; level: number; prompt: string }
export type Turn = { asked: string; answer: string }
export type Review = { points: { label: string; covered: boolean }[]; answer: string }
export type Reply = { text: string; review?: Review }

async function request<T>(path: string, body?: object): Promise<T> {
  const res = await fetch(
    `/api${path}`,
    body && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export const getCourses = () => request<Course[]>('/courses')
export const getSimulations = (number: number) => request<Simulation[]>(`/toefl/simulations?number=${number}`)
export const gradeSimulation = (id: string, number: number, answers: Answers) =>
  request<Grade>(`/toefl/simulations/${id}/grade?number=${number}`, { answers })
export const gradeLesson = (course: string, lesson: string, answers: Answers) =>
  request<Grade>(`/courses/${course}/lessons/${lesson}/grade`, { answers })
export const getInterview = () => request<InterviewQuestion[]>('/interview')
export const answerInterview = (question: string, turns: Turn[]) =>
  request<Reply>('/interview/answer', { question, turns })
