import { useFrame, useThree } from "@react-three/fiber";
import { useRef, useState, useEffect } from "react";
import * as THREE from "three";

const CANON_BRONZE = "#b69a72";
const CANON_BLACK = "#0d0d0d";
const CANON_DARK_GRAY = "#1a1a1a";
const CANON_GLASS = "#050505";
const CANON_METAL = "#252525";

export function ThreeCanonCamera({
  reducedMotion,
}: {
  reducedMotion: boolean;
}) {
  const [rotation] = useState(() => new THREE.Euler(0, 0, 0, "YXZ"));
  const cameraRef = useRef<THREE.Object3D>(null!);
  const { size } = useThree();
  const clock = useThree((state) => state.clock);

  // Idle animation parameters
  const idleY = useRef(0);
  const idleTilt = useRef(0);

  // Initialize
  useEffect(() => {
    if (reducedMotion) return;
  }, [reducedMotion]);

  // Mouse tracking - subtle cursor response
  useEffect(() => {
    if (reducedMotion) return;

    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / size.width) * 2 - 1;
      const y = -(e.clientY / size.height) * 2 + 1;

      // Very gentle mouse tracking
      const targetY = x * 0.08;
      const targetX = y * 0.04;

      rotation.x = rotation.x + (targetX - rotation.x) * 0.05;
      rotation.y = rotation.y + (targetY - rotation.y) * 0.05;
    };

    const handleMouseEnter = () => {};

    const handleMouseLeave = () => {};

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseenter", handleMouseEnter);
    window.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseenter", handleMouseEnter);
      window.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [size, reducedMotion]);

  // Drag controls for 360-degree rotation
  useEffect(() => {
    if (reducedMotion) return;

    let startX = 0;

    const handleDragStart = (e: MouseEvent) => {
      e.preventDefault();
      startX = e.clientX;
    };

    const handleDragMove = (e: MouseEvent) => {
      const clientX = e.clientX;
      const deltaX = (clientX - startX) * 0.3;

      rotation.y = (rotation.y + deltaX) % (Math.PI * 2);
      startX = clientX;
    };

    const handleDragEnd = () => {};

    window.addEventListener("mousedown", handleDragStart);
    window.addEventListener("mousemove", handleDragMove);
    window.addEventListener("mouseup", handleDragEnd);

    return () => {
      window.removeEventListener("mousedown", handleDragStart);
      window.removeEventListener("mousemove", handleDragMove);
      window.removeEventListener("mouseup", handleDragEnd);
    };
  }, [rotation.y]);

  // Idle animation - slow, luxurious rotation
  useFrame(() => {
    if (reducedMotion || !cameraRef.current) return;

    const t = clock.getElapsedTime();

    // Slow horizontal rotation (360 degrees over ~20 seconds)
    idleY.current += 0.008;
    idleTilt.current += 0.0002;

    // Gentle floating
    const floatY = Math.sin(t * 0.3) * 0.001;

    // Apply slow rotation
    cameraRef.current.rotation.y = (idleY.current % (Math.PI * 2));
    cameraRef.current.rotation.x = idleTilt.current * 0.05 + floatY;
  });

  return (
    <group
      ref={cameraRef}
      rotation={rotation}
    >
      <group>
        {/* Camera body - main box */}
        <mesh
          position={new THREE.Vector3(0, 0, 0)}
        >
          <boxGeometry args={[3.2, 2.4, 2.0]} />
          <meshStandardMaterial
            color={CANON_BLACK}
            roughness={0.9}
            metalness={0.3}
            flatShading={false}
          />
        </mesh>

        {/* Camera grip - curved shape on right */}
        <mesh
          position={new THREE.Vector3(1.4, -0.1, 0.1)}
        >
          <cylinderGeometry args={[0.8, 1.2, 1.6, 32]} rotation-x={-Math.PI / 2} />
          <meshStandardMaterial
            color={CANON_BLACK}
            roughness={0.9}
            metalness={0.3}
          />
        </mesh>

        {/* Lens barrel - cylinder extending forward */}
        <mesh
          position={new THREE.Vector3(2.8, 0, 0)}
        >
          <cylinderGeometry args={[0.6, 0.5, 2.5, 32]} />
          <meshStandardMaterial
            color={CANON_GLASS}
            roughness={0.1}
            metalness={0.0}
            opacity={0.9}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Lens glass element inside the barrel */}
        <mesh
          position={new THREE.Vector3(2.9, 0, 0.15)}
        >
          <sphereGeometry args={[0.3, 16, 16]} />
          <meshStandardMaterial
            color={0x111111}
            roughness={0.0}
            metalness={0.0}
            opacity={0.8}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Lens ring details */}
        <mesh
          position={new THREE.Vector3(2.8, 0, 0.45)}
        >
          <torusGeometry args={[0.35, 0.12, 16, 32]} />
          <meshStandardMaterial
            color={CANON_METAL}
            roughness={0.5}
            metalness={0.8}
          />
        </mesh>

        {/* Viewfinder */}
        <mesh
          position={new THREE.Vector3(-1.3, 1.0, 0.1)}
        >
          <boxGeometry args={[0.5, 0.4, 0.3]} />
          <meshStandardMaterial
            color={CANON_DARK_GRAY}
            roughness={0.9}
            metalness={0.2}
          />
        </mesh>

        {/* Mode dial on top */}
        <mesh
          position={new THREE.Vector3(-1.1, 1.3, 0.2)}
        >
          <torusGeometry args={[0.3, 0.08, 16, 32]} />
          <meshStandardMaterial
            color={CANON_METAL}
            roughness={0.5}
            metalness={0.8}
          />
        </mesh>

        {/* Control wheel */}
        <mesh
          position={new THREE.Vector3(-1.1, 0.6, 0.2)}
        >
          <torusGeometry args={[0.2, 0.06, 16, 32]} />
          <meshStandardMaterial
            color={CANON_METAL}
            roughness={0.5}
            metalness={0.8}
          />
        </mesh>

        {/* Shutter button */}
        <mesh
          position={new THREE.Vector3(-1.5, 1.1, 0.35)}
        >
          <sphereGeometry args={[0.1, 12, 12]} />
          <meshStandardMaterial
            color={CANON_BRONZE}
            roughness={0.4}
            metalness={0.7}
          />
        </mesh>

        {/* Top plate details */}
        <mesh
          position={new THREE.Vector3(0, 1.2, 0)}
        >
          <boxGeometry args={[3.2, 0.1, 2.0]} />
          <meshStandardMaterial
            color={CANON_DARK_GRAY}
            roughness={0.8}
            metalness={0.1}
          />
        </mesh>

        {/* Rear dial */}
        <mesh
          position={new THREE.Vector3(1.5, -1.0, 0.2)}
        >
          <torusGeometry args={[0.25, 0.07, 16, 32]} />
          <meshStandardMaterial
            color={CANON_METAL}
            roughness={0.5}
            metalness={0.8}
          />
        </mesh>

        {/* Eye sensor / small detail */}
        <mesh
          position={new THREE.Vector3(-1.0, 0.8, 0.5)}
        >
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial
            color={0x333333}
            roughness={1.0}
            metalness={0.0}
          />
        </mesh>
      </group>
    </group>
  );
}