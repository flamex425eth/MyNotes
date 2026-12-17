'use client'

import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, OrbitControls, useCursor } from '@react-three/drei'

type HoverablePart = 'cpu'

type MotherboardSceneProps = {
  onHoverPart?: (part: HoverablePart | null) => void
  onSelectPart?: (part: HoverablePart) => void
}

const BOARD_COLOR = '#e6f4ea'
const FRAME_COLOR = '#d7dde3'
const METAL_COLOR = '#cbd5e1'
const SLOT_COLOR = '#f8fafc'
const DARK_METAL = '#94a3b8'
const ACCENT = '#38bdf8'

const RAM_X_POSITIONS = [3.2, 3.75, 4.3, 4.85]
const PCIE_Z_POSITIONS = [2.1, 2.7, 3.3]
const CAP_POSITIONS: [number, number][] = [
  [-1.35, -1.35],
  [-1.35, 1.35],
  [1.35, -1.35],
  [1.35, 1.35],
  [0, -1.5],
  [-1.5, 0],
]

// Процедурная материнская плата из примитивов (без внешних 3D-моделей)
export default function MotherboardScene({ onHoverPart, onSelectPart }: MotherboardSceneProps) {
  const [cpuHovered, setCpuHovered] = useState(false)
  const [ramHovered, setRamHovered] = useState(false)
  const [chipsetHovered, setChipsetHovered] = useState(false)
  useCursor(cpuHovered)

  return (
    <Canvas camera={{ position: [8.5, 6.5, 9.5], fov: 42 }} dpr={[1, 2]}>
      <ambientLight intensity={0.75} />
      <directionalLight position={[6, 10, 5]} intensity={1.1} />
      <directionalLight position={[-6, 4, -6]} intensity={0.35} />

      {/* Основа платы */}
      <mesh>
        <boxGeometry args={[10, 0.2, 7]} />
        <meshStandardMaterial color={BOARD_COLOR} roughness={0.85} metalness={0.05} />
      </mesh>

      {/* Сокет + CPU (hover подсветка, клик — выбор раздела) */}
      <group position={[0, 0.1, 0]}>
        <mesh position={[0, 0.06, 0]}>
          <boxGeometry args={[1.8, 0.12, 1.8]} />
          <meshStandardMaterial color={FRAME_COLOR} roughness={0.6} />
        </mesh>

        <group
          onPointerOver={(event) => {
            event.stopPropagation()
            setCpuHovered(true)
            onHoverPart?.('cpu')
          }}
          onPointerOut={() => {
            setCpuHovered(false)
            onHoverPart?.(null)
          }}
          onClick={(event) => {
            event.stopPropagation()
            onSelectPart?.('cpu')
          }}
        >
          <mesh position={[0, 0.16, 0]}>
            <boxGeometry args={[1.5, 0.16, 1.5]} />
            <meshStandardMaterial
              color={METAL_COLOR}
              metalness={0.55}
              roughness={0.35}
              emissive={cpuHovered ? ACCENT : '#000000'}
              emissiveIntensity={cpuHovered ? 0.45 : 0}
            />
          </mesh>
          <mesh position={[0, 0.25, 0]}>
            <boxGeometry args={[0.9, 0.02, 0.9]} />
            <meshStandardMaterial color={DARK_METAL} metalness={0.3} roughness={0.5} />
          </mesh>
        </group>
      </group>

      {/* 4 слота RAM справа (hover подсветка) */}
      <group
        onPointerOver={(event) => {
          event.stopPropagation()
          setRamHovered(true)
        }}
        onPointerOut={() => setRamHovered(false)}
      >
        {RAM_X_POSITIONS.map((x) => (
          <mesh key={x} position={[x, 0.175, 0]}>
            <boxGeometry args={[0.2, 0.15, 3]} />
            <meshStandardMaterial
              color={SLOT_COLOR}
              roughness={0.5}
              emissive={ramHovered ? ACCENT : '#000000'}
              emissiveIntensity={ramHovered ? 0.25 : 0}
            />
          </mesh>
        ))}
      </group>

      {/* Чипсет (hover подсветка) */}
      <group
        onPointerOver={(event) => {
          event.stopPropagation()
          setChipsetHovered(true)
        }}
        onPointerOut={() => setChipsetHovered(false)}
      >
        <mesh position={[2.6, 0.16, 2.3]}>
          <boxGeometry args={[1, 0.12, 1]} />
          <meshStandardMaterial
            color="#e2e8f0"
            roughness={0.55}
            emissive={chipsetHovered ? ACCENT : '#000000'}
            emissiveIntensity={chipsetHovered ? 0.25 : 0}
          />
        </mesh>
      </group>

      {/* Слоты PCIe внизу */}
      {PCIE_Z_POSITIONS.map((z) => (
        <mesh key={z} position={[-1.8, 0.16, z]}>
          <boxGeometry args={[3, 0.12, 0.3]} />
          <meshStandardMaterial color={SLOT_COLOR} roughness={0.55} />
        </mesh>
      ))}

      {/* Конденсаторы вокруг сокета */}
      {CAP_POSITIONS.map(([x, z], index) => (
        <mesh key={`${x}-${z}`} position={[x, 0.24, z]}>
          <cylinderGeometry args={[0.09, 0.09, 0.28, 16]} />
          <meshStandardMaterial
            color={index % 2 === 0 ? METAL_COLOR : DARK_METAL}
            metalness={0.35}
            roughness={0.45}
          />
        </mesh>
      ))}

      {/* Радиаторы VRM слева и сверху от CPU */}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={`vrm-left-${i}`} position={[-2.7 + i * 0.22, 0.25, 0]}>
          <boxGeometry args={[0.16, 0.3, 0.6]} />
          <meshStandardMaterial color={FRAME_COLOR} metalness={0.45} roughness={0.4} />
        </mesh>
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={`vrm-top-${i}`} position={[0.7, 0.25, -2.55 + i * 0.22]}>
          <boxGeometry args={[0.6, 0.3, 0.16]} />
          <meshStandardMaterial color={FRAME_COLOR} metalness={0.45} roughness={0.4} />
        </mesh>
      ))}

      {/* Разъёмы питания по верхнему краю */}
      <mesh position={[2.5, 0.25, -3.05]}>
        <boxGeometry args={[0.9, 0.3, 0.5]} />
        <meshStandardMaterial color="#7dd3fc" roughness={0.4} />
      </mesh>
      <mesh position={[-3.6, 0.25, -3.05]}>
        <boxGeometry args={[0.6, 0.3, 0.4]} />
        <meshStandardMaterial color="#7dd3fc" roughness={0.4} />
      </mesh>

      {/* IO-панель по левому краю */}
      <mesh position={[-4.8, 0.35, -1.2]}>
        <boxGeometry args={[0.35, 0.5, 2.2]} />
        <meshStandardMaterial color={DARK_METAL} metalness={0.4} roughness={0.5} />
      </mesh>

      <ContactShadows
        position={[0, -0.4, 0]}
        opacity={0.22}
        scale={22}
        blur={2.2}
        far={5}
        color="#0f172a"
      />

      <OrbitControls
        enablePan={false}
        minDistance={7}
        maxDistance={18}
        maxPolarAngle={Math.PI / 2.15}
      />
    </Canvas>
  )
}