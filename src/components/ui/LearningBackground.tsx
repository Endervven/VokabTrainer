import { useEffect, useState } from 'react';

export default function LearningBackground() {
    const [particles, setParticles] = useState<{ id: number; x: number; y: number; size: number; delay: number; duration: number }[]>([]);
    const [highPerformance, setHighPerformance] = useState(() => localStorage.getItem('high_performance_mode') === 'true');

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

    useEffect(() => {
        if (highPerformance) {
            setParticles([]);
            return;
        }

        // Generate stable particles on client-side mount
        const list = Array.from({ length: 40 }).map((_, i) => ({
            id: i,
            x: Math.random() * 100,
            y: Math.random() * 100,
            size: Math.random() * 4 + 2,
            delay: Math.random() * -25,
            duration: Math.random() * 12 + 12,
        }));
        setParticles(list);
    }, [highPerformance]);

    if (highPerformance) {
        return null;
    }

    return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10 rounded-3xl opacity-40 dark:opacity-60">
            <style>{`
                @keyframes float-up {
                    0% {
                        transform: translateY(110%) translateX(0);
                        opacity: 0;
                    }
                    15% {
                        opacity: 0.6;
                    }
                    85% {
                        opacity: 0.6;
                    }
                    100% {
                        transform: translateY(-10%) translateX(20px);
                        opacity: 0;
                    }
                }
            `}</style>
            {particles.map((p) => (
                <div
                    key={p.id}
                    className="absolute rounded-full bg-indigo-500/20 dark:bg-indigo-400/35"
                    style={{
                        left: `${p.x}%`,
                        bottom: `0%`,
                        width: `${p.size}px`,
                        height: `${p.size}px`,
                        animation: `float-up ${p.duration}s infinite linear`,
                        animationDelay: `${p.delay}s`,
                    }}
                />
            ))}
        </div>
    );
}
