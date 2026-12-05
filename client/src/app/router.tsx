import { lazy } from 'react'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/common/empty-state'
import { AppLayout } from './app-layout'

// Each page is its own chunk: the first load only downloads the page being opened.
const DashboardPage = lazy(() => import('@/features/dashboard/pages/dashboard-page'))
const UploadPage = lazy(() => import('@/features/upload/pages/upload-page'))
const DecksPage = lazy(() => import('@/features/decks/pages/decks-page'))
const StudyPage = lazy(() => import('@/features/flashcards/pages/study-page'))
const ExercisePage = lazy(() => import('@/features/exercises/pages/exercise-page'))
const QuizzesPage = lazy(() => import('@/features/quizzes/pages/quizzes-page'))
const QuizCreatePage = lazy(() => import('@/features/quizzes/pages/quiz-create-page'))
const QuizEditPage = lazy(() => import('@/features/quizzes/pages/quiz-edit-page'))
const QuizStudyPage = lazy(() => import('@/features/quizzes/pages/quiz-study-page'))

function NotFoundPage() {
  return (
    <EmptyState title="Không tìm thấy trang" description="Đường dẫn này không tồn tại.">
      <Button asChild>
        <Link to="/">Về trang chủ</Link>
      </Button>
    </EmptyState>
  )
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="upload" element={<UploadPage />} />
          <Route path="decks" element={<DecksPage />} />
          <Route path="study/:deckId" element={<StudyPage />} />
          <Route path="exercise/:deckId" element={<ExercisePage />} />
          <Route path="quizzes" element={<QuizzesPage />} />
          <Route path="quizzes/create" element={<QuizCreatePage />} />
          <Route path="quizzes/edit/:id" element={<QuizEditPage />} />
          <Route path="quizzes/study/:id" element={<QuizStudyPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
