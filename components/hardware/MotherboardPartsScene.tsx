'use client'

import { Canvas } from '@react-three/fiber'
import { ContactShadows, OrbitControls, useCursor } from '@react-three/drei'

type PartKey = 'cpu' | 'ram' | 'gpu' | 'motherboard' | 'storage' | 'psu' | 'cooling'

type MotherboardPartsSceneProps = {
  hovered: PartKey | null
  onHover: (part: PartKey | null) => void
  onSelect: (part: PartKey) => void
}

const BOARD_COLOR = '#e6f4ea'
const METAL_COLOR = '#cbd5e1'
const DARK_METAL = '#94a3b8'
const ACCENT = '#38bdf8'

// Процедурная сцена: плата + кликабельные компоненты (hover → подпись, click → категория)
export default function MotherboardPartsScene({
  hovered,
  onHover,
  onSelect,
}: MotherboardPartsSceneProps) {
  useCursor(hovered !== null)

  const partProps = (part: PartKey) => ({
    onPointerOver: (event: { stopPropagation: () => void }) => {
      event.stopPropagation()
      onHover(part)
    },
    onPointerOut: () => onHover(null),
    onClick: (event: { stopPropagation: () => void }) => {
      event.stopPropagation()
      onSelect(part)
    },
  })

  const emissive = (part: PartKey) => ({
    emissive: hovered === part ? ACCENT : '#000000',
    emissiveIntensity: hovered === part ? 0.45 : 0,
  })

  return (
    <Canvas camera={{ position: [8.5, 7, 10], fov: 42 }} dpr={[1, 2]}>
      <ambientLight intensity={0.75} />
      <directionalLight position={[6, 10, 5]} intensity={1.1} />
      <directionalLight position={[-6, 4, -6]} intensity={0.35} />

      {/* Материнская плата (кликабельна) */}
      <group {...partProps('motherboard')}>
        <mesh>
          <boxGeometry args={[10, 0.2, 7]} />
          <meshStandardMaterial
            color={BOARD_COLOR}
            roughness={0.85}
            metalness={0.05}
            {...emissive('motherboard')}
          />
        </mesh>
        <mesh position={[0, 0.11, 0]}>
          <boxGeometry args={[1.8, 0.12, 1.8]} />
          <meshStandardMaterial color="#d7dde3" roughness={0.6} />
        </mesh>
      </group>

      {/* CPU */}
      <group {...partProps('cpu')}>
        <mesh position={[0, 0.26, 0]}>
          <boxGeometry args={[1.5, 0.16, 1.5]} />
          <meshStandardMaterial
            color={METAL_COLOR}
            metalness={0.55}
            roughness={0.35}
            {...emissive('cpu')}
          />
        </mesh>
        <mesh position={[0, 0.35, 0]}>
          <boxGeometry args={[0.9, 0.02, 0.9]} />
          <meshStandardMaterial color={DARK_METAL} metalness={0.3} roughness={0.5} />
        </mesh>
      </group>

      {/* Кулер над CPU */}
      <group {...partProps('cooling')}>
        <mesh position={[0, 0.75, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.55, 0.07, 12, 32]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} {...emissive('cooling')} />
        </mesh>
        <mesh position={[0, 0.75, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.16, 20]} />
          <meshStandardMaterial
            color={DARK_METAL}
            metalness={0.4}
            roughness={0.4}
            {...emissive('cooling')}
          />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[0, 0.75, 0]} rotation={[0.35, (i * Math.PI) / 3, 0]}>
            <boxGeometry args={[0.7, 0.03, 0.18]} />
            <meshStandardMaterial
              color={METAL_COLOR}
              metalness={0.3}
              roughness={0.5}
              {...emissive('cooling')}
            />
          </mesh>
        ))}
      </group>

      {/* 4 слота RAM справа */}
      <group {...partProps('ram')}>
        {[3.2, 3.75, 4.3, 4.85].map((x) => (
          <mesh key={x} position={[x, 0.28, 0]}>
            <boxGeometry args={[0.22, 0.35, 3]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.5} {...emissive('ram')} />
          </mesh>
        ))}
      </group>

      {/* GPU: плата с двумя вентиляторами */}
      <group {...partProps('gpu')}>
        <mesh position={[-1.3, 0.4, 1.7]}>
          <boxGeometry args={[3.6, 0.5, 1.15]} />
          <meshStandardMaterial color="#dbeafe" roughness={0.45} {...emissive('gpu')} />
        </mesh>
        {[-2.1, -0.5].map((x) => (
          <mesh key={x} position={[x, 0.4, 2.29]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.34, 0.34, 0.06, 24]} />
            <meshStandardMaterial
              color={DARK_METAL}
              metalness={0.3}
              roughness={0.5}
              {...emissive('gpu')}
            />
          </mesh>
        ))}
      </group>

      {/* Накопители: два M.2 */}
      <group {...partProps('storage')}>
        <mesh position={[1.4, 0.16, 2.6]}>
          <boxGeometry args={[1.7, 0.08, 0.4]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.5} {...emissive('storage')} />
        </mesh>
        <mesh position={[1.4, 0.16, 3.2]}>
          <boxGeometry args={[1.7, 0.08, 0.4]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.5} {...emissive('storage')} />
        </mesh>
      </group>

      {/* Блок питания */}
      <group {...partProps('psu')}>
        <mesh position={[3.3, 0.5, 2.7]}>
          <boxGeometry args={[2.1, 0.6, 1.5]} />
          <meshStandardMaterial color="#7dd3fc" roughness={0.45} {...emissive('psu')} />
        </mesh>
      </group>

      {/* Чипсет (декор) */}
      <mesh position={[2.6, 0.16, 1.2]}>
        <boxGeometry args={[1, 0.12, 1]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.55} />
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