import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { CameraMode } from '../App'

export default function OrionModel({ 
  position = [0, 0, 0] as [number, number, number],
  cameraMode
}: { 
  position?: [number, number, number],
  cameraMode?: CameraMode 
}) {
  const groupRef = useRef<THREE.Group>(null)
  const engineGlowRef = useRef<THREE.PointLight>(null)
  const time = useRef(0)

  // Realistic Materials
  const materials = useMemo(() => ({
    capsuleBackshell: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0a0a0c'), // Black thermal tiles
      metalness: 0.1,
      roughness: 0.8,
    }),
    capsuleHull: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#eaeaea'), // White hull
      metalness: 0.3,
      roughness: 0.4,
    }),
    serviceModuleHull: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#dcdcdc'),
      metalness: 0.5,
      roughness: 0.5,
    }),
    solarPanelMain: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#05081c'), // Dark blue/black panels
      metalness: 0.9,
      roughness: 0.1,
      side: THREE.DoubleSide,
    }),
    solarPanelGrid: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#223344'),
      metalness: 0.8,
      roughness: 0.4,
    }),
    goldFoil: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d4af37'),
      metalness: 1.0,
      roughness: 0.3,
    }),
    engineBellOuter: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2c3038'),
      metalness: 0.8,
      roughness: 0.4,
    }),
    engineBellInner: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#111111'),
      metalness: 0.2,
      roughness: 0.9,
    }),
  }), [])

  useFrame((_, delta) => {
    if (groupRef.current) {
      time.current += delta
      
      // In spacecraft mode, lock orientation relative to camera. 
      // In trajectory mode, rotate gently.
      if (cameraMode === 'TRAJECTORY') {
        groupRef.current.rotation.y += delta * 0.1
        groupRef.current.rotation.x = Math.sin(time.current * 0.5) * 0.05
        groupRef.current.rotation.z = Math.cos(time.current * 0.3) * 0.03
      } else {
        // Spacecraft mode: locked orientation facing +X (towards moon)
        groupRef.current.rotation.set(Math.PI/2, Math.PI/2, 0)
      }
    }
    
    // Engine glow
    if (engineGlowRef.current) {
      engineGlowRef.current.intensity = 1.0 + Math.sin(time.current * 10) * 0.2
    }
  })

  // Hyper-detailed model scale
  const baseScale = cameraMode === 'SPACECRAFT' ? 0.3 : 0.12

  return (
    <group ref={groupRef} position={position} scale={baseScale}>
      
      {/* --- CREW MODULE (Capsule) --- */}
      <group position={[0, 1.2, 0]}>
        {/* Bottom heat shield wrapper */}
        <mesh position={[0, -0.6, 0]} material={materials.capsuleBackshell}>
          <cylinderGeometry args={[0.7, 0.7, 0.1, 32]} />
        </mesh>
        
        {/* Main Cone */}
        <mesh position={[0, -0.05, 0]} material={materials.capsuleHull}>
          <cylinderGeometry args={[0.3, 0.7, 1.0, 32]} />
        </mesh>

        {/* Top Docking/Parachute Bay */}
        <mesh position={[0, 0.5, 0]} material={materials.capsuleBackshell}>
          <cylinderGeometry args={[0.3, 0.3, 0.2, 32]} />
        </mesh>

        <mesh position={[0, 0.65, 0]} material={materials.serviceModuleHull}>
          <cylinderGeometry args={[0.15, 0.25, 0.2, 16]} />
        </mesh>
      </group>

      {/* --- SERVICE MODULE ADAPTER --- */}
      <group position={[0, 0.4, 0]}>
        <mesh material={materials.capsuleHull}>
          <cylinderGeometry args={[0.7, 0.72, 0.4, 32]} />
        </mesh>
      </group>

      {/* --- EUROPEAN SERVICE MODULE (ESM) --- */}
      <group position={[0, -0.6, 0]}>
        {/* Main cylinder */}
        <mesh material={materials.serviceModuleHull}>
          <cylinderGeometry args={[0.72, 0.72, 1.6, 32]} />
        </mesh>

        {/* Ribbing/Details on ESM */}
        {[...Array(6)].map((_, i) => (
          <mesh key={`rib-${i}`} position={[0, 0.6 - i * 0.25, 0]} material={materials.capsuleHull}>
            <torusGeometry args={[0.725, 0.015, 8, 32]} />
          </mesh>
        ))}

        {/* Gold Foil base */}
        <mesh position={[0, -0.6, 0]} material={materials.goldFoil}>
          <cylinderGeometry args={[0.73, 0.73, 0.4, 32]} />
        </mesh>
      </group>

      {/* --- MAIN ENGINE (OMS) --- */}
      <group position={[0, -1.6, 0]}>
        {/* Engine Bell */}
        <mesh position={[0, 0, 0]} rotation={[Math.PI, 0, 0]} material={materials.engineBellOuter}>
          <cylinderGeometry args={[0.35, 0.1, 0.8, 32, 1, true]} />
        </mesh>
        <mesh position={[0, 0.01, 0]} rotation={[Math.PI, 0, 0]} material={materials.engineBellInner}>
          <cylinderGeometry args={[0.34, 0.09, 0.8, 32, 1, true]} />
        </mesh>
        
        {/* Engine Mount */}
        <mesh position={[0, 0.45, 0]} material={materials.serviceModuleHull}>
          <cylinderGeometry args={[0.1, 0.2, 0.2, 16]} />
        </mesh>

        {/* Engine glow */}
        <pointLight
          ref={engineGlowRef}
          position={[0, -0.2, 0]}
          color="#ff7700"
          intensity={0.0} // Will only activate logic if needed, actually let's keep it visible
          distance={4}
          decay={2}
        />
        
        {/* Fake exhaust plume core */}
        <mesh position={[0, -0.4, 0]}>
          <sphereGeometry args={[0.2, 16, 16]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.6} />
        </mesh>
        <mesh position={[0, -0.6, 0]}>
          <sphereGeometry args={[0.3, 16, 16]} />
          <meshBasicMaterial color="#ffbb44" transparent opacity={0.2} />
        </mesh>
      </group>

      {/* --- SOLAR ARRAYS (X-Wing Configuration) --- */}
      {[0, 1, 2, 3].map((i) => {
        const offsetAngle = Math.PI / 4 // 45 deg offset
        const angle = (i * Math.PI / 2) + offsetAngle
        const armLength = 1.0
        const panelLength = 3.5
        const panelWidth = 0.8
        
        // Tilt the panels slightly backwards just like Artemis Orion
        const panelTilt = -0.15 

        return (
          <group key={`solar-${i}`} position={[0, -0.5, 0]} rotation={[0, angle, 0]}>
            {/* Deployment Arm */}
            <mesh position={[0.72 + armLength/2, 0, 0]} material={materials.capsuleHull}>
              <boxGeometry args={[armLength, 0.05, 0.05]} />
            </mesh>
            
            {/* The Solar Panel Group */}
            <group position={[0.72 + armLength + panelLength/2, 0, 0]} rotation={[0, 0, panelTilt]}>
              {/* Back structural panel */}
              <mesh material={materials.serviceModuleHull}>
                <boxGeometry args={[panelLength, 0.02, panelWidth]} />
              </mesh>
              
              {/* Front solar cells */}
              <mesh position={[0, 0.015, 0]} material={materials.solarPanelMain}>
                <boxGeometry args={[panelLength * 0.98, 0.01, panelWidth * 0.95]} />
              </mesh>
              
              {/* Grid lines to make it look like individual cells */}
              {[...Array(8)].map((_, seg) => (
                <mesh key={`grid-x-${seg}`} position={[-panelLength/2 + (seg+1)*(panelLength/9), 0.02, 0]} material={materials.solarPanelGrid}>
                  <boxGeometry args={[0.01, 0.005, panelWidth * 0.95]} />
                </mesh>
              ))}
            </group>
          </group>
        )
      })}
    </group>
  )
}
