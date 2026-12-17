'use client';

import { motion } from 'framer-motion';

export function RythuLogo({ compact = false, inverted = false }: { compact?: boolean; inverted?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-forest to-forest-dark shadow-soft">
        <svg viewBox="0 0 40 40" className="h-7 w-7" fill="none" aria-hidden="true">
          {/* Growing seed */}
          <motion.ellipse
            cx="20"
            cy="30"
            rx="6"
            ry="3.8"
            fill="#F59E0B"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.45 }}
          />
          {/* Stem */}
          <motion.path
            d="M20 27V13"
            stroke="#DCFCE7"
            strokeWidth="2.6"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          />
          {/* Left leaf */}
          <motion.path
            d="M20 20C14 20 10 15.5 11 10C16 10.5 20 14.2 20 20Z"
            fill="#22C55E"
            initial={{ scale: 0, originX: 1, originY: 1 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.45, delay: 0.35 }}
          />
          {/* Right leaf */}
          <motion.path
            d="M20 17C25.5 17 29.5 12.8 29 7.5C24 8 20 11.6 20 17Z"
            fill="#86EFAC"
            initial={{ scale: 0, originX: 0, originY: 1 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.45, delay: 0.48 }}
          />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-heading text-lg font-bold tracking-tight ${
              inverted ? 'text-white' : 'text-forest-dark dark:text-forest-soft'
            }`}
          >
            Rythu<span className="text-forest-light">Market</span>
          </span>
          <span
            className={`text-[10px] font-medium tracking-wide ${
              inverted ? 'text-forest-soft/80' : 'text-ink/60 dark:text-gray-400'
            }`}
          >
            TELANGANA DIRECT
          </span>
        </div>
      )}
    </div>
  );
}
