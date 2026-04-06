import { useRef, useMemo, useState, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import OrionModel from './OrionModel'
import TrajectoryPath from './TrajectoryPath'
import type { TelemetryData } from '../services/telemetry'
import type { CameraMode } from '../App'

// ── Earth Component ────────────────────────────
function Earth() {
  const meshRef = useRef<THREE.Mesh>(null)
  const cloudsRef = useRef<THREE.Mesh>(null)
  const [dayMap, setDayMap] = useState<THREE.Texture | null>(null)
  const [cloudMap, setCloudMap] = useState<THREE.Texture | null>(null)

  useEffect(() => {
    const loader = new THREE.TextureLoader()
    loader.load('/earth.jpg', (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = 8
      setDayMap(texture)
    })
    loader.load('/clouds.png', (texture) => {
      setCloudMap(texture)
    })
  }, [])

  useFrame((_, delta) => {
    if (meshRef.current) meshRef.current.rotation.y += delta * 0.05
    if (cloudsRef.current) cloudsRef.current.rotation.y += delta * 0.065
  })

  return (
    <group position={[0, 0, 0]}>
      {/* Earth surface */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[2, 64, 64]} />
        {dayMap ? (
          <meshStandardMaterial
            map={dayMap}
            roughness={0.8}
            metalness={0.1}
          />
        ) : (
          <meshStandardMaterial color="#1a4a7a" roughness={0.7} metalness={0.15} />
        )}
      </mesh>

      {/* Cloud layer */}
      {cloudMap && (
        <mesh ref={cloudsRef}>
          <sphereGeometry args={[2.02, 64, 64]} />
          <meshStandardMaterial
            map={cloudMap}
            transparent
            opacity={0.8}
            depthWrite={false}
            alphaMap={cloudMap}
          />
        </mesh>
      )}

      {/* Atmosphere glow (outer edge) */}
      <mesh>
        <sphereGeometry args={[2.08, 48, 48]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          side={THREE.BackSide}
          uniforms={{
            glowColor: { value: new THREE.Color(0.2, 0.4, 0.8) },
            viewVector: { value: new THREE.Vector3() },
          }}
          vertexShader={`
            varying vec3 vNormal;
            varying vec3 vViewDir;
            void main() {
              vNormal = normalize(normalMatrix * normal);
              vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
              vViewDir = normalize(-mvPos.xyz);
              gl_Position = projectionMatrix * mvPos;
            }
          `}
          fragmentShader={`
            varying vec3 vNormal;
            varying vec3 vViewDir;
            uniform vec3 glowColor;
            void main() {
              float intensity = pow(0.6 - dot(vNormal, vViewDir), 4.0);
              intensity = clamp(intensity, 0.0, 1.0);
              gl_FragColor = vec4(glowColor, intensity * 0.7);
            }
          `}
        />
      </mesh>
    </group>
  )
}

// ── Moon Component ─────────────────────────────
function Moon() {
  const meshRef = useRef<THREE.Mesh>(null)
  const [moonMap, setMoonMap] = useState<THREE.Texture | null>(null)

  useEffect(() => {
    const loader = new THREE.TextureLoader()
    loader.load('/moon.jpg', (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace
      setMoonMap(texture)
    })
  }, [])

  useFrame((_, delta) => {
    if (meshRef.current) meshRef.current.rotation.y += delta * 0.02
  })

  return (
    <group position={[50, 0, 0]}>
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.8, 64, 64]} />
        {moonMap ? (
          <meshStandardMaterial map={moonMap} roughness={0.9} metalness={0.0} />
        ) : (
          <meshStandardMaterial color="#888888" roughness={0.9} metalness={0.0} />
        )}
      </mesh>
    </group>
  )
}

// ── Star Field (SpaceX styling) ───────
function StarField() {
  const starsRef = useRef<THREE.Points>(null)

  const geometry = useMemo(() => {
    const count = 10000
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = 300 + Math.random() * 400
      pos[i3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      pos[i3 + 2] = r * Math.cos(phi)

      // Stark white starfield
      const brightness = 0.5 + Math.random() * 0.5
      col[i3] = brightness
      col[i3 + 1] = brightness
      col[i3 + 2] = brightness
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return geo
  }, [])

  const material = useMemo(() => {
    return new THREE.PointsMaterial({
      size: 0.8,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      sizeAttenuation: true,
      depthWrite: false,
    })
  }, [])

  useFrame((_, delta) => {
    if (starsRef.current) {
      starsRef.current.rotation.y += delta * 0.0005
    }
  })

  return <points ref={starsRef} geometry={geometry} material={material} />
}

// ── Camera Controller ──────────────────────────
function CameraSetup({ 
  cameraMode, 
  telemetry 
}: { 
  cameraMode: CameraMode, 
  telemetry: TelemetryData | null 
}) {
  const { camera } = useThree()
  const controlsRef = useRef<any>(null)
  
  useFrame(() => {
    if (!telemetry) return

    if (cameraMode === 'SPACECRAFT') {
      // High-drama SpaceX POV: Selfie stick angle
      const orionPos = new THREE.Vector3(telemetry.position.x, telemetry.position.y, telemetry.position.z)
      
      // Vector representing direction towards the moon for dramatic framing
      const dirToMoon = new THREE.Vector3(50, 0, 0).sub(orionPos).normalize()
      if(dirToMoon.length() < 0.1) dirToMoon.set(1, 0, 0)
      
      // We want to be slightly in front and off to the right (over the shoulder/solar panel)
      // and looking BACK at the spacecraft, framing the Moon or Earth in the background
      // Actually, if we want to mimic the reference: Looking at the back of Orion, Moon in background
      const camOffset = dirToMoon.clone().multiplyScalar(-1.5).add(new THREE.Vector3(0.5, 0.3, 0.8))
      const targetCamPos = orionPos.clone().add(camOffset)

      camera.position.lerp(targetCamPos, 0.1) // Faster lerp to avoid lag
      
      if (controlsRef.current) {
        // Look directly at Orion's nose/body center, which lets the moon bleed into the background naturally
        const lookTarget = orionPos.clone().add(dirToMoon.multiplyScalar(2))
        controlsRef.current.target.lerp(lookTarget, 0.1)
      }
    } else {
      // TRAJECTORY MODE
      const targetCamPos = new THREE.Vector3(25, 30, 45)
      camera.position.lerp(targetCamPos, 0.05)
      
      if (controlsRef.current) {
        const lookTarget = new THREE.Vector3(25, 0, 0)
        controlsRef.current.target.lerp(lookTarget, 0.05)
      }
    }
  })

  return <OrbitControls 
    ref={controlsRef}
    enableDamping
    dampingFactor={0.05}
    minDistance={1.0} // Ensure camera can never clip inside objects
    maxDistance={300}
    enableRotate={cameraMode === 'TRAJECTORY'}
    enablePan={cameraMode === 'TRAJECTORY'}
  />
}

// ── Main Scene ─────────────────────────────────
interface SpaceSceneProps {
  telemetry: TelemetryData | null
  cameraMode: CameraMode
}

function SceneContent({ telemetry, cameraMode }: SpaceSceneProps) {
  const progress = telemetry
    ? Math.min(telemetry.missionElapsedTime / 864000, 1)
    : 0

  const orionPosition: [number, number, number] = telemetry
    ? [telemetry.position.x, telemetry.position.y, telemetry.position.z]
    : [0, 0, 0]

  return (
    <>
      {/* Background */}
      <color attach="background" args={['#020408']} />

      {/* Camera logic */}
      <CameraSetup cameraMode={cameraMode} telemetry={telemetry} />

      {/* SpaceX Style Stark Lighting: intense directional sun */}
      <ambientLight intensity={0.03} />
      <directionalLight
        position={[100, 20, -50]}
        intensity={4.5}
        color="#ffffff"
      />
      {/* Subtle fill light for spacecraft */}
      <directionalLight
        position={[-40, -20, 50]}
        intensity={0.2}
        color="#8ab4f8"
      />

      {/* Stars */}
      <StarField />

      {/* Earth & Moon */}
      <Earth />
      <Moon />

      {/* Moon Orbit Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[49.9, 50.1, 128]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.03} side={THREE.DoubleSide} />
      </mesh>

      {/* Trajectory Path - Only visible heavily in TRAJECTORY mode */}
      <group visible={cameraMode === 'TRAJECTORY'}>
        <TrajectoryPath currentProgress={progress} />
      </group>

      {/* Orion Spacecraft */}
      <OrionModel position={orionPosition} cameraMode={cameraMode} />

    </>
  )
}

export default function SpaceScene({ telemetry, cameraMode }: SpaceSceneProps) {
  return (
    <Canvas
      camera={{
        position: [25, 30, 45],
        fov: 45,
        near: 0.05,
        far: 1000,
      }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      }}
      style={{ width: '100%', height: '100%' }}
      dpr={[1, 2]} // Better resolution for textures
      onCreated={({ gl }) => {
        // High fidelity color rendering
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.0
      }}
    >
      <SceneContent telemetry={telemetry} cameraMode={cameraMode} />
    </Canvas>
  )
}
