"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ElementRef,
  type ReactNode,
  type RefObject,
} from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Environment, Lightformer, useGLTF, Edges, Grid } from "@react-three/drei";
import { media } from "@/content/media";

export type ViewMode = "blueprint" | "render";
export type ViewControls = ElementRef<typeof OrbitControls>;

/** Dark brown scene for the Structure section.
 *  Blueprint = beige lines on brown. Render = lit building on a brown ground. */
const LINE = "#c6b286"; // blueprint edges
const PAPER = "#452520"; // blueprint surfaces, same brown as the viewer frame
const WARM_BG = "#452520"; // render background and fog
const GRID_FAINT = "#5f4134"; // beige at about 20% over brown
const GRID_STRONG = "#7f644e"; // beige at about 45% over brown

/** Phones and tablets use a lighter copy of the model, saved next to the original. */
const modelUrl = (lite: boolean) => (lite ? media.model3d?.replace(/\.glb$/, "-phone.glb") : media.model3d);

/** Where the camera looks from: slightly above, facing the building's longer side. */
const VIEW_LONG_Z = new THREE.Vector3(0.82, 0.42, 0.5).normalize();
const VIEW_LONG_X = new THREE.Vector3(0.5, 0.42, 0.82).normalize();
/** The opening turn, in radians and seconds. It plays once. */
const TURN = 0.7;
const TURN_TIME = 1.8;
/** Size of the placeholder villa: width, height, depth. */
const VILLA_SIZE = new THREE.Vector3(13.5, 6, 8);

/** Finished blueprint copies, so switching back and forth is instant after the first time. */
const blueprintCache = new WeakMap<THREE.Object3D, THREE.Object3D>();

/** Tracing edges is slow, so this runs only when Blueprint is first opened.
 *  Repeated objects (trees, chairs) that share a shape are traced once. */
function getBlueprint(scene: THREE.Object3D) {
  const cached = blueprintCache.get(scene);
  if (cached) return cached;
  const clone = scene.clone(true);
  const surface = new THREE.MeshBasicMaterial({ color: PAPER, toneMapped: false });
  const line = new THREE.LineBasicMaterial({ color: LINE, toneMapped: false });
  const edges = new Map<THREE.BufferGeometry, THREE.EdgesGeometry>();
  const meshes: THREE.Mesh[] = [];
  clone.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
  });
  meshes.forEach((m) => {
    let edge = edges.get(m.geometry);
    if (!edge) {
      edge = new THREE.EdgesGeometry(m.geometry, 20);
      edges.set(m.geometry, edge);
    }
    m.material = surface;
    m.add(new THREE.LineSegments(edge, line));
  });
  blueprintCache.set(scene, clone);
  return clone;
}

/** STOARC's real model (once media.model3d is set), centred and standing on the ground. */
function GlbModel({ url, mode, playing }: { url: string; mode: ViewMode; playing: boolean }) {
  const { scene } = useGLTF(url);
  const { size, offset } = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const c = box.getCenter(new THREE.Vector3());
    return { size: box.getSize(new THREE.Vector3()), offset: [-c.x, -box.min.y, -c.z] as [number, number, number] };
  }, [scene]);
  return (
    <>
      <group position={offset}>
        <primitive object={mode === "blueprint" ? getBlueprint(scene) : scene} />
      </group>
      <Stage size={size} mode={mode} playing={playing} />
    </>
  );
}

/** Fits the whole building in the frame, whatever the screen shape, and lays the ground under it. */
function Stage({ size, mode, playing }: { size: THREE.Vector3; mode: ViewMode; playing: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const controls = useThree((s) => s.controls) as ViewControls | null;
  const aspect = useThree((s) => s.size.width / s.size.height);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const turn = useRef({ t: 0, done: window.matchMedia("(prefers-reduced-motion: reduce)").matches });
  const isBlueprint = mode === "blueprint";
  const extent = Math.max(size.x, size.z);

  useLayoutEffect(() => {
    if (!controls) return;
    const target = new THREE.Vector3(0, size.y / 2, 0);
    const VIEW = size.z > size.x ? VIEW_LONG_Z : VIEW_LONG_X;
    const right = new THREE.Vector3(0, 1, 0).cross(VIEW).normalize();
    const up = VIEW.clone().cross(right);
    const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // The nearest distance at which every corner of the building is inside the frame
    let d = 0;
    for (const x of [-0.5, 0.5])
      for (const y of [-0.5, 0.5])
        for (const z of [-0.5, 0.5]) {
          const corner = new THREE.Vector3(x * size.x, y * size.y, z * size.z);
          const depth = corner.dot(VIEW);
          d = Math.max(
            d,
            depth + Math.abs(corner.dot(right)) / (tanY * aspect),
            depth + Math.abs(corner.dot(up)) / tanY,
          );
        }
    d *= 1.06;
    camera.near = d / 100;
    camera.far = d * 8;
    camera.position.copy(target).addScaledVector(VIEW, d);
    camera.updateProjectionMatrix();
    controls.target.copy(target);
    controls.minDistance = d * 0.4;
    controls.maxDistance = d * 1.3;
    controls.update();
    controls.saveState();
    // Start a little to the side, so the opening turn ends exactly on this view
    if (!turn.current.done && turn.current.t === 0) {
      camera.position.sub(target).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -TURN).add(target);
      controls.update();
    }
    invalidate();
  }, [camera, controls, aspect, size, invalidate]);

  // Fog fades the ground only; it starts behind the building, so the trees stay clear
  useLayoutEffect(() => {
    scene.fog = isBlueprint ? null : new THREE.Fog(WARM_BG, extent * 3.5, extent * 7);
    invalidate();
    return () => {
      scene.fog = null;
    };
  }, [scene, isBlueprint, extent, invalidate]);

  // Opening turn: plays once when the frame comes into view, and stops as soon as someone takes over
  useEffect(() => {
    if (!controls) return;
    const stop = () => {
      turn.current.done = true;
    };
    controls.addEventListener("start", stop);
    return () => controls.removeEventListener("start", stop);
  }, [controls]);
  useEffect(() => {
    if (playing) invalidate();
  }, [playing, invalidate]);
  useFrame((_, delta) => {
    const s = turn.current;
    if (!playing || s.done || !controls) return;
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const before = ease(s.t);
    s.t = Math.min(1, s.t + Math.min(delta, 0.05) / TURN_TIME);
    const angle = (ease(s.t) - before) * TURN;
    camera.position.sub(controls.target).applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle).add(controls.target);
    controls.update();
    if (s.t >= 1) s.done = true;
    else invalidate();
  });

  return (
    <>
      {!isBlueprint && (
        <ContactShadows
          frames={1}
          position={[0, 0, 0]}
          opacity={0.6}
          scale={extent * 1.6}
          blur={2}
          far={size.y}
          color="#000000"
        />
      )}
      <Grid
        position={[0, -extent * 0.0005, 0]}
        infiniteGrid
        cellSize={extent / 40}
        cellThickness={0.4}
        cellColor={GRID_FAINT}
        sectionSize={extent / 8}
        sectionThickness={0.9}
        sectionColor={GRID_STRONG}
        fadeDistance={extent * 4}
        fadeStrength={2}
      />
    </>
  );
}

/** One part of the placeholder villa, drawn as render or as blueprint. */
function Part({
  position,
  rotation,
  color = "#e9e1d3",
  mode,
  glass = false,
  children,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  color?: string;
  mode: ViewMode;
  glass?: boolean;
  children: ReactNode;
}) {
  const r = mode === "render";
  return (
    <mesh position={position} rotation={rotation} castShadow={r} receiveShadow={r}>
      {children}
      {r ? (
        glass ? (
          <meshPhysicalMaterial
            color="#c9b38c"
            transmission={0.35}
            roughness={0.08}
            metalness={0.1}
            emissive="#f2b766"
            emissiveIntensity={0.35}
          />
        ) : (
          <meshStandardMaterial color={color} roughness={0.85} />
        )
      ) : (
        <meshBasicMaterial color={PAPER} transparent opacity={glass ? 0.4 : 1} />
      )}
      {!r && <Edges color={LINE} threshold={15} />}
    </mesh>
  );
}

function Tree({ position, scale = 1, mode }: { position: [number, number, number]; scale?: number; mode: ViewMode }) {
  return (
    <group position={position} scale={scale}>
      <Part mode={mode} position={[0, 0.7, 0]} color="#6b4f35">
        <cylinderGeometry args={[0.07, 0.1, 1.4, 6]} />
      </Part>
      <Part mode={mode} position={[0, 1.9, 0]} color="#6f7d40">
        <icosahedronGeometry args={[0.85, 1]} />
      </Part>
      <Part mode={mode} position={[0.35, 2.45, 0.1]} color="#7c8a47">
        <icosahedronGeometry args={[0.55, 1]} />
      </Part>
    </group>
  );
}

/** Temporary two-storey villa, used until the real model is ready. */
function PlaceholderVilla({ mode }: { mode: ViewMode }) {
  const fins = Array.from({ length: 11 }, (_, i) => -3.55 + i * 0.16);
  const shrubs = Array.from({ length: 9 }, (_, i) => -3.6 + i * 0.95);
  return (
    <group>
      {/* Stone plinth */}
      <Part mode={mode} position={[0, 0.15, 0]} color="#e6dccb">
        <boxGeometry args={[9.5, 0.3, 6.5]} />
      </Part>
      {/* Ground floor: stone block + glass living room */}
      <Part mode={mode} position={[-2.3, 1.6, -0.2]} color="#efe7da">
        <boxGeometry args={[2, 2.6, 3.6]} />
      </Part>
      <Part mode={mode} position={[0.9, 1.5, -0.2]} glass>
        <boxGeometry args={[4.4, 2.4, 3.2]} />
      </Part>
      {/* First floor slab (cantilever) */}
      <Part mode={mode} position={[0.4, 3.05, 0]} color="#f2ebe0">
        <boxGeometry args={[7.4, 0.25, 4.6]} />
      </Part>
      {/* Upper floor glass volume */}
      <Part mode={mode} position={[0.6, 4.4, -0.1]} glass>
        <boxGeometry args={[6.2, 2.4, 3.8]} />
      </Part>
      {/* Roof slab */}
      <Part mode={mode} position={[0.5, 5.75, 0]} color="#f2ebe0">
        <boxGeometry args={[7.8, 0.3, 5]} />
      </Part>
      {/* Timber fins */}
      {fins.map((x) => (
        <Part key={x} mode={mode} position={[x, 2.6, 2.15]} color="#9c6b3f">
          <boxGeometry args={[0.07, 4.6, 0.18]} />
        </Part>
      ))}
      {/* Planter + shrubs */}
      <Part mode={mode} position={[0, 0.45, 2.75]} color="#ddd2bf">
        <boxGeometry args={[8.5, 0.3, 0.6]} />
      </Part>
      {shrubs.map((x) => (
        <Part key={x} mode={mode} position={[x, 0.8, 2.75]} color="#6f7d40">
          <icosahedronGeometry args={[0.32, 0]} />
        </Part>
      ))}
      {/* Trees */}
      <Tree mode={mode} position={[-5.4, 0, -1.4]} scale={1.3} />
      <Tree mode={mode} position={[5.6, 0, -1]} scale={1.15} />
      <Tree mode={mode} position={[-5, 0, 2.4]} scale={0.9} />
      <Tree mode={mode} position={[5.2, 0, 2.6]} scale={1} />
    </group>
  );
}

/** Sits inside <Suspense>: mounts only once the model and lighting have loaded,
 *  then waits two frames so the first full-size picture is drawn before we reveal it. */
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(onReady);
    });
    return () => cancelAnimationFrame(id);
  }, [onReady]);
  return null;
}

export default function Structure3D({
  mode = "render",
  lite = false,
  controlsRef,
}: {
  mode?: ViewMode;
  /** Phones and tablets: use the lighter model. */
  lite?: boolean;
  controlsRef?: RefObject<ViewControls | null>;
}) {
  const isBlueprint = mode === "blueprint";
  const [ready, setReady] = useState(false);
  const markReady = useCallback(() => setReady(true), []);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(false);
  const [inView, setInView] = useState(false);
  const url = modelUrl(lite);

  // Never draw while the viewer is off screen; start the opening turn once enough of it shows
  useEffect(() => {
    if (!wrapRef.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setOnScreen(e.isIntersecting);
        if (e.intersectionRatio >= 0.4) setInView(true);
      },
      { threshold: [0, 0.4] },
    );
    io.observe(wrapRef.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="relative h-full w-full">
      <p
        aria-hidden={ready}
        className={`pointer-events-none absolute inset-0 grid place-items-center text-sm text-sand transition-opacity duration-500 ${ready ? "opacity-0" : ""}`}
      >
        Loading 3D model…
      </p>

      <div
        className={`h-full w-full cursor-grab transition-opacity duration-700 active:cursor-grabbing ${ready ? "" : "opacity-0"}`}
      >
        <Canvas
          shadows={!url && !isBlueprint}
          camera={{ position: [13, 7, 14], fov: 32 }}
          dpr={[1, 1.5]}
          // "demand": a new picture is drawn only when something moves
          frameloop={onScreen || !ready ? "demand" : "never"}
          gl={{ antialias: true }}
        >
          <color attach="background" args={[isBlueprint ? PAPER : WARM_BG]} />
          <hemisphereLight args={["#fff4e0", "#2a241c", 0.7]} />
          <directionalLight
            position={[8, 12, 6]}
            intensity={1.6}
            color="#ffe2b8"
            castShadow={!url}
            shadow-mapSize={[1024, 1024]}
          />

          <Suspense fallback={null}>
            {url ? (
              <GlbModel url={url} mode={mode} playing={inView && ready} />
            ) : (
              <>
                <PlaceholderVilla mode={mode} />
                <Stage size={VILLA_SIZE} mode={mode} playing={inView && ready} />
              </>
            )}
            {!isBlueprint && (
              /* Warm studio lighting made in the browser: nothing to download */
              <Environment resolution={64} frames={1}>
                <Lightformer form="rect" intensity={2.2} color="#ffe2b8" position={[8, 6, 6]} scale={[10, 8, 1]} />
                <Lightformer form="rect" intensity={1} color="#ffffff" position={[-8, 5, -4]} scale={[10, 8, 1]} />
                <Lightformer
                  form="rect"
                  intensity={1.2}
                  color="#fff4e0"
                  position={[0, 10, 0]}
                  rotation-x={Math.PI / 2}
                  scale={[12, 12, 1]}
                />
              </Environment>
            )}
            <Ready onReady={markReady} />
          </Suspense>

          {/* No wheel zoom: scrolling over the model always scrolls the page */}
          <OrbitControls
            ref={controlsRef}
            makeDefault
            enablePan={false}
            enableZoom={false}
            maxPolarAngle={Math.PI / 2.1}
          />
        </Canvas>
      </div>
    </div>
  );
}
