import React, { useState } from 'react'
import { CheckCircle, XCircle, RotateCcw, Brain } from 'lucide-react'

interface QuizQuestion {
  type: 'mcq' | 'short'
  question: string
  choices?: string[]
  answer: string | string[]
  answer_guide?: string
  rationale?: string
}

interface QuizSectionProps {
  quiz: QuizQuestion[]
}

export function QuizSection({ quiz }: QuizSectionProps) {
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [userAnswers, setUserAnswers] = useState<{ [key: number]: string }>({})
  const [showResults, setShowResults] = useState<{ [key: number]: boolean }>({})
  const [quizCompleted, setQuizCompleted] = useState(false)

  const handleAnswer = (questionIndex: number, answer: string) => {
    setUserAnswers({
      ...userAnswers,
      [questionIndex]: answer
    })
  }

  const checkAnswer = (questionIndex: number) => {
    setShowResults({
      ...showResults,
      [questionIndex]: true
    })
  }

  const isCorrect = (questionIndex: number) => {
    const question = quiz[questionIndex]
    const userAnswer = userAnswers[questionIndex]
    
    if (question.type === 'mcq') {
      return userAnswer === question.answer
    }
    
    // For short answers, we'll just show the guide
    return true
  }

  const resetQuiz = () => {
    setUserAnswers({})
    setShowResults({})
    setCurrentQuestion(0)
    setQuizCompleted(false)
  }

  const nextQuestion = () => {
    if (currentQuestion < quiz.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
    } else {
      setQuizCompleted(true)
    }
  }

  const getScore = () => {
    const mcqQuestions = quiz.filter(q => q.type === 'mcq')
    const correctAnswers = mcqQuestions.filter((_, index) => {
      const originalIndex = quiz.findIndex(q => q === mcqQuestions[index])
      return isCorrect(originalIndex)
    }).length
    
    return {
      correct: correctAnswers,
      total: mcqQuestions.length
    }
  }

  if (quiz.length === 0) {
    return (
      <div className="text-center py-8">
        <Brain className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-600">No quiz questions available</p>
      </div>
    )
  }

  if (quizCompleted) {
    const score = getScore()
    const percentage = score.total > 0 ? Math.round((score.correct / score.total) * 100) : 0
    
    return (
      <div className="text-center py-6">
        <div className="mb-6">
          <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${
            percentage >= 80 ? 'bg-green-100' : percentage >= 60 ? 'bg-yellow-100' : 'bg-red-100'
          }`}>
            <span className={`text-2xl font-bold ${
              percentage >= 80 ? 'text-green-600' : percentage >= 60 ? 'text-yellow-600' : 'text-red-600'
            }`}>
              {percentage}%
            </span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Quiz Complete!</h3>
          <p className="text-gray-600">
            You got {score.correct} out of {score.total} multiple choice questions correct
          </p>
        </div>
        
        <button
          onClick={resetQuiz}
          className="flex items-center mx-auto px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <RotateCcw className="h-4 w-4 mr-2" />
          Retake Quiz
        </button>
      </div>
    )
  }

  const question = quiz[currentQuestion]
  const hasAnswered = currentQuestion in userAnswers
  const showResult = showResults[currentQuestion]

  return (
    <div className="space-y-4">
      {/* Progress */}
      <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
        <span>Question {currentQuestion + 1} of {quiz.length}</span>
        <div className="w-24 bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${((currentQuestion + 1) / quiz.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Question */}
      <div className="bg-gray-50 rounded-lg p-4 mb-4">
        <h3 className="font-medium text-gray-900 mb-3">{question.question}</h3>

        {question.type === 'mcq' && question.choices ? (
          <div className="space-y-2">
            {question.choices.map((choice, index) => {
              const isSelected = userAnswers[currentQuestion] === choice
              const isCorrectChoice = choice === question.answer
              
              return (
                <button
                  key={index}
                  onClick={() => !showResult && handleAnswer(currentQuestion, choice)}
                  disabled={showResult}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    showResult
                      ? isCorrectChoice
                        ? 'bg-green-100 border-green-300 text-green-800'
                        : isSelected && !isCorrectChoice
                        ? 'bg-red-100 border-red-300 text-red-800'
                        : 'bg-gray-100 border-gray-300 text-gray-600'
                      : isSelected
                      ? 'bg-blue-100 border-blue-300 text-blue-800'
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full border-2 mr-3 flex items-center justify-center text-xs font-medium">
                      {String.fromCharCode(65 + index)}
                    </span>
                    {choice}
                    {showResult && isCorrectChoice && (
                      <CheckCircle className="h-4 w-4 ml-auto text-green-600" />
                    )}
                    {showResult && isSelected && !isCorrectChoice && (
                      <XCircle className="h-4 w-4 ml-auto text-red-600" />
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="space-y-3">
            <textarea
              value={userAnswers[currentQuestion] || ''}
              onChange={(e) => handleAnswer(currentQuestion, e.target.value)}
              placeholder="Type your answer here..."
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              disabled={showResult}
            />
            {showResult && question.answer_guide && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <h4 className="font-medium text-blue-800 mb-1">Sample Answer:</h4>
                <p className="text-blue-700 text-sm">{question.answer_guide}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Result and Rationale */}
      {showResult && (
        <div className={`rounded-lg p-4 ${
          question.type === 'mcq' 
            ? isCorrect(currentQuestion) 
              ? 'bg-green-50 border border-green-200' 
              : 'bg-red-50 border border-red-200'
            : 'bg-blue-50 border border-blue-200'
        }`}>
          {question.type === 'mcq' && (
            <div className="flex items-center mb-2">
              {isCorrect(currentQuestion) ? (
                <>
                  <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                  <span className="font-medium text-green-800">Correct!</span>
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-red-600 mr-2" />
                  <span className="font-medium text-red-800">Incorrect</span>
                </>
              )}
            </div>
          )}
          
          {question.rationale && (
            <p className={`text-sm ${
              question.type === 'mcq'
                ? isCorrect(currentQuestion) 
                  ? 'text-green-700' 
                  : 'text-red-700'
                : 'text-blue-700'
            }`}>
              {question.rationale}
            </p>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-between pt-4">
        <button
          onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
          disabled={currentQuestion === 0}
          className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Previous
        </button>
        
        <div className="space-x-2">
          {hasAnswered && !showResult && (
            <button
              onClick={() => checkAnswer(currentQuestion)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Check Answer
            </button>
          )}
          
          {showResult && (
            <button
              onClick={nextQuestion}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              {currentQuestion < quiz.length - 1 ? 'Next Question' : 'Finish Quiz'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
