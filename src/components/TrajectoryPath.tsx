import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getTrajectoryPoints } from '../services/telemetry'

interface TrajectoryPathProps {
  currentProgress: number // 0 to 1
}

export default function TrajectoryPath({ currentProgress }: TrajectoryPathProps) {
  const glowRef = useRef<THREE.Mesh>(null)
  const time = useRef(0)

  const { curve, lineObj } = useMemo(() => {
    const trajectoryPoints = getTrajectoryPoints()
    const pts = trajectoryPoints.map(
      (p) => new THREE.Vector3(p.x, p.y, p.z)
    )
    const crv = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5)

    // Generate smooth points along curve
    const smoothPoints = crv.getPoints(600)

    // Color gradient along path
    const colorArray: number[] = []
    for (let i = 0; i < smoothPoints.length; i++) {
      const t = i / (smoothPoints.length - 1)
      const earthColor = new THREE.Color(0.2, 0.45, 0.85)
      const midColor = new THREE.Color(0.7, 0.75, 0.82)
      const moonColor = new THREE.Color(0.5, 0.55, 0.6)

      let color: THREE.Color
      if (t < 0.45) {
        color = earthColor.clone().lerp(midColor, t / 0.45)
      } else if (t < 0.55) {
        color = midColor.clone().lerp(moonColor, (t - 0.45) / 0.1)
      } else {
        color = moonColor.clone().lerp(earthColor, (t - 0.55) / 0.45)
      }

      // Dim future path, brighten past path
      const brightness = t <= currentProgress ? 1.0 : 0.2
      colorArray.push(
        color.r * brightness,
        color.g * brightness,
        color.b * brightness
      )
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(smoothPoints)
    geometry.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(colorArray, 3)
    )

    const material = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.7,
    })

    const line = new THREE.Line(geometry, material)
    return { curve: crv, lineObj: line }
  }, [currentProgress])

  const currentPos = useMemo(() => {
    return curve.getPoint(Math.min(Math.max(currentProgress, 0), 0.999))
  }, [curve, currentProgress])

  // Animated glow at current position
  useFrame((_, delta) => {
    time.current += delta
    if (glowRef.current) {
      const pos = curve.getPoint(Math.min(Math.max(currentProgress, 0), 0.999))
      glowRef.current.position.copy(pos)
      const scale = 0.15 + Math.sin(time.current * 3) * 0.05
      glowRef.current.scale.setScalar(scale)
    }
  })

  return (
    <group>
      {/* Trajectory line */}
      <primitive object={lineObj} />

      {/* Glow sphere at current position */}
      <mesh ref={glowRef} position={currentPos}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshBasicMaterial
          color="#5588dd"
          transparent
          opacity={0.3}
        />
      </mesh>

      {/* Smaller bright core at current position */}
      <mesh position={currentPos}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshBasicMaterial color="#aaccff" />
      </mesh>
    </group>
  )
}
