"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type MutableRefObject } from "react";
import type { MeshStandardMaterial, Object3D, PMREMGenerator, Texture } from "three";
import { van } from "@/content/site";

const REST_YAW = 0.42;

type ThreeModule = typeof import("three");

export function VanStage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const yaw = useRef(REST_YAW);
  const spin = useRef(true);
  const drag = useRef<{ x: number; yaw: number } | null>(null);
  const reduced = useReducedMotion();
  const [userSpin, setUserSpin] = useState<boolean | null>(null);
  const spinning = userSpin ?? !reduced;
  const [live, setLive] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    spin.current = spinning;
  }, [spinning]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let dead = false;
    let dispose = () => {};

    (async () => {
      try {
        const THREE = await import("three");
        if (dead) return;
        const probe = document.createElement("canvas");
        const gl = probe.getContext("webgl2") || probe.getContext("webgl");
        if (!gl) {
          setFailed(true);
          return;
        }
        if (document.fonts?.ready) await document.fonts.ready;
        if (dead) return;
        dispose = mountVan(THREE, mount, {
          yaw,
          spin,
          drag,
          onFirstFrame: () => {
            if (!dead) setLive(true);
          },
          onFail: () => {
            if (!dead) setFailed(true);
          },
        });
      } catch {
        if (!dead) setFailed(true);
      }
    })();

    return () => {
      dead = true;
      dispose();
    };
  }, []);

  function nudge(delta: number) {
    yaw.current += delta;
  }

  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 bg-ink">
        <Image
          src={van.src}
          alt=""
          fill
          sizes="(min-width: 1024px) 640px, 100vw"
          className={`object-cover object-[30%_center] transition-opacity duration-500 ${live && !failed ? "opacity-0" : "opacity-100"}`}
        />
        <div
          ref={mountRef}
          tabIndex={failed ? -1 : 0}
          aria-label="Model of the Philly Fades Buzz Boxx van. Drag sideways, or use the arrow keys, to turn it."
          className="absolute inset-0 cursor-grab outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-sun active:cursor-grabbing"
        />
      </div>
      <p className="mt-3 text-sm leading-6 text-muted">
        {failed
          ? "This browser could not start the model. The photograph is the van."
          : "Drag sideways to turn it. Arrow keys work while the model is focused."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <StageButton disabled={failed} onClick={() => nudge(-0.55)}>
          Turn left
        </StageButton>
        <StageButton disabled={failed} onClick={() => nudge(0.55)}>
          Turn right
        </StageButton>
        <StageButton
          disabled={failed}
          onClick={() => {
            yaw.current = REST_YAW;
          }}
        >
          Reset view
        </StageButton>
        <StageButton
          disabled={failed}
          pressed={!spinning}
          onClick={() => setUserSpin(!spinning)}
        >
          {spinning ? "Hold still" : "Turn slowly"}
        </StageButton>
      </div>
    </div>
  );
}

function useReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

function StageButton({
  children,
  onClick,
  disabled,
  pressed,
}: {
  children: string;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={pressed}
      onClick={onClick}
      className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 text-sm font-semibold text-white transition hover:border-gold disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function mountVan(
  THREE: ThreeModule,
  mount: HTMLDivElement,
  motion: {
    yaw: MutableRefObject<number>;
    spin: MutableRefObject<boolean>;
    drag: MutableRefObject<{ x: number; yaw: number } | null>;
    onFirstFrame: () => void;
    onFail: () => void;
  },
) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.touchAction = "pan-y";
  renderer.domElement.setAttribute("aria-hidden", "true");
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a0a0a");
  scene.fog = new THREE.Fog("#120e0c", 9, 22);

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };

  const body = track(
    new THREE.MeshStandardMaterial({ color: "#141414", roughness: 0.62, metalness: 0.28 }),
  );
  const gold = track(
    new THREE.MeshStandardMaterial({ color: "#c5a059", roughness: 0.38, metalness: 0.72 }),
  );
  const glass = track(
    new THREE.MeshStandardMaterial({ color: "#1b1e24", roughness: 0.08, metalness: 0.92 }),
  );
  const rubber = track(new THREE.MeshStandardMaterial({ color: "#0c0c0c", roughness: 0.92, metalness: 0.05 }));
  const seat = track(new THREE.MeshStandardMaterial({ color: "#4a3d32", roughness: 0.48, metalness: 0.12 }));
  const floorMat = track(new THREE.MeshStandardMaterial({ color: "#2a241c", roughness: 0.84, metalness: 0.04 }));
  const groundMat = track(new THREE.MeshStandardMaterial({ color: "#100e0c", roughness: 1, metalness: 0 }));
  const lampMat = track(
    new THREE.MeshStandardMaterial({
      color: "#fff1d6",
      emissive: "#ffd7a1",
      emissiveIntensity: 2.2,
      toneMapped: true,
    }),
  );

  const vanGroup = new THREE.Group();
  scene.add(vanGroup);

  const addBox = (
    size: [number, number, number],
    position: [number, number, number],
    material: MeshStandardMaterial,
    parent: Object3D = vanGroup,
  ) => {
    const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(...size)), material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // One shell. Front is -X, open side is +Z. The cargo is hollow so the chair sits in a real doorway.
  addBox([4.45, 0.12, 1.98], [0.02, 2.4, 0], body);
  addBox([3.4, 0.1, 1.72], [0.4, 0.56, 0], floorMat);
  addBox([0.1, 1.78, 1.9], [2.22, 1.46, 0], body);
  addBox([4.2, 1.78, 0.1], [0.02, 1.46, -0.94], body);
  addBox([0.82, 1.5, 0.1], [1.74, 1.34, 0.94], body);
  addBox([0.9, 1.48, 0.1], [-0.95, 1.22, 0.94], body);
  addBox([1.75, 0.22, 0.1], [0.4, 2.18, 0.94], body);
  addBox([1.75, 0.18, 0.1], [0.4, 0.68, 0.94], body);
  addBox([0.08, 1.38, 0.16], [1.28, 1.34, 1.04], body);
  addBox([1.7, 0.9, 1.82], [-1.42, 1.01, 0], body);
  addBox([1.25, 0.9, 1.74], [-0.95, 1.88, 0], body);
  addBox([0.05, 0.78, 1.5], [-1.6, 1.86, 0], glass);
  addBox([1.55, 0.04, 0.08], [0.45, 2.12, 0.15], lampMat);

  const chairX = 0.42;
  const pedestal = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.12, 0.52, 20)), gold);
  pedestal.position.set(chairX, 0.86, 0.28);
  pedestal.castShadow = true;
  vanGroup.add(pedestal);
  const collar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 20)), gold);
  collar.position.set(chairX, 0.64, 0.28);
  vanGroup.add(collar);
  addBox([0.56, 0.08, 0.54], [chairX, 1.1, 0.28], gold);
  addBox([0.46, 0.08, 0.44], [chairX, 1.16, 0.28], seat);
  addBox([0.5, 0.62, 0.1], [chairX, 1.48, 0.04], gold);
  addBox([0.4, 0.5, 0.08], [chairX, 1.5, 0.1], seat);
  addBox([0.22, 0.1, 0.1], [chairX, 1.82, 0.08], seat);
  addBox([0.34, 0.05, 0.22], [chairX, 0.7, 0.55], gold);

  const wheelGeo = track(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 20));
  const hubGeo = track(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 16));
  for (const [x, z] of [
    [-1.55, 1.08],
    [-1.55, -1.08],
    [1.65, 1.08],
    [1.65, -1.08],
  ] as const) {
    const wheel = new THREE.Mesh(wheelGeo, rubber);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, 0.36, z);
    wheel.castShadow = true;
    vanGroup.add(wheel);
    const hub = new THREE.Mesh(hubGeo, body);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(x, 0.36, z);
    vanGroup.add(hub);
  }

  const sideWindow = new THREE.Mesh(track(new THREE.PlaneGeometry(0.46, 0.36)), glass);
  sideWindow.position.set(-0.95, 1.48, 1.0);
  vanGroup.add(sideWindow);

  const fades = decal(THREE, track, "PHILLY FADES", 512, 220, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#ffc72c";
    const bars = [22, 36, 54, 30, 68, 42, 28, 50, 24];
    bars.forEach((height, index) => {
      ctx.fillRect(96 + index * 34, 86 - height, 22, height);
    });
    ctx.font = "700 44px 'Space Grotesk', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PHILLY FADES", w / 2, 168);
  });
  if (fades) {
    const mark = new THREE.Mesh(track(new THREE.PlaneGeometry(0.62, 0.26)), fades);
    mark.position.set(1.78, 1.38, 1.0);
    vanGroup.add(mark);
  }

  const badge = decal(THREE, track, "BUZZ BOXX", 256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#ffc72c";
    ctx.lineWidth = 10;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const angle = Math.PI / 6 + (i * Math.PI) / 3;
      const x = w / 2 + Math.cos(angle) * 108;
      const y = h / 2 + Math.sin(angle) * 108;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = "#ffc72c";
    ctx.textAlign = "center";
    ctx.font = "700 36px 'Space Grotesk', sans-serif";
    ctx.fillText("BUZZ", w / 2, h / 2 - 6);
    ctx.fillText("BOXX", w / 2, h / 2 + 36);
  });
  if (badge) {
    const mark = new THREE.Mesh(track(new THREE.PlaneGeometry(0.3, 0.3)), badge);
    mark.position.set(-0.95, 0.95, 1.0);
    vanGroup.add(mark);
  }

  const number = decal(THREE, track, "002", 256, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#ffc72c";
    ctx.font = "700 78px 'Space Grotesk', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("002", w / 2, h / 2);
  });
  if (number) {
    const mark = new THREE.Mesh(track(new THREE.PlaneGeometry(0.28, 0.14)), number);
    mark.position.set(-0.7, 1.82, 1.0);
    vanGroup.add(mark);
  }

  const ground = new THREE.Mesh(track(new THREE.CircleGeometry(8, 48)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const elev = (16 * Math.PI) / 180;
  const az = (-38 * Math.PI) / 180;
  const sunDir = new THREE.Vector3(Math.cos(elev) * Math.sin(az), Math.sin(elev), Math.cos(elev) * Math.cos(az));
  const key = new THREE.DirectionalLight("#ffb46b", 3.6);
  key.position.copy(sunDir).multiplyScalar(14);
  key.target.position.set(0, 1.1, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 5;
  key.shadow.camera.bottom = -5;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 28;
  key.shadow.normalBias = 0.03;
  key.shadow.bias = -0.0004;
  scene.add(key, key.target);

  const rim = new THREE.DirectionalLight("#cfe0ff", 0.45);
  rim.position.copy(sunDir).multiplyScalar(-10);
  rim.position.y = 4;
  scene.add(rim);

  const sky = new THREE.HemisphereLight("#cfe0ff", "#3a2418", 0.72);
  scene.add(sky);

  const practical = new THREE.PointLight("#ffc58f", 12, 3.2, 2);
  practical.position.set(0.45, 2.0, 0.2);
  vanGroup.add(practical);

  let environment: Texture | null = null;
  let pmrem: PMREMGenerator | null = null;
  void import("three/examples/jsm/environments/RoomEnvironment.js")
    .then(({ RoomEnvironment }) => {
      if (!renderer.domElement.isConnected) return;
      pmrem = new THREE.PMREMGenerator(renderer);
      environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = environment;
    })
    .catch(() => {});

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
  camera.position.set(0.55, 1.45, 7.1);
  camera.lookAt(0.05, 1.25, 0);

  const resize = () => {
    const width = mount.clientWidth;
    const height = mount.clientHeight;
    if (width < 2 || height < 2) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(mount);

  const onKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowLeft") {
      motion.yaw.current -= 0.18;
      event.preventDefault();
    } else if (event.key === "ArrowRight") {
      motion.yaw.current += 0.18;
      event.preventDefault();
    }
  };
  const onDown = (event: PointerEvent) => {
    motion.drag.current = { x: event.clientX, yaw: motion.yaw.current };
  };
  const onMove = (event: PointerEvent) => {
    if (!motion.drag.current) return;
    motion.yaw.current = motion.drag.current.yaw + (event.clientX - motion.drag.current.x) * 0.008;
  };
  const onUp = () => {
    motion.drag.current = null;
  };
  mount.addEventListener("keydown", onKey);
  renderer.domElement.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);

  let raf = 0;
  let last = performance.now();
  let painted = false;
  let running = true;
  const loop = (now: number) => {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (motion.spin.current && !motion.drag.current) motion.yaw.current += dt * 0.16;
    vanGroup.rotation.y = motion.yaw.current;
    renderer.render(scene, camera);
    if (!painted) {
      painted = true;
      motion.onFirstFrame();
    }
    raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (!running || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };
  const stop = () => cancelAnimationFrame(raf);
  const onVis = () => {
    if (document.hidden) stop();
    else start();
  };
  document.addEventListener("visibilitychange", onVis);
  start();

  renderer.domElement.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    motion.onFail();
    stop();
  });

  return () => {
    running = false;
    stop();
    observer.disconnect();
    mount.removeEventListener("keydown", onKey);
    renderer.domElement.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    document.removeEventListener("visibilitychange", onVis);
    scene.environment = null;
    environment?.dispose();
    pmrem?.dispose();
    disposables.forEach((item) => item.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}

function decal(
  THREE: ThreeModule,
  track: <T extends { dispose: () => void }>(item: T) => T,
  name: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  draw(ctx, width, height);
  const texture = track(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.name = name;
  return track(
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
}
