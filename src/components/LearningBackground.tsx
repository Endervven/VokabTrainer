import { Canvas } from '@react-three/fiber';
import { Float, Points, PointMaterial } from '@react-three/drei';
import { inSphere } from 'maath/random';
import { useState, useRef } from 'react';

function ParticleCloud() {
    const ref = useRef<any>(null);
    const [sphere] = useState(() => inSphere(new Float32Array(5000), { radius: 1.5 }) as Float32Array);
    return (
        <group rotation={[0, 0, Math.PI / 4]}>
            <Points ref={ref} positions={sphere} stride={3} frustumCulled={false}>
                <PointMaterial transparent color="#4f46e5" size={0.005} sizeAttenuation={true} depthWrite={false} />
            </Points>
        </group>
    );
}

export default function LearningBackground() {
    return (
        <div className="absolute inset-0 -z-0">
            <Canvas camera={{ position: [0, 0, 1] }}>
                <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
                    <ParticleCloud />
                </Float>
            </Canvas>
        </div>
    );
}
