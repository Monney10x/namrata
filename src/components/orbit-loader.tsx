import { useEffect } from "react";
import { isSoundEnabled, playBubbleSound, playWaterRipple, unlockSound } from "@/lib/sound-fx";

const REAL_BUBBLES = [
  { angle: 22, r: 95, size: 5.2, opacity: 0.96, delay: "0s" },
  { angle: 28, r: 99, size: 2.6, opacity: 0.85, delay: "0.2s" },
  { angle: 34, r: 92, size: 3.4, opacity: 0.9, delay: "0.4s" },
  { angle: 42, r: 97, size: 6.4, opacity: 0.95, delay: "0.1s" },
  { angle: 50, r: 93, size: 2.4, opacity: 0.82, delay: "0.5s" },
  { angle: 58, r: 98, size: 7.2, opacity: 0.96, delay: "0.25s" },
  { angle: 66, r: 92, size: 4.5, opacity: 0.9, delay: "0.6s" },
  { angle: 74, r: 99, size: 6.6, opacity: 0.92, delay: "0.15s" },
  { angle: 83, r: 95, size: 3.0, opacity: 0.82, delay: "0.7s" },
  { angle: 92, r: 97, size: 5.0, opacity: 0.88, delay: "0.35s" },
  { angle: 102, r: 93, size: 2.5, opacity: 0.76, delay: "0.8s" },
  { angle: 112, r: 98, size: 4.6, opacity: 0.8, delay: "0.45s" },
  { angle: 122, r: 94, size: 3.2, opacity: 0.72, delay: "0.9s" },
  { angle: 133, r: 97, size: 5.4, opacity: 0.76, delay: "0.3s" },
  { angle: 144, r: 92, size: 2.8, opacity: 0.65, delay: "0.65s" },
  { angle: 155, r: 96, size: 4.3, opacity: 0.68, delay: "0.15s" },
  { angle: 166, r: 94, size: 2.2, opacity: 0.56, delay: "0.55s" },
  { angle: 177, r: 97, size: 3.8, opacity: 0.54, delay: "0.85s" },
  { angle: 189, r: 93, size: 2.5, opacity: 0.48, delay: "0.4s" },
  { angle: 201, r: 96, size: 3.4, opacity: 0.42, delay: "0.75s" },
  { angle: 214, r: 94, size: 2.1, opacity: 0.36, delay: "0.2s" },
  { angle: 227, r: 96, size: 2.8, opacity: 0.3, delay: "0.6s" },
  { angle: 240, r: 94, size: 1.9, opacity: 0.22, delay: "0.35s" },
  { angle: 254, r: 95, size: 2.2, opacity: 0.16, delay: "0.9s" },
  { angle: 268, r: 93, size: 1.6, opacity: 0.12, delay: "0.5s" },
];

type OrbitLoaderProps = {
  caption?: string;
  label?: string;
};

export function OrbitLoader({ caption, label = "Loading" }: OrbitLoaderProps) {
  useEffect(() => {
    if (!isSoundEnabled()) return;
    playWaterRipple();
    const interval = window.setInterval(() => {
      if (isSoundEnabled()) playBubbleSound(0.95 + Math.random() * 0.45);
    }, 520);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div
      className="grid h-full min-h-svh w-full place-items-center overflow-hidden bg-white px-6 text-[#1b241b]"
      role="status"
      aria-live="polite"
      aria-label="Loading Namrata Study Library"
      onClick={() => {
        if (isSoundEnabled()) {
          unlockSound();
          playWaterRipple();
        }
      }}
    >
      <div className="flex flex-col items-center">
        <div className="relative size-76 sm:size-84">
          <svg viewBox="0 0 260 260" className="orbit-spin size-full" aria-hidden="true">
            <defs>
              {/* Rich Koi / Golden-Orange Fish Gradients visible cleanly on White */}
              <linearGradient id="koiBodyGrad" x1="0%" y1="15%" x2="100%" y2="85%">
                <stop offset="0%" stopColor="#fde1a6" />
                <stop offset="45%" stopColor="#f3a81e" />
                <stop offset="100%" stopColor="#cf660c" />
              </linearGradient>

              <linearGradient id="koiBellyHighlight" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
                <stop offset="65%" stopColor="#ffffff" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>

              <linearGradient id="koiFinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f3a81e" stopOpacity="0.88" />
                <stop offset="100%" stopColor="#2a4427" stopOpacity="0.22" />
              </linearGradient>

              <linearGradient id="koiTailGrad" x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#d87010" stopOpacity="0.95" />
                <stop offset="60%" stopColor="#f3a81e" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#fbd384" stopOpacity="0.28" />
              </linearGradient>

              {/* 3D Translucent Water Bubble Shader tuned for White background */}
              <radialGradient id="realBubbleGrad" cx="34%" cy="30%" r="68%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
                <stop offset="48%" stopColor="#e8f1ea" stopOpacity="0.35" />
                <stop offset="80%" stopColor="#2a4427" stopOpacity="0.14" />
                <stop offset="94%" stopColor="#2a4427" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#f3a81e" stopOpacity="0.58" />
              </radialGradient>

              <filter id="fishDropGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#2a4427" floodOpacity="0.22" />
              </filter>
            </defs>

            {/* Glossy 3D Translucent Water Bubbles */}
            {REAL_BUBBLES.map((b, idx) => {
              const rad = ((b.angle - 90) * Math.PI) / 180;
              const cx = 130 + b.r * Math.cos(rad);
              const cy = 130 + b.r * Math.sin(rad);
              const highlightR = Math.max(0.6, b.size * 0.28);
              const f = (n: number) => n.toFixed(2);
              return (
                <g key={idx} opacity={b.opacity} className="bubble-anim" style={{ animationDelay: b.delay }}>
                  <circle
                    cx={f(cx)}
                    cy={f(cy)}
                    r={f(b.size)}
                    fill="url(#realBubbleGrad)"
                    stroke="#2a4427"
                    strokeWidth={b.size > 4 ? "0.9" : "0.65"}
                    strokeOpacity={0.48}
                  />
                  {/* Bright water catchlight */}
                  <circle
                    cx={f(cx - b.size * 0.34)}
                    cy={f(cy - b.size * 0.34)}
                    r={f(highlightR)}
                    fill="#ffffff"
                    fillOpacity={0.98}
                  />
                  {/* Subtle amber rim bounce */}
                  {b.size >= 4 ? (
                    <circle
                      cx={f(cx + b.size * 0.28)}
                      cy={f(cy + b.size * 0.3)}
                      r={f(highlightR * 0.65)}
                      fill="#f3a81e"
                      fillOpacity={0.65}
                    />
                  ) : null}
                </g>
              );
            })}

            {/* Realistic Top-View Swimming Koi Fish */}
            <g transform="translate(130 35)" filter="url(#fishDropGlow)">
              <g className="fish-body-anim">
                <path
                  d="M-11 -7 C-4 -18, 6 -21, 11 -13 C6 -8, -3 -6, -11 -7 Z"
                  fill="url(#koiFinGrad)"
                  className="fish-fin-left"
                />
                <path
                  d="M-11 7 C-4 18, 6 21, 11 13 C6 8, -3 6, -11 7 Z"
                  fill="url(#koiFinGrad)"
                  className="fish-fin-right"
                />

                <path d="M12 -5 C16 -12, 22 -12, 23 -6 C19 -4, 15 -4, 12 -5 Z" fill="url(#koiFinGrad)" />
                <path d="M12 5 C16 12, 22 12, 23 6 C19 4, 15 4, 12 5 Z" fill="url(#koiFinGrad)" />

                <g transform="translate(27 0)">
                  <path
                    d="M-2 0 C7 -9, 18 -13, 25 -10 C20 -4, 19 -1, 21 0 C19 1, 20 4, 25 10 C18 13, 7 9, -2 0 Z"
                    fill="url(#koiTailGrad)"
                    className="fish-tail-anim"
                  />
                </g>

                <path
                  d="M-33 0 C-31 -7, -19 -11, -3 -10 C11 -9, 21 -4, 29 0 C21 4, 11 9, -3 10 C-19 11, -31 7, -33 0 Z"
                  fill="url(#koiBodyGrad)"
                />

                {/* Forest & Deep Amber Koi Markings */}
                <path
                  d="M-17 -5 C-11 -8, -2 -7, 2 -3 C-2 0, -10 1, -16 -2 Z"
                  fill="#2a4427"
                  fillOpacity="0.82"
                />
                <path
                  d="M5 1 C11 -1, 17 1, 19 4 C14 6, 8 6, 5 1 Z"
                  fill="#b85309"
                  fillOpacity="0.78"
                />

                <path
                  d="M-26 -1 C-14 -4, 2 -4, 19 -1 C8 -1, -10 -1, -26 -1 Z"
                  fill="url(#koiBellyHighlight)"
                />

                <path
                  d="M-4 0 C3 -2, 13 -1.5, 19 0 C13 1.5, 3 2, -4 0 Z"
                  fill="#ffffff"
                  fillOpacity="0.75"
                />

                <path
                  d="M-18 -6 C-15 -3, -15 3, -18 6"
                  fill="none"
                  stroke="#7b3c07"
                  strokeWidth="0.95"
                  strokeOpacity="0.55"
                  strokeLinecap="round"
                />

                <circle cx="-24" cy="-5.2" r="2.1" fill="#172415" />
                <circle cx="-24.6" cy="-5.8" r="0.75" fill="#ffffff" />
                <circle cx="-24" cy="5.2" r="2.1" fill="#172415" />
                <circle cx="-24.6" cy="4.6" r="0.75" fill="#ffffff" />
              </g>
            </g>
          </svg>

          {/* Clean centered branding & loading state */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-10 text-center">
            <span className="namrata-blink font-accent-italic text-2xl font-bold tracking-tight text-forest-deep sm:text-3xl">
              Namrata
            </span>
            <span className="font-site mt-1 text-xs font-bold tracking-[0.22em] text-amber-deep uppercase">
              {label}
            </span>
          </div>
        </div>

        {caption ? (
          <p className="mt-1 text-[11px] font-semibold tracking-[0.22em] text-forest/65 uppercase">
            {caption}
          </p>
        ) : null}
      </div>
    </div>
  );
}
