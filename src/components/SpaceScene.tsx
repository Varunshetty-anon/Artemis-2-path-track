import { useRef, useMemo, useState, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import OrionModel from './OrionModel'
import TrajectoryPath from './TrajectoryPath'
import type { TelemetryData } from '../services/telemetry'

// ── Earth Component ────────────────────────────
function Earth() {
  const meshRef = useRef<THREE.Mesh>(null)
  const cloudsRef = useRef<THREE.Mesh>(null)
  const [dayMap, setDayMap] = useState<THREE.Texture | null>(null)

  useEffect(() => {
    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin('anonymous')
    loader.load(
      'https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg',
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace
        texture.anisotropy = 4
        setDayMap(texture)
      },
      undefined,
      () => { /* fallback color will render */ }
    )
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
            roughness={0.75}
            metalness={0.05}
          />
        ) : (
          <meshStandardMaterial color="#1a4a7a" roughness={0.7} metalness={0.15} />
        )}
      </mesh>

      {/* Cloud layer */}
      <mesh ref={cloudsRef}>
        <sphereGeometry args={[2.03, 40, 40]} />
        <meshStandardMaterial
          color="#ffffff"
          transparent
          opacity={0.06}
          depthWrite={false}
        />
      </mesh>

      {/* Atmosphere glow (inner rim) */}
      <mesh>
        <sphereGeometry args={[2.12, 48, 48]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          side={THREE.BackSide}
          uniforms={{
            glowColor: { value: new THREE.Color(0.25, 0.5, 1.0) },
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
              float intensity = pow(0.65 - dot(vNormal, vViewDir), 3.5);
              intensity = clamp(intensity, 0.0, 1.0);
              gl_FragColor = vec4(glowColor, intensity * 0.6);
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
    loader.setCrossOrigin('anonymous')
    // Use a reliable CDN for moon texture
    loader.load(
      'https://unpkg.com/three-globe/example/img/lunar-surface.jpg',
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace
        setMoonMap(texture)
      },
      undefined,
      () => { /* fallback color */ }
    )
  }, [])

  useFrame((_, delta) => {
    if (meshRef.current) meshRef.current.rotation.y += delta * 0.02
  })

  return (
    <group position={[50, 0, 0]}>
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.8, 32, 32]} />
        {moonMap ? (
          <meshStandardMaterial map={moonMap} roughness={0.95} metalness={0.02} />
        ) : (
          <meshStandardMaterial color="#999999" roughness={0.95} metalness={0.02} />
        )}
      </mesh>
      {/* Subtle moon glow */}
      <mesh>
        <sphereGeometry args={[0.95, 24, 24]} />
        <meshBasicMaterial color="#aaaacc" transparent opacity={0.03} side={THREE.BackSide} />
      </mesh>
    </group>
  )
}

// ── Star Field (procedural, lightweight) ───────
function StarField() {
  const starsRef = useRef<THREE.Points>(null)

  const geometry = useMemo(() => {
    const count = 15000
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = 200 + Math.random() * 300
      pos[i3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      pos[i3 + 2] = r * Math.cos(phi)

      const brightness = 0.35 + Math.random() * 0.65
      const temp = Math.random()
      if (temp < 0.15) {
        col[i3] = brightness * 0.8
        col[i3 + 1] = brightness * 0.85
        col[i3 + 2] = brightness
      } else if (temp < 0.25) {
        col[i3] = brightness
        col[i3 + 1] = brightness * 0.85
        col[i3 + 2] = brightness * 0.5
      } else {
        col[i3] = brightness * 0.95
        col[i3 + 1] = brightness * 0.95
        col[i3 + 2] = brightness
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return geo
  }, [])

  const material = useMemo(() => {
    return new THREE.PointsMaterial({
      size: 0.4,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
      depthWrite: false,
    })
  }, [])

  useFrame((_, delta) => {
    if (starsRef.current) {
      starsRef.current.rotation.y += delta * 0.001
    }
  })

  return <points ref={starsRef} geometry={geometry} material={material} />
}

// ── Label Component ────────────────────────────
function Label({ position, text, size = 3 }: { position: [number, number, number]; text: string; size?: number }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 64
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, 256, 64)
    ctx.font = '500 22px "Geist Sans", Inter, system-ui, sans-serif'
    ctx.fillStyle = 'rgba(180, 195, 215, 0.55)'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 128, 32)
    const tex = new THREE.CanvasTexture(canvas)
    tex.needsUpdate = true
    return tex
  }, [text])

  return (
    <sprite position={position} scale={[size, size * 0.25, 1]}>
      <spriteMaterial map={texture} transparent depthWrite={false} />
    </sprite>
  )
}

// ── Camera Controller ──────────────────────────
function CameraSetup({ targetPosition }: { targetPosition: [number, number, number] }) {
  const { camera } = useThree()
  const initialized = useRef(false)

  useEffect(() => {
    if (!initialized.current) {
      // Set initial camera to show the scene well
      camera.position.set(20, 15, 35)
      camera.lookAt(targetPosition[0] * 0.5, targetPosition[1] * 0.5, targetPosition[2] * 0.5)
      initialized.current = true
    }
  }, [camera, targetPosition])

  return null
}

// ── Main Scene ─────────────────────────────────
interface SpaceSceneProps {
  telemetry: TelemetryData | null
}

function SceneContent({ telemetry }: SpaceSceneProps) {
  const progress = telemetry
    ? Math.min(telemetry.missionElapsedTime / 864000, 1)
    : 0

  const orionPosition: [number, number, number] = telemetry
    ? [telemetry.position.x, telemetry.position.y, telemetry.position.z]
    : [0, 0, 0]

  // Compute midpoint for orbit controls target
  const lookTarget = useMemo((): [number, number, number] => {
    if (!telemetry) return [0, 0, 0]
    return [
      telemetry.position.x * 0.3,
      telemetry.position.y * 0.3,
      telemetry.position.z * 0.3,
    ]
  }, [telemetry])

  return (
    <>
      {/* Background */}
      <color attach="background" args={['#050810']} />
      <fog attach="fog" args={['#050810', 150, 500]} />

      {/* Camera setup */}
      <CameraSetup targetPosition={orionPosition} />

      {/* Lighting */}
      <ambientLight intensity={0.15} />
      <directionalLight
        position={[80, 40, 60]}
        intensity={2.2}
        color="#fff8ee"
      />
      <directionalLight
        position={[-40, -20, -40]}
        intensity={0.15}
        color="#334466"
      />
      <hemisphereLight
        color="#223355"
        groundColor="#0a0a14"
        intensity={0.1}
      />

      {/* Stars */}
      <StarField />

      {/* Earth */}
      <Earth />
      <Label position={[0, -3.2, 0]} text="EARTH" size={3.5} />

      {/* Moon */}
      <Moon />
      <Label position={[50, -2, 0]} text="MOON" size={2} />

      {/* Moon Orbit Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[49.8, 50.2, 128]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.05} side={THREE.DoubleSide} />
      </mesh>

      {/* Trajectory Path */}
      <TrajectoryPath currentProgress={progress} />

      {/* Orion Spacecraft */}
      <OrionModel position={orionPosition} />
      <Label 
        position={[orionPosition[0], orionPosition[1] - 1.5, orionPosition[2]]} 
        text="ORION" 
        size={2} 
      />

      {/* Orbit Controls */}
      <OrbitControls
        enableDamping
        dampingFactor={0.06}
        minDistance={3}
        maxDistance={200}
        enablePan
        panSpeed={0.4}
        rotateSpeed={0.4}
        zoomSpeed={0.7}
        target={lookTarget}
      />
    </>
  )
}

export default function SpaceScene({ telemetry }: SpaceSceneProps) {
  return (
    <Canvas
      camera={{
        position: [20, 15, 35],
        fov: 50,
        near: 0.1,
        far: 800,
      }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      }}
      style={{ width: '100%', height: '100%' }}
      dpr={[1, 1.5]}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.1
      }}
    >
      <SceneContent telemetry={telemetry} />
    </Canvas>
  )
}
