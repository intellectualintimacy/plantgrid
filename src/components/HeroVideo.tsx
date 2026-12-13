// src/components/HeroVideo.tsx
"use client";

import { useEffect, useRef } from "react";

export default function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Force DOM properties required by iOS Safari & Android to allow autoplay
    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;

    // Attempt autoplay
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Fallback for iOS Low Power Mode (battery saver):
        // Starts video silently on user's first touch anywhere on screen
        const handleFirstInteraction = () => {
          video.play().catch(() => {});
          window.removeEventListener("touchstart", handleFirstInteraction);
          window.removeEventListener("scroll", handleFirstInteraction);
        };

        window.addEventListener("touchstart", handleFirstInteraction, { once: true, passive: true });
        window.addEventListener("scroll", handleFirstInteraction, { once: true, passive: true });
      });
    }
  }, []);

  return (
    <video
      ref={videoRef}
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      disablePictureInPicture
      controls={false}
      /* pointer-events-none prevents mobile browsers from showing tap-to-play buttons */
      className="absolute inset-0 h-full w-full object-cover object-center brightness-[0.35] contrast-125 pointer-events-none"
    >
      <source src="/vidmachine.mp4" type="video/mp4" />
    </video>
  );
}