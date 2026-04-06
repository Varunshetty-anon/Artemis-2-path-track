import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export default function OrionModel({ position = [0, 0, 0] as [number, number, number] }) {
  const groupRef = useRef<THREE.Group>(null)
  const engineGlowRef = useRef<THREE.PointLight>(null)
  const time = useRef(0)

  // Materials
  const materials = useMemo(() => ({
    capsuleBody: new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.75, 0.75, 0.78),
      metalness: 0.7,
      roughness: 0.3,
    }),
    capsuleHeatShield: new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.2, 0.18, 0.15),
      metalness: 0.3,
      roughness: 0.8,
    }),
    serviceModule: new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.5, 0.52, 0.55),
      metalness: 0.6,
      roughness: 0.4,
    }),
    solarPanel: new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.1, 0.15, 0.35),
      metalness: 0.8,
      roughness: 0.2,
      side: THREE.DoubleSide,
    }),
    solarPanelFrame: new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.6, 0.6, 0.62),
      metalness: 0.7,
      roughness: 0.3,
    }),
    engineBell: new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.3, 0.28, 0.25),
      metalness: 0.9,
      roughness: 0.2,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.85, 0.7, 0.25),
      metalness: 0.9,
      roughness: 0.15,
    }),
  }), [])

  useFrame((_, delta) => {
    if (groupRef.current) {
      time.current += delta
      // Gentle rotation
      groupRef.current.rotation.y += delta * 0.15
      // Subtle wobble
      groupRef.current.rotation.x = Math.sin(time.current * 0.3) * 0.02
      groupRef.current.rotation.z = Math.cos(time.current * 0.25) * 0.015
    }
    if (engineGlowRef.current) {
      engineGlowRef.current.intensity = 0.3 + Math.sin(time.current * 3) * 0.1
    }
  })

  return (
    <group ref={groupRef} position={position} scale={0.12}>
      {/* Crew Module - Conical capsule */}
      <mesh position={[0, 1.2, 0]} material={materials.capsuleBody}>
        <coneGeometry args={[0.6, 1.2, 16]} />
      </mesh>

      {/* Crew module top */}
      <mesh position={[0, 1.9, 0]} material={materials.capsuleBody}>
        <sphereGeometry args={[0.25, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>

      {/* Docking adapter */}
      <mesh position={[0, 2.1, 0]} material={materials.serviceModule}>
        <cylinderGeometry args={[0.12, 0.15, 0.3, 12]} />
      </mesh>

      {/* Heat shield (bottom of capsule) */}
      <mesh position={[0, 0.55, 0]} material={materials.capsuleHeatShield}>
        <cylinderGeometry args={[0.62, 0.62, 0.1, 16]} />
      </mesh>

      {/* Spacecraft Adapter */}
      <mesh position={[0, 0.3, 0]} material={materials.serviceModule}>
        <cylinderGeometry args={[0.58, 0.7, 0.4, 16]} />
      </mesh>

      {/* European Service Module (ESM) - main cylinder */}
      <mesh position={[0, -0.6, 0]} material={materials.serviceModule}>
        <cylinderGeometry args={[0.7, 0.7, 1.5, 16]} />
      </mesh>

      {/* Gold foil wrapping on ESM */}
      <mesh position={[0, -0.3, 0]} material={materials.gold}>
        <cylinderGeometry args={[0.72, 0.72, 0.6, 16, 1, true]} />
      </mesh>

      {/* Engine bell */}
      <mesh position={[0, -1.6, 0]} rotation={[Math.PI, 0, 0]} material={materials.engineBell}>
        <coneGeometry args={[0.35, 0.5, 12, 1, true]} />
      </mesh>

      {/* Engine nozzle inner */}
      <mesh position={[0, -1.55, 0]} material={materials.engineBell}>
        <cylinderGeometry args={[0.15, 0.15, 0.2, 8]} />
      </mesh>

      {/* Solar Arrays - 4 panels in X configuration */}
      {[0, 1, 2, 3].map((i) => {
        const angle = (i / 4) * Math.PI * 2
        const armLength = 2.5
        const armX = Math.cos(angle) * 0.7
        const armZ = Math.sin(angle) * 0.7
        const panelX = Math.cos(angle) * (0.7 + armLength / 2)
        const panelZ = Math.sin(angle) * (0.7 + armLength / 2)
        return (
          <group key={i} position={[0, -0.4, 0]}>
            {/* Solar panel arm */}
            <mesh
              position={[armX + Math.cos(angle) * armLength / 2, 0, armZ + Math.sin(angle) * armLength / 2]}
              rotation={[0, -angle, 0]}
              material={materials.solarPanelFrame}
            >
              <boxGeometry args={[armLength, 0.03, 0.04]} />
            </mesh>

            {/* Solar panel surface */}
            <mesh
              position={[panelX, 0, panelZ]}
              rotation={[0, -angle, 0]}
              material={materials.solarPanel}
            >
              <boxGeometry args={[armLength * 0.9, 0.02, 0.8]} />
            </mesh>

            {/* Panel support strut */}
            <mesh
              position={[panelX, 0, panelZ]}
              rotation={[0, -angle, 0]}
              material={materials.solarPanelFrame}
            >
              <boxGeometry args={[armLength * 0.9, 0.025, 0.03]} />
            </mesh>
          </group>
        )
      })}

      {/* RCS thrusters (small bumps) */}
      {[0, 1, 2, 3].map((i) => {
        const angle = (i / 4) * Math.PI * 2 + Math.PI / 4
        return (
          <mesh
            key={`rcs-${i}`}
            position={[
              Math.cos(angle) * 0.72,
              -0.8,
              Math.sin(angle) * 0.72,
            ]}
            material={materials.serviceModule}
          >
            <boxGeometry args={[0.08, 0.12, 0.08]} />
          </mesh>
        )
      })}

      {/* Engine glow */}
      <pointLight
        ref={engineGlowRef}
        position={[0, -1.9, 0]}
        color="#4488ff"
        intensity={0.3}
        distance={3}
        decay={2}
      />
    </group>
  )
}
