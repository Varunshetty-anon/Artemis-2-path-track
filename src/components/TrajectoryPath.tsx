import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { getTrajectoryPoints } from '../services/telemetry'

interface TrajectoryPathProps {
  currentProgress: number // 0 to 1
}

export default function TrajectoryPath({ currentProgress }: TrajectoryPathProps) {
  const glowRef = useRef<THREE.Mesh>(null)
  const time = useRef(0)

  const { curve, points, colors } = useMemo(() => {
    const trajectoryPoints = getTrajectoryPoints()
    const pts = trajectoryPoints.map(
      (p) => new THREE.Vector3(p.x, p.y, p.z)
    )
    const crv = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5)

    // Generate smooth points along curve
    const smoothPoints = crv.getPoints(600)
    
    // Array of points for React Three Drei Line: [[x, y, z], ...]
    const pointsArray = smoothPoints.map(p => [p.x, p.y, p.z] as [number, number, number])

    // Color gradient array
    const colorArray: [number, number, number][] = []
    
    const earthColor = new THREE.Color('#3b82f6') // Bright blue
    const midColor = new THREE.Color('#8b5cf6')   // Purple mid-way
    const moonColor = new THREE.Color('#facc15')  // Yellow near moon

    for (let i = 0; i < pointsArray.length; i++) {
      const t = i / (pointsArray.length - 1)
      let color = new THREE.Color()

      if (t < 0.45) {
        color.lerpColors(earthColor, midColor, t / 0.45)
      } else if (t < 0.55) {
        color.lerpColors(midColor, moonColor, (t - 0.45) / 0.1)
      } else {
        color.lerpColors(moonColor, earthColor, (t - 0.55) / 0.45)
      }

      // Dim future path, brighten past path
      const brightness = t <= currentProgress ? 1.0 : 0.2
      colorArray.push([
        color.r * brightness,
        color.g * brightness,
        color.b * brightness
      ])
    }

    return { curve: crv, points: pointsArray, colors: colorArray }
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
      const scale = 0.4 + Math.sin(time.current * 4) * 0.1
      glowRef.current.scale.setScalar(scale)
    }
  })

  return (
    <group>
      {/* Thick glowing active Line */}
      <Line
        points={points}
        vertexColors={colors}
        color="white"
        lineWidth={3}
        transparent
        opacity={0.9}
      />
      
      {/* Glow sphere at current position */}
      <mesh ref={glowRef} position={currentPos}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshBasicMaterial
          color="#3b82f6"
          transparent
          opacity={0.4}
        />
      </mesh>

      {/* Bright core at current position */}
      <mesh position={currentPos}>
        <sphereGeometry args={[0.15, 12, 12]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  )
}
