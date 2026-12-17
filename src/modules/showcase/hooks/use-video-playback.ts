import { useCallback, useEffect, useRef } from 'react'

/**
 * Stops the download and frees the decoder of a recording that left the page. Taking the element
 * out alone keeps both alive until garbage collection, so each example switch would add two.
 */
const release = (video: HTMLVideoElement) => {
  video.pause()
  video.removeAttribute('src')
  video.load()
}

/**
 * Keeps a recording playing or paused with its panel, and releases it once it leaves the page.
 * Attach the returned ref callback to the video.
 */
export const useVideoPlayback = (shouldPlay: boolean) => {
  const element = useRef<HTMLVideoElement | null>(null)

  const ref = useCallback((video: HTMLVideoElement | null) => {
    if (video === null) return undefined

    element.current = video

    return () => {
      element.current = null

      // Strict Mode detaches and reattaches the same element, which must keep its file.
      queueMicrotask(() => {
        if (!video.isConnected) release(video)
      })
    }
  }, [])

  // Playback is outside React, so this follows the panel instead of deriving anything.
  useEffect(() => {
    const video = element.current

    if (video === null) return

    if (!shouldPlay) {
      video.pause()

      return
    }

    video.play().catch(() => video.pause())
  }, [shouldPlay])

  return ref
}
