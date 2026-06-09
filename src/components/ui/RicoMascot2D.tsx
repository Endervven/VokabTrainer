import { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';

export default function RicoMascot2D({ className }: { className?: string }) {
  const [isTickled, setIsTickled] = useState(false);
  const [isWaving, setIsWaving] = useState(false);
  const [isJumping, setIsJumping] = useState(false);
  const [phrase, setPhrase] = useState("Hui! Kitzle meinen Bauch für ein kuscheliges Kichern! 💙✨");
  const [floaters, setFloaters] = useState<{ id: number; x: number; y: number; symbol: string }[]>([]);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [accessory, setAccessory] = useState(localStorage.getItem('rico_accessory') || '');
  const [highPerformance, setHighPerformance] = useState(() => localStorage.getItem('high_performance_mode') === 'true');
  const containerRef = useRef<HTMLDivElement>(null);
  const tickleTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Sync accessory live
  useEffect(() => {
    const handleSync = () => {
      setAccessory(localStorage.getItem('rico_accessory') || '');
    };
    window.addEventListener('rico_accessory_updated', handleSync);
    return () => window.removeEventListener('rico_accessory_updated', handleSync);
  }, []);

  // Sync high performance live
  useEffect(() => {
    const handleUpdate = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail !== undefined) {
        setHighPerformance(customEvent.detail);
      } else {
        setHighPerformance(localStorage.getItem('high_performance_mode') === 'true');
      }
    };
    window.addEventListener('high_performance_mode_updated', handleUpdate);
    return () => window.removeEventListener('high_performance_mode_updated', handleUpdate);
  }, []);

  // Auto-detect if mascot is rendering small (e.g. w-10, w-16 in navigation) to hide speaker bubble
  const isCompact = className ? (className.includes('w-10') || className.includes('w-16') || className.includes('w-12') || className.includes('w-8')) : false;

  const ticklePhrases = [
    "Hihihi, das kitzelt! 💙",
    "Uuuiiii, mehr davon! 🥰",
    "Rico liebt Bauchkitzler! ✨",
    "Hihi, meine blauen Tatzen wackeln! 🐾",
    "Killekille! 😄"
  ];

  const motivationPhrases = [
    "Du machst das fantastisch! 📚",
    "Rico ist super stolz auf dich! 🌟",
    "Lernen macht Spaß mit dir! 🧠",
    "Schritt für Schritt ins Ziel! 🚀",
    "Du bist ein Vokabel-Meister! 🏆"
  ];

  const triggerTickle = (clientX?: number, clientY?: number) => {
    setIsTickled(true);
    setIsWaving(false);
    
    // Choose a random tickle phrase occasionally
    if (Math.random() < 0.4) {
      setPhrase(ticklePhrases[Math.floor(Math.random() * ticklePhrases.length)]);
    }

    // Spawn floating hearts or stars at mouse location
    if (clientX && clientY && containerRef.current && !highPerformance) {
      const rect = containerRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const symbols = ["❤️", "💙", "✨", "⭐", "🎉"];
      const symbol = symbols[Math.floor(Math.random() * symbols.length)];
      const id = Date.now() + Math.random();
      
      setFloaters(prev => [...prev, { id, x, y, symbol }]);
      setTimeout(() => {
        setFloaters(prev => prev.filter(f => f.id !== id));
      }, 1800);
    }

    if (tickleTimeoutRef.current) clearTimeout(tickleTimeoutRef.current);
    tickleTimeoutRef.current = setTimeout(() => {
      setIsTickled(false);
    }, 1000);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current || highPerformance) return;
    const rect = containerRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const centerX = rect.left + width / 2;
    const centerY = rect.top + height / 2;
    
    // Calculate parallax offset (max 8px shift)
    const factorX = (e.clientX - centerX) / (width / 2);
    const factorY = (e.clientY - centerY) / (height / 2);
    setParallax({
      x: Math.max(-8, Math.min(8, factorX * 8)),
      y: Math.max(-8, Math.min(8, factorY * 8))
    });
  };

  const handleMouseLeave = () => {
    setParallax({ x: 0, y: 0 });
    setIsWaving(false);
  };

  const handleMouseEnter = () => {
    setIsWaving(true);
    if (!isTickled && Math.random() < 0.5) {
      setPhrase(motivationPhrases[Math.floor(Math.random() * motivationPhrases.length)]);
    }
  };

  const handleClickMascot = (e: React.MouseEvent) => {
    // Jump with joy on click
    setIsJumping(true);
    setTimeout(() => setIsJumping(false), 1100);
    triggerTickle(e.clientX, e.clientY);
  };

  // Occasional random wiggles & motivational phrases
  useEffect(() => {
    if (highPerformance) return;

    const phraseInterval = setInterval(() => {
      if (!isTickled && !isWaving && Math.random() < 0.3) {
        setPhrase(motivationPhrases[Math.floor(Math.random() * motivationPhrases.length)]);
      }
    }, 15000);

    const jumpInterval = setInterval(() => {
      if (!isTickled && Math.random() < 0.15) {
        setIsJumping(true);
        setTimeout(() => setIsJumping(false), 1100);
      }
    }, 8000);

    return () => {
      clearInterval(phraseInterval);
      clearInterval(jumpInterval);
    };
  }, [isTickled, isWaving, highPerformance]);

  return (
    <div 
      ref={containerRef}
      className={`relative select-none flex flex-col items-center justify-center ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onMouseEnter={handleMouseEnter}
      onClick={handleClickMascot}
    >
      <style>{`
        /* --- Fortgeschrittene CSS-Animationen für maximale Lebendigkeit --- */
        
        /* Sanftes, natürliches Atmen */
        @keyframes naturalBreathe {
            0%, 100% {
                transform: scale(1) translate(0, 0);
            }
            50% {
                transform: scale(1.02, 0.985) translate(0, -3px);
            }
        }
        .breathe-effect {
            transform-origin: bottom center;
            animation: naturalBreathe 3.5s ease-in-out infinite;
        }

        /* Ohren-Mikrowackeln für tierische Lebendigkeit */
        @keyframes microWiggleLeft {
            0%, 92%, 100% { transform: rotate(0deg); }
            94% { transform: rotate(-6deg); }
            96% { transform: rotate(3deg); }
            98% { transform: rotate(-2deg); }
        }
        @keyframes microWiggleRight {
            0%, 90%, 100% { transform: rotate(0deg); }
            92% { transform: rotate(7deg); }
            94% { transform: rotate(-4deg); }
            96% { transform: rotate(2deg); }
        }
        .ear-left-anim {
            transform-origin: 175px 170px;
            animation: microWiggleLeft 6s ease-in-out infinite;
        }
        .ear-right-anim {
            transform-origin: 325px 170px;
            animation: microWiggleRight 5.5s ease-in-out infinite;
        }

        /* Blinzeln der riesigen Glubschaugen */
        @keyframes blink {
            0%, 46%, 50%, 100% { transform: scaleY(1); }
            48% { transform: scaleY(0.02); }
        }
        .eye-blink {
            animation: blink 4s ease-in-out infinite;
        }
        .blink-l { transform-origin: 195px 245px; }
        .blink-r { transform-origin: 305px 245px; }

        /* Schwanzwedeln (Wird bei Kitzeln/Freude im JS beschleunigt!) */
        @keyframes tailWag {
            0%, 100% { transform: rotate(0deg); }
            50% { transform: rotate(14deg); }
        }
        .tail-wagging {
            transform-origin: 320px 380px;
            animation: tailWag 2.5s ease-in-out infinite;
        }

        /* Schnelles Kitzel-Wedeln */
        .tail-fast {
            transform-origin: 320px 380px;
            animation: tailWag 0.5s ease-in-out infinite !important;
        }

        /* Sanft pulsierende Wangenröte */
        @keyframes pulseBlush {
            0%, 100% { opacity: 0.15; transform: scale(1); }
            50% { opacity: 0.45; transform: scale(1.15); }
        }
        .blush-active {
            animation: pulseBlush 2s ease-in-out infinite;
        }
        .blush-l { transform-origin: 155px 280px; }
        .blush-r { transform-origin: 345px 280px; }

        /* --- Dynamische Aktionsklassen (JS gesteuert) --- */

        /* Organische Wink-Geste für die linke Pfote */
        @keyframes cuteWaveHand {
            0%, 100% { transform: rotate(0deg) translate(0, 0); }
            15% { transform: rotate(-35deg) translate(-10px, -15px); }
            25%, 45%, 65%, 85% { transform: rotate(-65deg) translate(-15px, -30px); }
            35%, 55%, 75% { transform: rotate(-45deg) translate(-12px, -25px); }
        }
        .hand-waving {
            transform-origin: 160px 345px;
            animation: cuteWaveHand 1.8s ease-in-out;
        }

        /* Elastischer glücklicher Sprung */
        @keyframes elasticJump {
            0%, 100% { transform: translateY(0) scale(1, 1); }
            15% { transform: translateY(5px) scale(1.05, 0.9); } /* Ausholen */
            35% { transform: translateY(-55px) scale(0.92, 1.12); } /* Flugphase */
            55% { transform: translateY(0) scale(1.08, 0.88); } /* Landung */
            70% { transform: translateY(-10px) scale(0.98, 1.02); } /* Nachfedern */
            85% { transform: translateY(0) scale(1, 1); }
        }
        .happy-jumping {
            transform-origin: bottom center;
            animation: elasticJump 1.1s ease-in-out;
        }

        /* Kitzel-Gekicher (Zittern vor Freude) */
        @keyframes tickleGiggle {
            0%, 100% { transform: translate(0, 0) scale(1); }
            20% { transform: translate(-2px, 1px) scale(1.01, 0.99); }
            40% { transform: translate(2px, -1px) scale(0.99, 1.01); }
            60% { transform: translate(-1px, -1px) scale(1.015, 0.985); }
            80% { transform: translate(2px, 2px) scale(0.985, 1.015); }
        }
        .tickled-giggle {
            transform-origin: bottom center;
            animation: tickleGiggle 0.3s linear infinite;
        }

        /* Aufsteigende Kuscheleffekte */
        @keyframes floatCute {
            0% { transform: translateY(0) scale(0) rotate(0deg); opacity: 0; }
            20% { opacity: 1; transform: translateY(-30px) scale(1.35) rotate(15deg); }
            100% { transform: translateY(-140px) scale(0.7) rotate(-25deg); opacity: 0; }
        }
        .floating-heart {
            position: absolute;
            pointer-events: none;
            z-index: 50;
            user-select: none;
            font-size: 24px;
            animation: floatCute 1.8s cubic-bezier(0.1, 0.8, 0.3, 1) forwards;
        }

        /* Zungen-Blep */
        @keyframes organicBlep {
            0%, 100% { transform: scaleY(0); }
            20%, 80% { transform: scaleY(1); }
            50% { transform: scaleY(1.1) scaleX(1.05); }
        }
        .blep-active {
            transform-origin: 250px 286px;
            animation: organicBlep 1.8s cubic-bezier(0.175, 0.885, 0.32, 1.2);
        }

        .accessory {
            transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.25);
        }

        .raccoon-glow {
            filter: drop-shadow(0 0 12px rgba(56, 189, 248, 0.15));
        }
      `}</style>

      {/* Floating hearts & stars on tickling/clicking */}
      {floaters.map(f => (
        <span 
          key={f.id} 
          className="floating-heart" 
          style={{ left: f.x, top: f.y }}
        >
          {f.symbol}
        </span>
      ))}

      {/* SVG Canvas representing "Rico" */}
      <div className="w-full h-full raccoon-glow cursor-grab active:cursor-grabbing">
        <svg 
          viewBox="0 0 500 500" 
          className="w-full h-full drop-shadow-[0_15px_35px_rgba(0,0,0,0.5)]"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Definitions for gradient fills */}
          <defs>
            <linearGradient id="plush-gray" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#c1c8d4" />
              <stop offset="50%" stopColor="#9aa4b3" />
              <stop offset="100%" stopColor="#737e8f" />
            </linearGradient>
            
            <linearGradient id="plush-blue" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#2c69ff" />
              <stop offset="100%" stopColor="#1849c7" />
            </linearGradient>

            <linearGradient id="plush-dark" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3c434f" />
              <stop offset="100%" stopColor="#1a1d24" />
            </linearGradient>

            <linearGradient id="plush-white" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e6ebf2" />
            </linearGradient>

            <linearGradient id="pink-blush" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ff9eb0" stopOpacity="0.7"/>
              <stop offset="100%" stopColor="#ff4b72" stopOpacity="0"/>
            </linearGradient>

            <linearGradient id="scarf-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>

            {/* Glowing magic eyes trail */}
            <radialGradient id="eye-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.3"/>
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0"/>
            </radialGradient>

            <ellipse id="ground-shadow" cx="250" cy="465" rx="120" ry="12" fill="rgba(0,0,0,0.5)" />
          </defs>

          {/* Bodenschatten */}
          <use href="#ground-shadow" />

          {/* Main Raccoon character container with combined active state animations */}
          <g id="raccoon-character" className={highPerformance ? '' : (isTickled ? 'tickled-giggle' : isJumping ? 'happy-jumping' : 'breathe-effect')}>
              
              {/* Optional Superhero Cape */}
              {accessory === 'cape' && (
                <g id="superhero-cape" className="accessory">
                  <path d="M 190 310 Q 110 330, 90 440 Q 250 480, 410 440 Q 390 330, 310 310 Z" fill="#dc2626" />
                  <path d="M 205 295 C 205 295, 250 325, 295 295" stroke="#ef4444" strokeWidth="8" fill="none" />
                </g>
              )}

              {/* 1. PLÜSCH-SCHWANZ (With animated wag and specific blue tip) */}
              <g id="tail-group" className={highPerformance ? '' : (isTickled ? 'tail-fast' : 'tail-wagging')}>
                <path d="M 320 390 C 380 370, 440 330, 430 270 C 415 235, 375 270, 330 320 Z" fill="url(#plush-gray)" />
                {/* Dark stripes */}
                <path d="M 345 345 C 370 335, 410 305, 405 285 C 390 280, 370 305, 340 320 Z" fill="url(#plush-dark)" />
                <path d="M 370 300 C 395 280, 420 255, 410 245 C 395 245, 380 265, 360 280 Z" fill="url(#plush-white)" />
                {/* BLUE PLUSH TIP */}
                <path d="M 390 255 C 410 240, 445 250, 430 270 C 410 290, 395 275, 390 255 Z" fill="url(#plush-blue)" />
              </g>

              {/* 2. KÖRPER */}
              <g id="body-group">
                <path d="M 170 420 C 145 330, 185 265, 250 265 C 315 265, 355 330, 330 420 C 310 460, 190 460, 170 420 Z" fill="url(#plush-gray)" />
                {/* White fluffy belly patch */}
                <path d="M 190 415 C 175 340, 205 295, 250 295 C 295 295, 325 340, 310 415 C 295 445, 205 445, 190 415 Z" fill="url(#plush-white)" />
              </g>

              {/* 3. BLAUE PLÜSCHFÜSSE (With real custom blue claws & felt seams) */}
              <g id="feet-group">
                <path d="M 150 438 C 130 438, 120 465, 155 465 C 180 465, 190 448, 175 438 Z" fill="url(#plush-blue)" />
                <path d="M 350 438 C 370 438, 380 465, 345 465 C 320 465, 310 448, 325 438 Z" fill="url(#plush-blue)" />
                {/* Accent foot lines / seams */}
                <path d="M 142 453 Q 148 445 152 463" stroke="#123eb0" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                <path d="M 152 451 Q 158 445 162 463" stroke="#123eb0" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                <path d="M 348 451 Q 342 445 338 463" stroke="#123eb0" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                <path d="M 358 453 Q 352 445 348 463" stroke="#123eb0" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              </g>

              {/* 4. PLÜSCHFÜHLIGE ARME (Left hand is capable of waving) */}
              {/* Left hand/arm group */}
              <g className={isWaving ? 'hand-waving' : ''}>
                <path d="M 170 350 C 130 355, 120 380, 145 390 C 160 390, 175 375, 175 350 Z" fill="url(#plush-gray)" />
                <circle cx="135" cy="375" r="14" fill="url(#plush-blue)" />
              </g>

              {/* Right hand/arm group */}
              <g>
                <path d="M 330 350 C 370 355, 380 380, 355 390 C 340 390, 325 375, 325 350 Z" fill="url(#plush-gray)" />
                <circle cx="365" cy="375" r="14" fill="url(#plush-blue)" />
              </g>

              {/* Cozy orange Scarf around his neck */}
              <g className="accessory">
                <path d="M 205 295 C 205 295, 250 325, 295 295 C 310 315, 280 340, 250 340 C 220 340, 190 315, 205 295 Z" fill="url(#scarf-grad)" />
                <path d="M 280 315 C 290 330, 295 380, 275 390 C 265 370, 270 330, 270 315 Z" fill="url(#scarf-grad)" />
              </g>

              {/* 5. PARALLAX-KOPF-CONTAINER (Responsive 3D tilting head coords) */}
              <g id="parallax-head" style={{ transform: `translate(${parallax.x}px, ${parallax.y}px)`, transition: 'transform 0.1s ease-out' }}>
                
                {/* BLAUE OHREN */}
                <g className={highPerformance ? '' : 'ear-left-anim'}>
                  <path d="M 150 200 C 135 130, 210 120, 215 175 Z" fill="url(#plush-gray)" />
                  <path d="M 155 195 C 145 145, 200 135, 205 175 Z" fill="url(#plush-white)" />
                  <path d="M 165 190 C 158 152, 192 148, 198 178 Z" fill="url(#plush-blue)" />
                </g>
                <g className={highPerformance ? '' : 'ear-right-anim'}>
                  <path d="M 350 200 C 365 130, 290 120, 285 175 Z" fill="url(#plush-gray)" />
                  <path d="M 345 195 C 355 145, 300 135, 295 175 Z" fill="url(#plush-white)" />
                  <path d="M 335 190 C 342 152, 308 148, 302 178 Z" fill="url(#plush-blue)" />
                </g>

                {/* PLÜSCH-WASCHBÄR-KOPF */}
                <path d="M 140 235 C 130 152, 370 152, 360 235 C 352 290, 325 315, 250 315 C 175 315, 148 290, 140 235 Z" fill="url(#plush-gray)" />

                {/* WEISSE KUSCHELWANGEN */}
                <path d="M 142 240 C 132 215, 168 205, 198 225 C 213 235, 213 275, 173 290 C 148 300, 148 255, 142 240 Z" fill="url(#plush-white)" />
                <path d="M 358 240 C 368 215, 332 205, 302 225 C 287 235, 287 275, 327 290 C 352 300, 352 255, 358 240 Z" fill="url(#plush-white)" />

                {/* CHARKTERISTISCHE SCHWARZE MASKE */}
                <g id="parallax-mask" style={{ transform: `translate(${parallax.x * 0.4}px, ${parallax.y * 0.4}px)`, transition: 'transform 0.1s ease-out' }}>
                  <path d="M 148 244 C 142 230, 185 212, 215 232 C 235 247, 225 282, 192 282 C 168 282, 152 258, 148 244 Z" fill="url(#plush-dark)" />
                  <path d="M 352 244 C 358 230, 315 212, 285 232 C 265 247, 275 282, 308 282 C 332 282, 348 258, 352 244 Z" fill="url(#plush-dark)" />
                  <rect x="210" y="235" width="80" height="25" fill="url(#plush-dark)" rx="5"/>
                </g>

                {/* SNOUT AREA */}
                <g id="parallax-snout" style={{ transform: `translate(${parallax.x * 0.6}px, ${parallax.y * 0.6}px)`, transition: 'transform 0.1s ease-out' }}>
                  <circle cx="250" cy="275" r="30" fill="url(#plush-white)" stroke="#d1d5db" strokeWidth="1" />
                  
                  {/* COZY STITCHED MOUTH & Dynamic Blep Tongue */}
                  <g id="mouth-group">
                    {/* Zunge */}
                    <path 
                      id="tongue" 
                      d="M 244 286 Q 250 289 256 286 Q 256 297 250 297 Q 244 297 244 286 Z" 
                      fill="#ff7fa3"
                      className={isTickled ? 'blep-active' : ''}
                      style={{ 
                        transform: isTickled ? 'scaleY(1.1) scaleX(1.05)' : 'scaleY(0)', 
                        transformOrigin: '250px 286px', 
                        transition: 'transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)' 
                      }} 
                    />
                    {/* Genähte Mundlinie */}
                    <path id="stitched-mouth" d="M 234 278 Q 242 288 250 278 Q 258 288 266 278" stroke="#1f2937" strokeWidth="3" strokeLinecap="round" fill="none" />
                    <line x1="250" y1="268" x2="250" y2="278" stroke="#1f2937" strokeWidth="3" strokeLinecap="round" />
                  </g>
                  
                  {/* ROUND NOSE */}
                  <ellipse cx="250" cy="265" rx="11" ry="7" fill="#111827" />
                </g>

                {/* INERACTIVE GIANT EYES (Normal state) */}
                <g className={isTickled ? 'hidden' : 'block'}>
                  {/* Left glass eye */}
                  <g className={highPerformance ? '' : 'eye-blink blink-l'}>
                    <circle cx="195" cy="245" r="24" fill="#ffffff" />
                    <circle cx="195" cy="245" r="21" fill="#0c111d" />
                    <g id="pupil-left">
                      <circle cx="195" cy="245" r="18" fill="#04060a" />
                      {/* Interactive glass glare points */}
                      <circle cx="187" cy="236" r="8" fill="#ffffff" />
                      <circle cx="203" cy="253" r="3.5" fill="#ffffff" />
                      <circle cx="201" cy="239" r="1.5" fill="#ffffff" opacity="0.7"/>
                    </g>
                  </g>
                  
                  {/* Right glass eye */}
                  <g className={highPerformance ? '' : 'eye-blink blink-r'}>
                    <circle cx="305" cy="245" r="24" fill="#ffffff" />
                    <circle cx="305" cy="245" r="21" fill="#0c111d" />
                    <g id="pupil-right">
                      <circle cx="305" cy="245" r="18" fill="#04060a" />
                      <circle cx="297" cy="236" r="8" fill="#ffffff" />
                      <circle cx="313" cy="253" r="3.5" fill="#ffffff" />
                      <circle cx="311" cy="239" r="1.5" fill="#ffffff" opacity="0.7"/>
                    </g>
                  </g>
                </g>

                {/* CHEERFUL CLOSED LAUGHING EYES (Activated when belly is tickled) */}
                <g id="happy-eyes" className={isTickled ? 'block' : 'hidden'}>
                  <path d="M 175 250 Q 195 265 215 250" stroke="#111827" strokeWidth="4.5" strokeLinecap="round" fill="none" />
                  <path d="M 285 250 Q 305 265 325 250" stroke="#111827" strokeWidth="4.5" strokeLinecap="round" fill="none" />
                </g>

                {/* ACTIVE EYEBROWS */}
                <path id="eyebrow-left" d="M 175 215 Q 192 210 205 218" stroke="#1a1d24" strokeWidth="3" strokeLinecap="round" fill="none" style={{ transition: 'transform 0.2s ease', transformOrigin: '190px 214px', transform: isTickled ? 'translateY(-3px) rotate(-10deg)' : 'none' }} />
                <path id="eyebrow-right" d="M 325 215 Q 308 210 295 218" stroke="#1a1d24" strokeWidth="3" strokeLinecap="round" fill="none" style={{ transition: 'transform 0.2s ease', transformOrigin: '310px 214px', transform: isTickled ? 'translateY(-3px) rotate(10deg)' : 'none' }} />

                {/* PULSING ROSY BLUSH CHEEKS */}
                <ellipse cx="155" cy="280" rx="15" ry="10" fill="url(#pink-blush)" className={highPerformance ? '' : 'blush-active blush-l'} />
                <ellipse cx="345" cy="280" rx="15" ry="10" fill="url(#pink-blush)" className={highPerformance ? '' : 'blush-active blush-r'} />

                {/* Optional Head Accessories */}
                {accessory === 'glasses' && (
                  <g id="scientist-glasses">
                    <circle cx="195" cy="245" r="28" fill="none" stroke="#6366f1" strokeWidth="5" />
                    <circle cx="195" cy="245" r="28" fill="rgba(99, 102, 241, 0.1)" stroke="none" />
                    <circle cx="305" cy="245" r="28" fill="none" stroke="#6366f1" strokeWidth="5" />
                    <circle cx="305" cy="245" r="28" fill="rgba(99, 102, 241, 0.1)" stroke="none" />
                    <line x1="223" y1="245" x2="277" y2="245" stroke="#6366f1" strokeWidth="5" />
                  </g>
                )}

                {accessory === 'crown' && (
                  <g id="royal-crown" transform="translate(0, -35)">
                    <path d="M 205 160 L 210 120 L 230 142 L 250 115 L 270 142 L 290 120 L 295 160 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="3" />
                    <circle cx="210" cy="120" r="4" fill="#ef4444" />
                    <circle cx="250" cy="115" r="4" fill="#3b82f6" />
                    <circle cx="290" cy="120" r="4" fill="#ef4444" />
                  </g>
                )}

                {accessory === 'hat' && (
                  <g id="wizard-hat" transform="translate(0, -25)">
                    <path d="M 170 165 Q 250 50, 275 30 Q 260 110, 330 165 Z" fill="#4f46e5" stroke="#3730a3" strokeWidth="3" />
                    <ellipse cx="250" cy="165" rx="85" ry="12" fill="#3730a3" />
                    <polygon points="230,110 233,115 239,116 234,120 236,126 230,123 224,126 226,120 221,116 227,115" fill="#f59e0b" />
                  </g>
                )}

                {accessory === 'mustache' && (
                  <g id="classy-mustache" transform="translate(0, 5)">
                    <path d="M 250 273 Q 235 260, 215 275 Q 230 286, 250 277 Q 270 286, 285 275 Q 265 260, 250 273 Z" fill="#1e293b" />
                  </g>
                )}

              </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
