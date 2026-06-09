import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, PresentationControls } from '@react-three/drei';
import * as THREE from 'three';

export default function RicoMascot() {
    const group = useRef<THREE.Group>(null);
    
    useFrame((state) => {
        if(group.current) {
            group.current.rotation.y = Math.sin(state.clock.elapsedTime / 2) * 0.1;
        }
    });

    return (
        <PresentationControls global snap zoom={0.8} rotation={[0, 0, 0]} polar={[-0.1, 0.1]} azimuth={[-0.2, 0.2]}>
            <group ref={group}>
                <Float speed={2} rotationIntensity={0.2} floatIntensity={0.2}>
                    {/* Body - Angular */}
                    <mesh position={[0, -0.6, 0]}>
                        <boxGeometry args={[0.8, 1.0, 0.8]} />
                        <meshStandardMaterial color="#888" />
                    </mesh>
                    
                    {/* Head - Angular, smaller */}
                    <mesh position={[0, 0.3, 0]}>
                        <boxGeometry args={[0.4, 0.4, 0.4]} />
                        <meshStandardMaterial color="#888" />
                    </mesh>

                    {/* White Ears */}
                    <mesh position={[0.15, 0.6, 0]}>
                        <coneGeometry args={[0.1, 0.2, 4]} />
                        <meshStandardMaterial color="#fff" />
                    </mesh>
                    <mesh position={[-0.15, 0.6, 0]}>
                        <coneGeometry args={[0.1, 0.2, 4]} />
                        <meshStandardMaterial color="#fff" />
                    </mesh>

                    {/* Blue Paws */}
                    <mesh position={[0.45, -0.6, 0]}>
                        <boxGeometry args={[0.2, 0.2, 0.2]} />
                        <meshStandardMaterial color="#3b82f6" />
                    </mesh>
                    <mesh position={[-0.45, -0.6, 0]}>
                        <boxGeometry args={[0.2, 0.2, 0.2]} />
                        <meshStandardMaterial color="#3b82f6" />
                    </mesh>

                    {/* Striped Blue/White Tail - Angular blocks */}
                    <group position={[0, -0.6, -0.5]}>
                        <mesh position={[0, 0, 0]}>
                            <boxGeometry args={[0.2, 0.2, 0.4]} />
                            <meshStandardMaterial color="#fff" />
                        </mesh>
                        <mesh position={[0, 0, 0.3]}>
                            <boxGeometry args={[0.2, 0.2, 0.2]} />
                            <meshStandardMaterial color="#3b82f6" />
                        </mesh>
                    </group>

                    {/* Eyes */}
                    <mesh position={[0.1, 0.35, 0.25]}>
                        <boxGeometry args={[0.08, 0.08, 0.08]} />
                        <meshStandardMaterial color="#000" />
                    </mesh>
                    <mesh position={[-0.1, 0.35, 0.25]}>
                        <boxGeometry args={[0.08, 0.08, 0.08]} />
                        <meshStandardMaterial color="#000" />
                    </mesh>
                </Float>
            </group>
        </PresentationControls>
    );
}
