import React, { useRef, useEffect } from 'react'
import videojs from 'video.js'
import 'video.js/dist/video-js.css'
import { StudyGuideSegment } from '../services/api'

interface VideoPlayerProps {
  videoId: string
  segments: StudyGuideSegment[]
  onTimeUpdate: (time: number) => void
  currentTime: number
}

export function VideoPlayer({ videoId, segments, onTimeUpdate, currentTime }: VideoPlayerProps) {
  const videoRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<any>(null)

  useEffect(() => {
    // Make sure Video.js player is only initialized once
    if (!playerRef.current) {
      const videoElement = document.createElement('video-js')
      videoElement.classList.add('vjs-default-skin')
      videoRef.current!.appendChild(videoElement)

      const player = playerRef.current = videojs(videoElement, {
        autoplay: false,
        controls: true,
        responsive: true,
        fluid: true,
        sources: [{
          src: `http://localhost:8000/api/videos/${videoId}/stream`,
          type: 'video/mp4'
        }]
      }, () => {
        console.log('Player is initialized')
      })

      // Add time update listener
      player.on('timeupdate', () => {
        onTimeUpdate(player.currentTime())
      })

      // Add chapter markers
      if (segments.length > 0) {
        const chapters = segments.map(segment => ({
          text: segment.title,
          cue: {
            startTime: segment.start_sec,
            endTime: segment.end_sec
          }
        }))

        // Add chapter menu button
        player.ready(() => {
          addChapterMenu(player, segments)
        })
      }
    }

    // Dispose the Video.js player when the functional component unmounts
    return () => {
      const player = playerRef.current
      if (player && !player.isDisposed()) {
        player.dispose()
        playerRef.current = null
      }
    }
  }, [videoId])

  // Handle external time changes
  useEffect(() => {
    const player = playerRef.current
    if (player && Math.abs(player.currentTime() - currentTime) > 1) {
      player.currentTime(currentTime)
    }
  }, [currentTime])

  const addChapterMenu = (player: any, segments: StudyGuideSegment[]) => {
    // Create chapter menu component
    const ChapterMenuButton = videojs.getComponent('MenuButton')
    const ChapterMenuItem = videojs.getComponent('MenuItem')

    class ChapterMenu extends ChapterMenuButton {
      constructor(player: any, options: any) {
        super(player, options)
        this.controlText('Chapters')
      }

      createItems() {
        const items: any[] = []
        
        segments.forEach((segment, index) => {
          items.push(new ChapterMenuItem(this.player(), {
            label: `${Math.floor(segment.start_sec / 60)}:${(segment.start_sec % 60).toFixed(0).padStart(2, '0')} - ${segment.title}`,
            clickHandler: () => {
              this.player().currentTime(segment.start_sec)
            }
          }))
        })

        return items
      }
    }

    videojs.registerComponent('ChapterMenu', ChapterMenu)
    player.getChild('controlBar').addChild('ChapterMenu', {}, 7)
  }

  return (
    <div className="bg-black rounded-lg overflow-hidden">
      <div data-vjs-player>
        <div ref={videoRef} />
      </div>
    </div>
  )
}
