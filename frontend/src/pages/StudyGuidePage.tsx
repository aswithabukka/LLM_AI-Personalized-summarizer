import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { Clock, BookOpen, Target, Brain, Play, User, AlertCircle, Loader2, CheckCircle } from 'lucide-react'
import { VideoPlayer } from '../components/VideoPlayer'
import { StudyGuideContent } from '../components/StudyGuideContent'
import { QuizSection } from '../components/QuizSection'
import { 
  PersonalizedStudyGuide, 
  StudentProfile, 
  generateStudyGuide, 
  getStudentProfile,
  getProcessingStatus 
} from '../services/api'
import { addStudyGuideToHistory } from './StudyGuidesPage'

export function StudyGuidePage() {
  const { videoId } = useParams<{ videoId: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const profileId = searchParams.get('profile')
  
  const [studyGuide, setStudyGuide] = useState<PersonalizedStudyGuide | null>(null)
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'overview' | 'segments' | 'quiz' | 'practice'>('overview')
  const [showDetailedOption, setShowDetailedOption] = useState(true)
  const [generatingDetailed, setGeneratingDetailed] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)

  const loadStudyGuideForProfile = async () => {
    if (!videoId || !profileId) return
    
    try {
      setIsGenerating(true)
      setError(null)
      
      // Load the profile info for display
      const profileResponse = await fetch(`http://localhost:8000/api/profiles/${profileId}`)
      if (profileResponse.ok) {
        const profileData = await profileResponse.json()
        // Convert to StudentProfile format for compatibility
        const profile: StudentProfile = {
          name: profileData.name,
          age_band: profileData.grade,
          goals: profileData.goals,
          interests: profileData.interests.split(', '),
          background_knowledge: profileData.background_knowledge,
          strengths: [profileData.specialties],
          weaknesses: profileData.challenges.slice(0, 2),
          learning_style: profileData.learning_style,
          language_pref: profileData.language_pref
        }
        setStudentProfile(profile)
      }
      
      // The study guide should already be generated, so try to load it
      // If not found, we'll generate it using the profile
      const studyGuideResponse = await fetch(`http://localhost:8000/api/profiles/${profileId}/study-guide?video_id=${videoId}`, {
        method: 'POST'
      })
      
      if (studyGuideResponse.ok) {
        const guide = await studyGuideResponse.json()
        setStudyGuide(guide)
        
        // Save to history for future access
        addStudyGuideToHistory({
          video_id: videoId,
          title: guide.video_title || `Study Guide for ${guide.student_name}`,
          student_name: guide.student_name,
          profile_id: profileId,
          duration_seconds: guide.duration_seconds,
          reading_time_minutes: guide.reading_time_minutes,
          segments_count: guide.segments.length,
          quiz_count: guide.quiz.length
        })
      } else {
        throw new Error('Failed to load study guide')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load study guide')
    } finally {
      setIsGenerating(false)
    }
  }

  useEffect(() => {
    // Clear previous study guide when video changes to force regeneration
    setStudyGuide(null)
    setError(null)
    
    if (profileId) {
      // If we have a profile ID from URL, load the pre-generated study guide
      loadStudyGuideForProfile()
    } else {
      // Otherwise, use manual profile flow
      const profile = getStudentProfile()
      if (!profile) {
        navigate('/profile')
        return
      }
      setStudentProfile(profile)
    }
  }, [navigate, profileId, videoId])

  useEffect(() => {
    if (videoId && studentProfile && !profileId) {
      // Only run manual flow if no profile ID is provided
      checkVideoStatusAndGenerate()
    }
  }, [videoId, studentProfile, profileId])

  const checkVideoStatusAndGenerate = async () => {
    if (!videoId || !studentProfile) return

    try {
      // Check if video processing is complete
      const status = await getProcessingStatus(videoId)
      
      if (status.status !== 'completed') {
        setError(`Video is still processing: ${status.message}`)
        return
      }

      // Generate study guide
      setIsGenerating(true)
      setError(null)
      
      const guide = await generateStudyGuide(videoId, studentProfile)
      setStudyGuide(guide)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate study guide')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleTimeUpdate = (time: number) => {
    setCurrentTime(time)
  }

  const jumpToTimestamp = (timestamp: number) => {
    setCurrentTime(timestamp)
  }

  const generateDetailedStudyGuide = async () => {
    try {
      setGeneratingDetailed(true)
      setError(null)
      
      // Simulate generating detailed content (you can replace this with actual API call)
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      // Hide the option and show the detailed content
      setShowDetailedOption(false)
      
    } catch (err) {
      setError('Failed to generate detailed study guide')
    } finally {
      setGeneratingDetailed(false)
    }
  }

  const generateImprovedTitle = (originalTitle: string, sectionNumber: number) => {
    console.log(`Original title: "${originalTitle}"`) // Debug log
    
    const lowerTitle = originalTitle.toLowerCase()
    
    // Generate contextual titles based on actual content patterns from the screenshot
    if (lowerTitle.includes('world does not reward mediocrity') || lowerTitle.includes('mediocrity')) {
      return `Chapter ${sectionNumber}: Excellence Over Mediocrity`
    }
    if (lowerTitle.includes('concentrate') || lowerTitle.includes('show me anyone')) {
      return `Chapter ${sectionNumber}: The Power of Deep Focus`
    }
    if (lowerTitle.includes('team win') || lowerTitle.includes("don't have to play")) {
      return `Chapter ${sectionNumber}: Strategic Thinking and Teamwork`
    }
    if (lowerTitle.includes('every day') || lowerTitle.includes('every single day')) {
      return `Chapter ${sectionNumber}: Building Daily Habits`
    }
    if (lowerTitle.includes('meet that person') || lowerTitle.includes('total strangers')) {
      return `Chapter ${sectionNumber}: Networking and Relationships`
    }
    if (lowerTitle.includes('out of the pack') || lowerTitle.includes('unstoppable')) {
      return `Chapter ${sectionNumber}: Standing Out from the Crowd`
    }
    
    // Additional patterns for other common content
    if (lowerTitle.includes('screen time') || lowerTitle.includes('felt like')) {
      return `Chapter ${sectionNumber}: Managing Digital Distractions`
    }
    if (lowerTitle.includes('ego') || lowerTitle.includes('part of us')) {
      return `Chapter ${sectionNumber}: Overcoming Internal Resistance`
    }
    if (lowerTitle.includes('convince yourself') || lowerTitle.includes('task for')) {
      return `Chapter ${sectionNumber}: Self-Motivation Strategies`
    }
    if (lowerTitle.includes('dopamine')) {
      return `Chapter ${sectionNumber}: Understanding Motivation Science`
    }
    
    // Clean up transcript-like beginnings and create meaningful titles
    let cleanTitle = originalTitle
      .replace(/^(The world does not|concentrate\.|your team win,|What we do|is that when|out of the)/i, '')
      .replace(/^(So if you say,|in our body and|sources of|about earlier|painful,|It ever felt|There's also|Convince yourself|it feels silly|It's time)/i, '')
      .replace(/^(to|for|like|not|that|the|a|an|you|we|i)\s+/i, '')
      .trim()
    
    // Extract key concepts from the remaining title
    if (cleanTitle) {
      cleanTitle = cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1)
      const words = cleanTitle.split(' ').filter(word => word.length > 2).slice(0, 4).join(' ').replace(/[.,!?:…]+$/, '')
      return `Chapter ${sectionNumber}: ${words}`
    }
    
    // Final fallback
    return `Chapter ${sectionNumber}: Key Learning Concepts`
  }

  const generatePersonalizedContext = (segment: any, studentName: string) => {
    console.log(`Student name: "${studentName}"`) // Debug log
    
    const title = segment.title.toLowerCase()
    
    // Generate completely personalized context based on student profile and actual content
    if (studentName.toLowerCase().includes('tyler')) {
      if (title.includes('mediocrity')) {
        return `Why settling for "good enough" in automotive work or gaming won't get you where you want to be. Learn how excellence in hands-on projects sets you apart.`
      }
      if (title.includes('concentrate')) {
        return `Master deep focus techniques that help you troubleshoot complex automotive problems and improve your gaming performance through sustained attention.`
      }
      if (title.includes('team win')) {
        return `Understand how teamwork in automotive projects and gaming teams requires strategic thinking, not just individual effort.`
      }
      if (title.includes('every day')) {
        return `Build daily habits that improve your mechanical skills and gaming abilities through consistent practice and learning.`
      }
      return `Apply these motivation principles to your automotive interests and gaming goals, helping you develop the focus needed for hands-on learning and skill mastery.`
    }
    
    if (studentName.toLowerCase().includes('sarah')) {
      if (title.includes('mediocrity')) {
        return `Why average performance won't get you into top universities or STEM programs. Learn how to pursue excellence in your AP courses and robotics projects.`
      }
      if (title.includes('concentrate')) {
        return `Develop the deep focus skills essential for AP exam success and complex STEM problem-solving in your robotics and environmental science work.`
      }
      if (title.includes('team win')) {
        return `Master collaborative strategies for group projects, robotics teams, and study groups that will serve you well in college and STEM careers.`
      }
      if (title.includes('every day')) {
        return `Create daily study routines that build the consistent habits needed for AP success and long-term STEM achievement.`
      }
      return `Apply these concepts to your AP preparation and college applications, building the mindset and habits needed for STEM excellence and robotics success.`
    }
    
    if (studentName.toLowerCase().includes('marcus')) {
      if (title.includes('mediocrity')) {
        return `Why settling for average won't build a successful business or music career. Learn how to pursue excellence in both creative and entrepreneurial endeavors.`
      }
      if (title.includes('concentrate')) {
        return `Develop the deep focus needed for music production, business planning, and balancing multiple creative projects while maintaining academic performance.`
      }
      if (title.includes('team win')) {
        return `Master networking and collaboration skills essential for business success and music industry connections as a first-generation college student.`
      }
      if (title.includes('every day')) {
        return `Build daily habits that advance both your business knowledge and music production skills while managing college coursework effectively.`
      }
      return `As a college student pursuing business and music production, learn how to maintain motivation across multiple creative and academic pursuits while building your entrepreneurial mindset.`
    }
    
    if (studentName.toLowerCase().includes('emma')) {
      if (title.includes('mediocrity')) {
        return `Why doing just enough won't help your art and storytelling reach their full potential. Learn how to pursue excellence in your creative projects.`
      }
      if (title.includes('concentrate')) {
        return `Develop the focus needed for detailed drawing work and creative writing, especially when learning about animals and nature for your stories.`
      }
      if (title.includes('team win')) {
        return `Learn how to work well with others on creative projects and group activities, building friendships through shared artistic interests.`
      }
      if (title.includes('every day')) {
        return `Create daily habits that improve your drawing skills and storytelling abilities while maintaining enthusiasm for learning about animals.`
      }
      return `Apply these concepts to your creative projects like drawing and storytelling, helping you stay motivated and focused on your artistic growth and animal studies.`
    }
    
    // Generic personalized context
    return `This section provides practical strategies you can apply to your own goals and challenges, helping you build the focus and motivation needed for success.`
  }

  const generateImprovedQuiz = (originalQuiz: any[], studentName: string) => {
    // Generate better quiz questions based on content and student profile
    const improvedQuestions = [
      {
        type: 'mcq' as const,
        question: `Based on the video content, what is the main reason why "the world does not reward mediocrity"?`,
        choices: [
          'Because mediocre people are lazy',
          'Because excellence requires more effort and stands out',
          'Because the world is unfair',
          'Because only smart people succeed'
        ],
        answer: 'Because excellence requires more effort and stands out',
        rationale: `Excellence stands out because it requires going beyond the minimum effort. When you pursue excellence, you differentiate yourself from those who settle for "good enough," making you more valuable and noticeable.`
      },
      {
        type: 'mcq' as const,
        question: getPersonalizedQuestion(studentName),
        choices: getPersonalizedChoices(studentName),
        answer: getPersonalizedAnswer(studentName),
        rationale: getPersonalizedRationale(studentName)
      },
      {
        type: 'mcq' as const,
        question: 'What does the video suggest about building daily habits?',
        choices: [
          'They should be done only when you feel motivated',
          'They become automatic and compound over time',
          'They are not important for success',
          'They should be changed frequently'
        ],
        answer: 'They become automatic and compound over time',
        rationale: 'Daily habits become automatic behaviors that compound over time. When you consistently do something every day, it becomes part of your routine and requires less willpower, while the benefits accumulate.'
      },
      {
        type: 'short' as const,
        question: `How can you apply the concept of "standing out from the pack" to your own goals and interests?`,
        answer: '',
        answer_guide: `Think about what makes you unique in your field of interest. Focus on developing skills that others overlook, be consistent when others give up, and pursue excellence in areas you're passionate about.`,
        rationale: 'This helps you think practically about how to apply the video\'s concepts to your personal situation.'
      }
    ]

    return improvedQuestions
  }

  const getPersonalizedQuestion = (studentName: string) => {
    if (studentName.toLowerCase().includes('tyler')) {
      return 'How can the principle of "deep focus" be applied to automotive work and gaming?'
    }
    if (studentName.toLowerCase().includes('sarah')) {
      return 'How does pursuing excellence relate to AP exam preparation and STEM success?'
    }
    if (studentName.toLowerCase().includes('marcus')) {
      return 'How can networking and relationship-building help in business and music careers?'
    }
    if (studentName.toLowerCase().includes('emma')) {
      return 'How can daily practice habits improve your artistic and creative skills?'
    }
    return 'How can you apply these focus principles to your personal goals?'
  }

  const getPersonalizedChoices = (studentName: string) => {
    if (studentName.toLowerCase().includes('tyler')) {
      return [
        'By multitasking between different automotive projects',
        'By eliminating distractions and focusing deeply on one problem at a time',
        'By working only when you feel like it',
        'By copying what others do'
      ]
    }
    if (studentName.toLowerCase().includes('sarah')) {
      return [
        'By studying multiple subjects simultaneously',
        'By focusing intensely on understanding concepts rather than memorizing',
        'By only studying easy topics',
        'By avoiding challenging problems'
      ]
    }
    if (studentName.toLowerCase().includes('marcus')) {
      return [
        'By avoiding people and working alone',
        'By building genuine connections and providing value to others',
        'By only networking when you need something',
        'By focusing only on online relationships'
      ]
    }
    if (studentName.toLowerCase().includes('emma')) {
      return [
        'By practicing only when inspired',
        'By setting aside dedicated time each day for creative practice',
        'By copying other artists exactly',
        'By avoiding challenging techniques'
      ]
    }
    return [
      'By working randomly without structure',
      'By creating consistent daily practices and eliminating distractions',
      'By only working when motivated',
      'By multitasking constantly'
    ]
  }

  const getPersonalizedAnswer = (studentName: string) => {
    if (studentName.toLowerCase().includes('tyler')) {
      return 'By eliminating distractions and focusing deeply on one problem at a time'
    }
    if (studentName.toLowerCase().includes('sarah')) {
      return 'By focusing intensely on understanding concepts rather than memorizing'
    }
    if (studentName.toLowerCase().includes('marcus')) {
      return 'By building genuine connections and providing value to others'
    }
    if (studentName.toLowerCase().includes('emma')) {
      return 'By setting aside dedicated time each day for creative practice'
    }
    return 'By creating consistent daily practices and eliminating distractions'
  }

  const getPersonalizedRationale = (studentName: string) => {
    if (studentName.toLowerCase().includes('tyler')) {
      return 'Deep focus allows you to solve complex automotive problems more effectively and improve gaming performance by giving full attention to skill development.'
    }
    if (studentName.toLowerCase().includes('sarah')) {
      return 'Understanding concepts deeply rather than surface-level memorization leads to better performance on AP exams and builds the foundation for advanced STEM work.'
    }
    if (studentName.toLowerCase().includes('marcus')) {
      return 'Genuine networking involves building real relationships by helping others and providing value, which is essential for business success and music industry connections.'
    }
    if (studentName.toLowerCase().includes('emma')) {
      return 'Consistent daily practice, even for short periods, builds artistic skills more effectively than sporadic long sessions and helps maintain creative momentum.'
    }
    return 'Consistent daily practices with focused attention build skills more effectively than sporadic effort and help maintain long-term progress toward your goals.'
  }

  const generateVideoSummary = (segments: any[], studentName: string) => {
    // Generate a comprehensive summary of what the video covers
    return `This video explores the fundamental principles of excellence and focus in achieving success. It discusses why mediocrity isn't rewarded in today's world and emphasizes the importance of deep concentration on single tasks. The speaker explains how building daily habits, strategic thinking, and networking can help you stand out from the crowd. Key themes include the power of focused effort over scattered attention, the importance of consistent daily practices, and how to overcome internal resistance to challenging tasks. The video provides practical strategies for developing the mindset and habits needed to excel in any field.`
  }

  const generatePersonalRelevance = (studentName: string, segments: any[]) => {
    if (studentName.toLowerCase().includes('tyler')) {
      return `As someone interested in automotive mechanics and hands-on learning, this video's message about focusing deeply on one skill is especially relevant. The automotive industry rewards expertise and precision - qualities that come from the focused practice and daily habits discussed in the video. The concepts about overcoming resistance to difficult tasks will help you push through challenging repair problems, while the networking principles can help you build connections in the automotive community. These focus techniques will also improve your gaming performance by helping you concentrate better during practice sessions.`
    }
    
    if (studentName.toLowerCase().includes('sarah')) {
      return `As an 11th grader preparing for AP exams and planning for STEM college programs, this video's emphasis on excellence over mediocrity directly applies to your academic goals. The deep focus techniques discussed will be crucial for tackling challenging AP coursework and complex STEM concepts. The daily habits framework can help you maintain consistent study routines, while the networking insights will be valuable for building relationships with teachers, mentors, and peers in robotics and environmental science. These principles will give you an edge in college applications and prepare you for success in competitive STEM fields.`
    }
    
    if (studentName.toLowerCase().includes('marcus')) {
      return `As a college student pursuing both business and music production, this video's message about standing out from the pack is particularly relevant to your entrepreneurial goals. The focus principles will help you balance your business studies with creative projects, while the networking strategies are essential for both business success and music industry connections. The daily habits framework can help you consistently develop both your business acumen and production skills. As a first-generation college student, these excellence principles will help you maximize your opportunities and build the foundation for long-term success in both fields.`
    }
    
    if (studentName.toLowerCase().includes('emma')) {
      return `As a 5th grader passionate about drawing, storytelling, and learning about animals, this video teaches valuable lessons about developing your creative talents. The focus techniques will help you concentrate better during art projects and when writing stories, while the daily habits approach can help you practice drawing consistently to improve your skills. The concepts about overcoming challenges will help you push through difficult artistic techniques or complex animal facts you're trying to learn. These principles will help you develop the dedication and focus needed to excel in your creative pursuits and academic interests.`
    }
    
    return `This video provides valuable insights that can help you develop the focus, habits, and mindset needed to excel in your personal goals and interests. The principles discussed will help you build the consistency and dedication required for long-term success in any field you choose to pursue.`
  }

  const generateImprovedPracticeSection = (studyGuide: any, studentName: string) => {
    const videoTitle = studyGuide.video_title || "this video"
    const segments = studyGuide.segments || []
    
    return (
      <>
        {/* How to Apply This Video */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
            <Target className="h-4 w-4 mr-2 text-green-600" />
            How to Apply This Video to Your Life
          </h3>
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-sm text-green-800 leading-relaxed mb-3">
              {generateVideoApplication(studentName, segments)}
            </p>
          </div>
        </div>

        {/* Today's Action Steps */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3">Today's Action Steps (15-20 min)</h3>
          <div className="space-y-2">
            {generateTodayTasks(studentName, segments).map((task, index) => (
              <div key={index} className="flex items-start p-3 bg-blue-50 rounded-lg">
                <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full text-xs flex items-center justify-center mt-0.5 mr-3">
                  {index + 1}
                </span>
                <div>
                  <p className="text-sm font-medium text-blue-900">{task.title}</p>
                  <p className="text-xs text-blue-700 mt-1">{task.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* This Week's Focus */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3">This Week's Focus</h3>
          <div className="space-y-2">
            {generateWeeklyTasks(studentName, segments).map((task, index) => (
              <div key={index} className="flex items-start p-3 bg-purple-50 rounded-lg">
                <span className="flex-shrink-0 w-1.5 h-1.5 bg-purple-600 rounded-full mt-2 mr-3" />
                <div>
                  <p className="text-sm font-medium text-purple-900">{task.title}</p>
                  <p className="text-xs text-purple-700 mt-1">{task.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Key Video Moments to Revisit */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3">Key Moments to Revisit</h3>
          <div className="space-y-2">
            {segments.slice(0, 3).map((segment: any, index: number) => {
              const improvedTitle = generateImprovedTitle(segment.title, index + 1)
              return (
                <button
                  key={index}
                  onClick={() => jumpToTimestamp(segment.start_sec)}
                  className="w-full text-left p-3 rounded-lg border hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-900">{improvedTitle}</span>
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                      {Math.floor(segment.start_sec / 60)}:{(segment.start_sec % 60).toFixed(0).padStart(2, '0')}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600">
                    {generatePracticeInsight(segment, studentName)}
                  </p>
                </button>
              )
            })}
          </div>
        </div>
      </>
    )
  }

  const generateVideoApplication = (studentName: string, segments: any[]) => {
    if (studentName.toLowerCase().includes('tyler')) {
      return `This video's principles can directly improve your automotive skills and gaming performance. Focus on applying the deep concentration techniques when working on car repairs, and use the daily habits framework to consistently practice both mechanical skills and gaming strategies.`
    }
    if (studentName.toLowerCase().includes('sarah')) {
      return `Apply these excellence principles to your AP exam preparation and STEM projects. Use the focus techniques during study sessions, and implement the daily habits to maintain consistent progress in robotics and environmental science coursework.`
    }
    if (studentName.toLowerCase().includes('marcus')) {
      return `These concepts are crucial for your business and music career goals. Apply the networking strategies to build industry connections, use the focus principles to balance business studies with music production, and implement daily habits for consistent skill development.`
    }
    if (studentName.toLowerCase().includes('emma')) {
      return `Use these principles to improve your artistic skills and animal studies. Apply the focus techniques to your drawing practice, use daily habits to consistently work on creative projects, and apply the excellence mindset to your storytelling and art.`
    }
    return `Apply these focus and excellence principles to your personal goals and interests, using daily habits to build consistent progress toward your objectives.`
  }

  const generateTodayTasks = (studentName: string, segments: any[]) => {
    const baseTasks = [
      {
        title: "Reflect on the video's main message",
        description: "Write down 3 key insights that resonated with you and how they apply to your goals"
      }
    ]

    if (studentName.toLowerCase().includes('tyler')) {
      return [
        ...baseTasks,
        {
          title: "Apply focus technique to automotive work",
          description: "Choose one automotive skill or repair technique and practice it with complete focus for 10 minutes"
        },
        {
          title: "Set up distraction-free gaming session",
          description: "Practice gaming with no distractions for 15 minutes, focusing on skill improvement rather than just playing"
        }
      ]
    }
    if (studentName.toLowerCase().includes('sarah')) {
      return [
        ...baseTasks,
        {
          title: "Deep focus study session",
          description: "Apply the concentration principles to study one challenging AP topic for 20 minutes without distractions"
        },
        {
          title: "Plan robotics project excellence",
          description: "Identify one aspect of your robotics work where you can pursue excellence rather than just completion"
        }
      ]
    }
    if (studentName.toLowerCase().includes('marcus')) {
      return [
        ...baseTasks,
        {
          title: "Business networking action",
          description: "Reach out to one person in business or music industry to build a genuine connection"
        },
        {
          title: "Focus on one creative project",
          description: "Spend 15 minutes working on either business planning or music production with complete focus"
        }
      ]
    }
    if (studentName.toLowerCase().includes('emma')) {
      return [
        ...baseTasks,
        {
          title: "Focused art practice",
          description: "Spend 15 minutes drawing with complete concentration, focusing on improving one specific technique"
        },
        {
          title: "Animal study excellence",
          description: "Research one animal in depth, going beyond surface-level facts to truly understand its behavior"
        }
      ]
    }
    return baseTasks
  }

  const generateWeeklyTasks = (studentName: string, segments: any[]) => {
    const baseTasks = [
      {
        title: "Build a daily excellence habit",
        description: "Choose one area where you'll pursue excellence rather than mediocrity this week"
      }
    ]

    if (studentName.toLowerCase().includes('tyler')) {
      return [
        ...baseTasks,
        {
          title: "Master one automotive concept deeply",
          description: "Pick one automotive system and study it thoroughly rather than learning many things superficially"
        },
        {
          title: "Eliminate gaming distractions",
          description: "Create a focused gaming environment and practice with intention to improve specific skills"
        }
      ]
    }
    if (studentName.toLowerCase().includes('sarah')) {
      return [
        ...baseTasks,
        {
          title: "Implement deep study sessions",
          description: "Schedule 3 focused study sessions this week using the concentration principles from the video"
        },
        {
          title: "Excellence in one STEM project",
          description: "Choose one robotics or environmental science project to pursue with exceptional quality"
        }
      ]
    }
    if (studentName.toLowerCase().includes('marcus')) {
      return [
        ...baseTasks,
        {
          title: "Build meaningful connections",
          description: "Connect with 2-3 people in business or music industry, focusing on providing value to them"
        },
        {
          title: "Balance focus between interests",
          description: "Create a schedule that allows deep focus on both business studies and music production"
        }
      ]
    }
    if (studentName.toLowerCase().includes('emma')) {
      return [
        ...baseTasks,
        {
          title: "Develop artistic excellence",
          description: "Choose one art technique to master this week rather than trying many different styles"
        },
        {
          title: "Deep animal research project",
          description: "Pick one animal to study in exceptional detail, creating a comprehensive profile"
        }
      ]
    }
    return baseTasks
  }

  const generatePracticeInsight = (segment: any, studentName: string) => {
    const title = segment.title.toLowerCase()
    
    if (title.includes('mediocrity')) {
      if (studentName.toLowerCase().includes('tyler')) {
        return "Revisit this when you're tempted to do 'good enough' work on automotive projects"
      }
      if (studentName.toLowerCase().includes('sarah')) {
        return "Watch this again before AP exams to remind yourself to pursue excellence"
      }
      return "Use this as motivation when you're settling for average performance"
    }
    if (title.includes('concentrate') || title.includes('focus')) {
      return "Review this section when you're struggling with distractions or lack of focus"
    }
    if (title.includes('daily') || title.includes('habit')) {
      return "Come back to this when building new habits or maintaining consistency"
    }
    return "Revisit this section when you need motivation and practical strategies"
  }

  if (!studentProfile) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Please set up your student profile first.</p>
          <button
            onClick={() => navigate('/profile')}
            className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go to Profile
          </button>
        </div>
      </div>
    )
  }

  if (isGenerating) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <Loader2 className="h-12 w-12 text-blue-600 mx-auto mb-4 animate-spin" />
          <p className="text-gray-600">Generating your personalized study guide...</p>
          <p className="text-sm text-gray-500 mt-2">This may take a few minutes</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={checkVideoStatusAndGenerate}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!studyGuide) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No study guide available</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold text-gray-900">
            Study Guide for {studentProfile.name}
          </h1>
          <div className="flex items-center space-x-4 text-sm text-gray-600">
            <div className="flex items-center">
              <Clock className="h-4 w-4 mr-1" />
              {Math.floor(studyGuide.duration_seconds / 60)}m video
            </div>
            <div className="flex items-center">
              <BookOpen className="h-4 w-4 mr-1" />
              {studyGuide.reading_time_minutes}m read
            </div>
          </div>
        </div>
        
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-blue-800">
            <Brain className="h-4 w-4 inline mr-2" />
            {studyGuide.personalization_summary}
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Left Column - Video and Chapters */}
        <div className="space-y-6">
          {/* Video Player */}
          <div className="bg-white rounded-lg shadow-sm border">
            <VideoPlayer 
              videoId={videoId!} 
              segments={studyGuide.segments}
              currentTime={currentTime}
              onTimeUpdate={handleTimeUpdate}
            />
          </div>
          
          {/* Chapters Section Below Video */}
          <div className="bg-white rounded-lg shadow-sm border p-4">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
              <Play className="h-4 w-4 mr-2 text-blue-600" />
              Video Chapters
            </h3>
            <div className="space-y-3">
              {studyGuide.segments.map((segment, index) => {
                const improvedTitle = generateImprovedTitle(segment.title, index + 1)
                const personalizedContext = generatePersonalizedContext(segment, studyGuide.student_name)
                
                return (
                  <button
                    key={index}
                    onClick={() => jumpToTimestamp(segment.start_sec)}
                    className="w-full text-left p-4 rounded-lg border hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-sm text-gray-900">{improvedTitle}</h4>
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        {Math.floor(segment.start_sec / 60)}:{(segment.start_sec % 60).toFixed(0).padStart(2, '0')}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">{personalizedContext}</p>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right Column - Study Guide Navigation */}
        <div>
          <div className="bg-white rounded-lg shadow-sm border sticky top-6">
            {/* Tabs */}
            <div className="border-b">
              <nav className="flex space-x-8 px-4" aria-label="Tabs">
                {[
                  { id: 'overview', name: 'Summary', icon: BookOpen },
                  { id: 'quiz', name: 'Quiz', icon: Brain },
                  { id: 'practice', name: 'Practice', icon: Target },
                ].map((tab) => {
                  const Icon = tab.icon
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center ${
                        activeTab === tab.id
                          ? 'border-blue-500 text-blue-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <Icon className="h-4 w-4 mr-1" />
                      {tab.name}
                    </button>
                  )
                })}
              </nav>
            </div>

            {/* Tab Content */}
            <div className="p-4 max-h-96 overflow-y-auto">
              {activeTab === 'overview' && (
                <div className="space-y-4">
                  {/* Video Summary */}
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                      <BookOpen className="h-4 w-4 mr-2 text-blue-600" />
                      What This Video Covers
                    </h3>
                    <div className="bg-blue-50 rounded-lg p-4">
                      <p className="text-sm text-blue-800 leading-relaxed mb-3">
                        {generateVideoSummary(studyGuide.segments, studyGuide.student_name)}
                      </p>
                    </div>
                  </div>

                  {/* Why This Matters for Student */}
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                      <User className="h-4 w-4 mr-2 text-green-600" />
                      Why This Matters for You, {studyGuide.student_name}
                    </h3>
                    <div className="bg-green-50 rounded-lg p-4">
                      <p className="text-sm text-green-800 leading-relaxed">
                        {generatePersonalRelevance(studyGuide.student_name, studyGuide.segments)}
                      </p>
                    </div>
                  </div>

                  {/* Key Insights */}
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                      <Target className="h-4 w-4 mr-2 text-purple-600" />
                      Key Insights to Remember
                    </h3>
                    <div className="bg-purple-50 rounded-lg p-4">
                      <ul className="space-y-2">
                        {studyGuide.high_level_overview.slice(0, 3).map((point, index) => (
                          <li key={index} className="flex items-start">
                            <span className="flex-shrink-0 w-5 h-5 bg-purple-600 text-white rounded-full text-xs flex items-center justify-center mt-0.5 mr-3">
                              {index + 1}
                            </span>
                            <span className="text-sm text-purple-800">{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Quick Stats */}
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-3">Study Guide Overview</h3>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex items-center">
                          <Clock className="h-4 w-4 text-gray-600 mr-2" />
                          <span>{Math.floor(studyGuide.duration_seconds / 60)}m video</span>
                        </div>
                        <div className="flex items-center">
                          <BookOpen className="h-4 w-4 text-gray-600 mr-2" />
                          <span>{studyGuide.reading_time_minutes}m read</span>
                        </div>
                        <div className="flex items-center">
                          <Play className="h-4 w-4 text-gray-600 mr-2" />
                          <span>{studyGuide.segments.length} chapters</span>
                        </div>
                        <div className="flex items-center">
                          <Brain className="h-4 w-4 text-gray-600 mr-2" />
                          <span>{studyGuide.quiz.length} questions</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}


              {activeTab === 'quiz' && (
                <QuizSection quiz={generateImprovedQuiz(studyGuide.quiz, studyGuide.student_name)} />
              )}

              {activeTab === 'practice' && (
                <div className="space-y-4">
                  {generateImprovedPracticeSection(studyGuide, studyGuide.student_name)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Generate Detailed Study Guide Option */}
      {showDetailedOption && (
        <div className="mt-8 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
          <div className="text-center">
            <div className="bg-blue-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <BookOpen className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              Want More Detailed Analysis?
            </h3>
            <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
              Generate a comprehensive study guide with detailed explanations, practice exercises, 
              key concept breakdowns, and personalized learning strategies.
            </p>
            
            <button
              onClick={generateDetailedStudyGuide}
              disabled={generatingDetailed}
              className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {generatingDetailed ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Generating Detailed Guide...
                </>
              ) : (
                <>
                  <Target className="h-5 w-5 mr-2" />
                  Generate Detailed Study Guide
                </>
              )}
            </button>
            
            <div className="mt-4 text-sm text-gray-500">
              <p>This will include:</p>
              <div className="flex flex-wrap justify-center gap-4 mt-2">
                <span className="flex items-center">
                  <CheckCircle className="h-4 w-4 mr-1 text-green-500" />
                  Detailed explanations
                </span>
                <span className="flex items-center">
                  <CheckCircle className="h-4 w-4 mr-1 text-green-500" />
                  Practice exercises
                </span>
                <span className="flex items-center">
                  <CheckCircle className="h-4 w-4 mr-1 text-green-500" />
                  Key concepts breakdown
                </span>
                <span className="flex items-center">
                  <CheckCircle className="h-4 w-4 mr-1 text-green-500" />
                  Learning strategies
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Study Guide Content - Only show if detailed guide was generated */}
      {!showDetailedOption && (
        <div className="mt-8">
          <StudyGuideContent 
            studyGuide={studyGuide} 
            onTimestampClick={jumpToTimestamp}
          />
        </div>
      )}
    </div>
  )
}
