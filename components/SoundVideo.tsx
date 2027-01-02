"use client"

import { mediaUrl } from "@/lib/media-url"
import { Volume2, VolumeX } from "lucide-react"
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from "react"

import { cn } from "@/lib/utils"

/** Fired when a video turns its sound on, so every other video goes quiet. */
const SOUND_EVENT = "suos:video-sound"

/**
 * Sound on/off for a muted autoplay video. Only one video on the page plays
 * sound at a time, and sound turns off again once the video scrolls out of view.
 * `watchRef` is the element whose visibility is tracked.
 */
export function useVideoSound(watchRef: RefObject<Element | null>) {
  const id = useId()
  const [soundOn, setSoundOn] = useState(false)

  useEffect(() => {
    const onOtherSound = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== id) setSoundOn(false)
    }
    window.addEventListener(SOUND_EVENT, onOtherSound)
    return () => window.removeEventListener(SOUND_EVENT, onOtherSound)
  }, [id])

  useEffect(() => {
    const element = watchRef.current
    if (!soundOn || !element || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) setSoundOn(false)
      },
      { threshold: 0.2 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [soundOn, watchRef])

  const toggle = useCallback(() => {
    setSoundOn((current) => {
      const next = !current
      if (next) window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: id }))
      return next
    })
  }, [id])

  return { soundOn, toggle }
}

/** Small round mute/unmute button for the bottom-right corner of a video. */
export function VideoSoundButton({
  soundOn,
  onToggle,
  className,
}: {
  soundOn: boolean
  onToggle: () => void
  className?: string
}) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    // Videos often sit inside a link or a draggable carousel.
    event.preventDefault()
    event.stopPropagation()
    onToggle()
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      onPointerDown={(event) => event.stopPropagation()}
      aria-label={soundOn ? "Mute video" : "Unmute video"}
      aria-pressed={soundOn}
      className={cn(
        "absolute bottom-3 right-3 z-30 inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:bottom-4 sm:right-4 sm:size-9",
        className,
      )}
    >
      {soundOn ? <Volume2 className="size-4 stroke-[1.75]" /> : <VolumeX className="size-4 stroke-[1.75]" />}
    </button>
  )
}

/**
 * Muted, looping, inline autoplay video. Pass `muted` to control the sound
 * from outside (and hide the built-in button with `showSoundButton={false}`);
 * otherwise it shows its own unmute button in the bottom-right corner of its
 * positioned parent.
 */
export function SoundVideo({
  src,
  className,
  style,
  preload = "metadata",
  ariaLabel,
  draggable,
  muted,
  showSoundButton = true,
  soundButtonClassName,
}: {
  src: string
  className?: string
  style?: CSSProperties
  preload?: "auto" | "metadata" | "none"
  ariaLabel?: string
  draggable?: boolean
  /** Controlled mute state; leave out to use the built-in button. */
  muted?: boolean
  showSoundButton?: boolean
  soundButtonClassName?: string
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const { soundOn, toggle } = useVideoSound(videoRef)
  const isMuted = muted ?? !soundOn

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = isMuted
    // Some browsers pause a video when its sound is switched on.
    if (!isMuted && video.paused) void video.play().catch(() => {})
  }, [isMuted])

  return (
    <>
      <video
        ref={videoRef}
        src={mediaUrl(src)}
        autoPlay
        muted
        loop
        playsInline
        preload={preload}
        aria-label={ariaLabel}
        draggable={draggable}
        className={className}
        style={style}
      />
      {showSoundButton && muted === undefined ? (
        <VideoSoundButton soundOn={soundOn} onToggle={toggle} className={soundButtonClassName} />
      ) : null}
    </>
  )
}
