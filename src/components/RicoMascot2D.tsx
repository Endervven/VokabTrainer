import { motion } from 'motion/react';

export default function RicoMascot2D({ className }: { className?: string }) {
  // Animation variants
  const breathe = {
    scale: [1, 1.03, 1],
    transition: { duration: 3, repeat: Infinity, ease: "easeInOut" as const }
  };
  
  const tailWiggle = {
    rotate: [0, 15, -15, 0],
    transition: { duration: 2, repeat: Infinity, ease: "easeInOut" as const }
  };

  const blink = {
    scaleY: [1, 0.1, 1],
    transition: { duration: 0.2, repeat: Infinity, repeatDelay: 4 }
  };

  return (
    <motion.div className={`relative ${className}`} animate={breathe}>
      <svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-2xl">
        <defs>
          <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="2" dy="4" stdDeviation="3" floodOpacity="0.3"/>
          </filter>
          <radialGradient id="bodyGradient" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor="#d1d5db" />
            <stop offset="100%" stopColor="#9ca3af" />
          </radialGradient>
          <radialGradient id="chestGradient" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#f3f4f6" />
          </radialGradient>
          <radialGradient id="eyeGradient" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor="#333" />
            <stop offset="100%" stopColor="#000" />
          </radialGradient>
          <radialGradient id="blushGradient" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffb6c1" stopOpacity="0.6"/>
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
        </defs>
        
        {/* Tail (striped blue/white, bushy, better attached) */}
        <motion.g animate={tailWiggle} style={{ originX: "130px", originY: "160px" }}>
            <path d="M130 160 C 150 180, 170 190, 190 180" fill="none" stroke="#9ca3af" strokeWidth="20" strokeLinecap="round" />
            <path d="M130 160 C 150 180, 165 185, 180 180" fill="none" stroke="#60a5fa" strokeWidth="12" strokeLinecap="round" />
            <path d="M130 160 C 150 180, 160 182, 175 180" fill="none" stroke="#ffffff" strokeWidth="8" strokeLinecap="round" />
        </motion.g>
        
        {/* Body */}
        <ellipse cx="100" cy="148" rx="40" ry="45" fill="url(#bodyGradient)" filter="url(#shadow)"/>
        {/* Chest fur */}
        <ellipse cx="100" cy="145" rx="20" ry="25" fill="url(#chestGradient)"/>
        
        {/* Arms/Paws */}
        <path d="M70 145 C 50 145, 40 165, 55 175" fill="none" stroke="#9ca3af" strokeWidth="8" strokeLinecap="round"/>
        <circle cx="55" cy="175" r="8" fill="#3b82f6"/>
        <path d="M130 145 C 150 145, 160 165, 145 175" fill="none" stroke="#9ca3af" strokeWidth="8" strokeLinecap="round"/>
        <circle cx="145" cy="175" r="8" fill="#3b82f6"/>
        
        {/* Head */}
        <circle cx="100" cy="75" r="50" fill="url(#bodyGradient)" filter="url(#shadow)"/>
        {/* Ears */}
        <circle cx="60" cy="35" r="14" fill="url(#bodyGradient)"/>
        <circle cx="140" cy="35" r="14" fill="url(#bodyGradient)"/>
        <circle cx="60" cy="35" r="7" fill="#60a5fa"/>
        <circle cx="140" cy="35" r="7" fill="#60a5fa"/>

        {/* Mask (Dark gradient) */}
        <path d="M60 75 Q 60 40, 100 40 Q 140 40, 140 75 Q 120 95, 100 90 Q 80 95 Z" fill="#3E2723" filter="url(#shadow)"/>
        
        {/* Blush marks */}
        <ellipse cx="75" cy="85" rx="8" ry="6" fill="url(#blushGradient)"/>
        <ellipse cx="125" cy="85" rx="8" ry="6" fill="url(#blushGradient)"/>
        
        {/* Eyes (Huge, shiny black) */}
        <circle cx="82" cy="70" r="20" fill="url(#eyeGradient)"/>
        <circle cx="118" cy="70" r="20" fill="url(#eyeGradient)"/>
        {/* Pupils (Smaller and cuter) */}
        <circle cx="82" cy="70" r="6" fill="#111"/>
        <circle cx="118" cy="70" r="6" fill="#111"/>
        
        {/* Eye highlights (More sparkle) */}
        <circle cx="87" cy="65" r="7" fill="#ffffff" opacity="0.8"/>
        <circle cx="123" cy="65" r="7" fill="#ffffff" opacity="0.8"/>
        <circle cx="92" cy="75" r="4" fill="#ffffff" opacity="0.6"/>
        <circle cx="128" cy="75" r="4" fill="#ffffff" opacity="0.6"/>
        <circle cx="87" cy="72" r="2" fill="#ffffff" opacity="0.4"/>
        <circle cx="123" cy="72" r="2" fill="#ffffff" opacity="0.4"/>
        
        {/* Snout/Nose */}
        <ellipse cx="100" cy="100" rx="13" ry="9" fill="#ffffff" filter="url(#shadow)"/>
        <path d="M97 97 L 103 97 L 100 102 Z" fill="#3E2723"/>
        <path d="M94 105 Q 100 110 106 105" stroke="#3E2723" fill="none" strokeWidth="2" strokeLinecap="round"/>
      </svg>
    </motion.div>
  );
}
