
"use client";

import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";

interface PlantGridHeroProps {
  children?: ReactNode;
}

const SLIDE_INTERVAL = 7000;

const slides = [
  {
    eyebrow: "A smarter way to hire plant",
    headline: "Heavy plant hire.",
    highlight: "",
    description:
      "PlantGrid provides contractors with plant and equipment through one coordinated hire platform. Find the machinery your project needs without managing a different supplier for every requirement.",
    panelLabel: "THE PLANTGRID PROPOSITION",
    panelTitle: "One platform. Multiple plant requirements.",
    panelDescription:
      "Discover equipment, submit your requirements and receive coordinated quotations through a single point of contact.",
    points: [
      "Access available construction machinery",
      "One point of contact for your requirements",
      "Coordinated quotations and hire arrangements",
    ],
  },
  {
    eyebrow: "The contractor problem",
    headline: "Finding the right machine",
    highlight: "shouldn't be a project itself.",
    description:
      "Contractors can lose valuable time contacting multiple plant yards, checking availability, comparing prices and coordinating delivery. That process becomes even harder when a project needs several machines.",
    panelLabel: "THE PROBLEM",
    panelTitle: "Fragmented equipment sourcing.",
    panelDescription:
      "Too many calls, disconnected suppliers and time-consuming coordination can slow down project planning.",
    points: [
      "Searching across multiple plant yards",
      "Uncertainty around availability and rates",
      "Managing several supplier relationships",
    ],
  },
  {
    eyebrow: "The supplier problem",
    headline: "Idle equipment",
    highlight: "is untapped opportunity.",
    description:
      "Plant owners have capital tied up in machinery. When equipment is sitting idle, finding suitable work and reaching new contractors can be difficult. PlantGrid gives suppliers another channel to put their equipment in front of potential customers.",
    panelLabel: "THE SUPPLIER CHALLENGE",
    panelTitle: "More visibility for available fleet.",
    panelDescription:
      "PlantGrid helps connect participating plant yards with contractor demand beyond their existing customer networks.",
    points: [
      "List available machinery",
      "Set your own wholesale hire rates",
      "Reach contractors looking for equipment",
    ],
  },
  {
    eyebrow: "The PlantGrid approach",
    headline: "From equipment search",
    highlight: "to coordinated hire.",
    description:
      "PlantGrid brings equipment discovery, sourcing, quotations and hire coordination into one process. Contractors deal with PlantGrid while we coordinate with the relevant equipment suppliers.",
    panelLabel: "HOW IT WORKS",
    panelTitle: "A more coordinated hire process.",
    panelDescription:
      "We manage the commercial relationship with the contractor and coordinate fulfilment with the supplying plant yard.",
    points: [
      "Browse equipment and submit a hire request",
      "PlantGrid coordinates sourcing and quotations",
      "Equipment is arranged for the project site",
    ],
  },
  {
    eyebrow: "Built for projects that need plant",
    headline: "Your project needs equipment.",
    highlight: "Start with PlantGrid.",
    description:
      "Whether you need one machine or several, start by exploring the fleet marketplace. Tell us what your project requires and let PlantGrid coordinate the next steps.",
    panelLabel: "GET STARTED",
    panelTitle: "Make your next plant-hire enquiry.",
    panelDescription:
      "Explore the marketplace and submit your equipment requirements to PlantGrid.",
    points: [
      "Explore the available fleet",
      "Select machinery for your requirements",
      "Submit an enquiry to get the process moving",
    ],
  },
];

export default function PlantGridHero({ children }: PlantGridHeroProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const activeSlide = slides[activeIndex];

  useEffect(() => {
    if (isPaused) return;

    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, SLIDE_INTERVAL);

    return () => window.clearInterval(interval);
  }, [isPaused]);

  function goToSlide(index: number) {
    setActiveIndex((index + slides.length) % slides.length);
  }

  function nextSlide() {
    goToSlide(activeIndex + 1);
  }

  function previousSlide() {
    goToSlide(activeIndex - 1);
  }

  function handleTouchStart(event: TouchEvent<HTMLElement>) {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
    setIsPaused(true);
  }

  function handleTouchEnd(event: TouchEvent<HTMLElement>) {
    const startX = touchStartX.current;
    const endX = event.changedTouches[0]?.clientX;

    if (startX !== null && typeof endX === "number") {
      const distance = startX - endX;

      if (Math.abs(distance) > 55) {
        if (distance > 0) {
          nextSlide();
        } else {
          previousSlide();
        }
      }
    }

    touchStartX.current = null;
    setIsPaused(false);
  }

  return (
    <section
      className="relative flex h-screen min-h-[680px] w-full shrink-0 snap-start flex-col justify-between overflow-hidden px-5 pb-7 pt-24 sm:px-8 sm:pb-10 lg:px-12"
      aria-label="Introducing PlantGrid"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {children}

      <div
        className="absolute inset-0 bg-gradient-to-b from-zinc-950/80 via-zinc-950/30 to-[#09090b]"
        aria-hidden="true"
      />

      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(9,9,11,0.82)_100%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center py-8">
        <div
          key={activeIndex}
          className="grid w-full items-center gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20"
          style={{ animation: "plantgridHeroFade 550ms ease-out" }}
        >
          <div className="max-w-3xl">

            <h1 className="font-mono text-4xl font-extralight uppercase leading-[1.08] tracking-tight text-zinc-100 sm:text-5xl md:text-6xl lg:text-7xl">
              {activeSlide.headline}
              <br />
              <span className="font-bold tracking-normal text-white">
                {activeSlide.highlight}
              </span>
            </h1>

            <p className="mt-7 max-w-2xl text-sm font-light leading-7 text-zinc-300 sm:text-base sm:leading-8 lg:text-lg">
              {activeSlide.description}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <a
                href="#fleet"
                className="inline-flex items-center gap-3 bg-amber-400 px-6 py-4 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-950 shadow-xl transition-colors hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 sm:px-8 sm:text-xs"
              >
                <span>Explore the fleet</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl">
        <div className="mb-5 flex items-center justify-between gap-5">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              {String(activeIndex + 1).padStart(2, "0")}
            </span>

            <div className="flex items-center gap-2">
              {slides.map((slide, index) => (
                <button
                  key={slide.eyebrow}
                  type="button"
                  onClick={() => goToSlide(index)}
                  aria-label={`Go to slide ${index + 1}: ${slide.eyebrow}`}
                  aria-current={activeIndex === index ? "true" : undefined}
                  className={`h-1 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    activeIndex === index
                      ? "w-10 bg-amber-400"
                      : "w-5 bg-white/25 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>

            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              {String(slides.length).padStart(2, "0")}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPaused((current) => !current)}
              aria-label={isPaused ? "Resume automatic slides" : "Pause automatic slides"}
              className="mr-2 flex h-9 w-9 items-center justify-center border border-white/15 text-zinc-400 transition-colors hover:border-amber-400 hover:text-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {isPaused ? (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={previousSlide}
              aria-label="Previous slide"
              className="flex h-9 w-9 items-center justify-center border border-white/15 text-zinc-300 transition-colors hover:border-amber-400 hover:text-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next slide"
              className="flex h-9 w-9 items-center justify-center border border-white/15 text-zinc-300 transition-colors hover:border-amber-400 hover:text-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-5 font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-500 sm:text-[10px]">
          <a
            href="#fleet"
            className="flex items-center gap-2 transition-colors hover:text-amber-400 focus-visible:outline-none focus-visible:text-amber-400"
          >
            <span>Scroll to open marketplace</span>
            <ArrowDown className="h-3 w-3 animate-bounce" aria-hidden="true" />
          </a>

          <span className="hidden sm:block">
            Swipe or use arrows to explore
          </span>
        </div>
      </div>

      <style jsx>{`
        @keyframes plantgridHeroFade {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </section>
  );
}
