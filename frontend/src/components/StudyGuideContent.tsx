import React, { useState } from 'react'
import { ChevronDown, ChevronRight, Play, BookOpen, AlertTriangle, Lightbulb } from 'lucide-react'
import { PersonalizedStudyGuide } from '../services/api'

interface StudyGuideContentProps {
  studyGuide: PersonalizedStudyGuide
  onTimestampClick: (timestamp: number) => void
}

export function StudyGuideContent({ studyGuide, onTimestampClick }: StudyGuideContentProps) {
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set([0]))

  const toggleSection = (index: number) => {
    const newExpanded = new Set(expandedSections)
    if (newExpanded.has(index)) {
      newExpanded.delete(index)
    } else {
      newExpanded.add(index)
    }
    setExpandedSections(newExpanded)
  }

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${minutes}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      <div className="p-6 border-b">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Detailed Study Guide</h2>
        
        {/* High Level Overview */}
        <div className="bg-blue-50 rounded-lg p-4 mb-6">
          <h3 className="font-semibold text-blue-900 mb-3 flex items-center">
            <BookOpen className="h-5 w-5 mr-2" />
            Key Takeaways
          </h3>
          <ul className="space-y-2">
            {studyGuide.high_level_overview.map((point, index) => (
              <li key={index} className="flex items-start text-blue-800">
                <span className="flex-shrink-0 w-2 h-2 bg-blue-600 rounded-full mt-2 mr-3" />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Segments */}
      <div className="divide-y">
        {studyGuide.segments.map((segment, index) => (
          <div key={index} className="p-6">
            <button
              onClick={() => toggleSection(index)}
              className="w-full flex items-center justify-between text-left hover:bg-gray-50 p-2 rounded-lg transition-colors"
            >
              <div className="flex items-center">
                {expandedSections.has(index) ? (
                  <ChevronDown className="h-5 w-5 text-gray-500 mr-3" />
                ) : (
                  <ChevronRight className="h-5 w-5 text-gray-500 mr-3" />
                )}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{segment.title}</h3>
                  <div className="flex items-center mt-1 text-sm text-gray-600">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onTimestampClick(segment.start_sec)
                      }}
                      className="flex items-center hover:text-blue-600 transition-colors"
                    >
                      <Play className="h-3 w-3 mr-1" />
                      {formatTime(segment.start_sec)} - {formatTime(segment.end_sec)}
                    </button>
                  </div>
                </div>
              </div>
            </button>

            {expandedSections.has(index) && (
              <div className="mt-4 ml-8 space-y-6">
                {/* Why This Matters */}
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
                  <div className="flex items-center mb-2">
                    <Lightbulb className="h-4 w-4 text-yellow-600 mr-2" />
                    <h4 className="font-medium text-yellow-800">Why This Matters</h4>
                  </div>
                  <p className="text-yellow-700">{segment.why_this_matters}</p>
                </div>

                {/* Key Points */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Key Points</h4>
                  <ul className="space-y-2">
                    {segment.key_points.map((point, pointIndex) => (
                      <li key={pointIndex} className="flex items-start">
                        <span className="flex-shrink-0 w-2 h-2 bg-blue-600 rounded-full mt-2 mr-3" />
                        <span className="text-gray-700">{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Explanation */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Explanation</h4>
                  <p className="text-gray-700 leading-relaxed">{segment.explanation}</p>
                </div>

                {/* Analogy/Example */}
                {segment.analogy_or_example && (
                  <div className="bg-green-50 border-l-4 border-green-400 p-4">
                    <h4 className="font-medium text-green-800 mb-2">Example & Analogy</h4>
                    <p className="text-green-700">{segment.analogy_or_example}</p>
                  </div>
                )}

                {/* Glossary */}
                {segment.glossary.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3">Key Terms</h4>
                    <div className="grid gap-3">
                      {segment.glossary.map((term, termIndex) => (
                        <div key={termIndex} className="bg-gray-50 rounded-lg p-3">
                          <dt className="font-medium text-gray-900">{term.term}</dt>
                          <dd className="text-gray-700 mt-1">{term.definition}</dd>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Evidence Snippets */}
                {segment.evidence_snippets.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3">Supporting Evidence</h4>
                    <div className="space-y-3">
                      {segment.evidence_snippets.map((evidence, evidenceIndex) => (
                        <div key={evidenceIndex} className="border-l-4 border-gray-300 pl-4">
                          <button
                            onClick={() => onTimestampClick(evidence.ts_start)}
                            className="flex items-center text-sm text-gray-600 hover:text-blue-600 transition-colors mb-1"
                          >
                            <Play className="h-3 w-3 mr-1" />
                            {formatTime(evidence.ts_start)} - {formatTime(evidence.ts_end)}
                          </button>
                          <blockquote className="text-gray-700 italic">
                            "{evidence.quote}"
                          </blockquote>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Worked Examples */}
      {studyGuide.worked_examples.length > 0 && (
        <div className="p-6 border-t bg-purple-50">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <BookOpen className="h-5 w-5 mr-2 text-purple-600" />
            Worked Examples
          </h3>
          <div className="space-y-4">
            {studyGuide.worked_examples.map((example, index) => (
              <div key={index} className="bg-white rounded-lg p-4 border">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-gray-900">{example.title}</h4>
                  <button
                    onClick={() => onTimestampClick(example.start_sec)}
                    className="flex items-center text-sm text-purple-600 hover:text-purple-800 transition-colors"
                  >
                    <Play className="h-3 w-3 mr-1" />
                    {formatTime(example.start_sec)}
                  </button>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <h5 className="font-medium text-gray-800 mb-2">Steps:</h5>
                    <ol className="list-decimal list-inside space-y-1">
                      {example.steps.map((step: string, stepIndex: number) => (
                        <li key={stepIndex} className="text-gray-700">{step}</li>
                      ))}
                    </ol>
                  </div>
                  
                  {example.common_mistakes.length > 0 && (
                    <div>
                      <h5 className="font-medium text-red-800 mb-2 flex items-center">
                        <AlertTriangle className="h-4 w-4 mr-1" />
                        Common Mistakes:
                      </h5>
                      <ul className="space-y-1">
                        {example.common_mistakes.map((mistake: string, mistakeIndex: number) => (
                          <li key={mistakeIndex} className="text-red-700 flex items-start">
                            <span className="flex-shrink-0 w-2 h-2 bg-red-500 rounded-full mt-2 mr-2" />
                            {mistake}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Misconceptions and Fixes */}
      {studyGuide.misconceptions_and_fixes.length > 0 && (
        <div className="p-6 border-t bg-red-50">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <AlertTriangle className="h-5 w-5 mr-2 text-red-600" />
            Common Misconceptions
          </h3>
          <div className="space-y-4">
            {studyGuide.misconceptions_and_fixes.map((item, index) => (
              <div key={index} className="bg-white rounded-lg p-4 border border-red-200">
                <div className="mb-3">
                  <h4 className="font-medium text-red-800 mb-1">Misconception:</h4>
                  <p className="text-red-700">{item.misconception}</p>
                </div>
                <div>
                  <h4 className="font-medium text-green-800 mb-1">Correct Understanding:</h4>
                  <p className="text-green-700">{item.fix}</p>
                </div>
                {item.minute_hint > 0 && (
                  <button
                    onClick={() => onTimestampClick(item.minute_hint * 60)}
                    className="mt-2 flex items-center text-sm text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    <Play className="h-3 w-3 mr-1" />
                    See explanation at {Math.floor(item.minute_hint)}:{((item.minute_hint % 1) * 60).toFixed(0).padStart(2, '0')}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Safety Notes */}
      {studyGuide.safety_notes && (
        <div className="p-6 border-t bg-gray-50">
          <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
            <AlertTriangle className="h-5 w-5 mr-2 text-yellow-600" />
            Important Notes
          </h3>
          <p className="text-gray-700">{studyGuide.safety_notes}</p>
        </div>
      )}
    </div>
  )
}
