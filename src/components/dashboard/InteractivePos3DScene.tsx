import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  RotateCw,
  RotateCcw,
  Upload,
  ChevronDown,
  ChevronUp,
  Layers,
  Box,
} from 'lucide-react';
import { BrandLottieLoader } from '../brand/BrandLottieLoader';

type CameraPresetId = 'hero' | 'top' | 'side' | 'printer';

interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'hero', label: 'Utama', position: [3.4, 2.35, 3.85], target: [0.0, 0.72, 0.08] },
  { id: 'top', label: 'Atas', position: [0.25, 4.9, 1.55], target: [0.0, 0.45, 0.1] },
  { id: 'side', label: 'Samping', position: [-4.1, 1.65, 1.45], target: [0.0, 0.75, 0.12] },
  { id: 'printer', label: 'Printer', position: [2.85, 1.65, 2.25], target: [0.88, 0.62, 0.25] },
];

interface FinishSwatch {
  id: string;
  label: string;
  hex: string;
  roughness: number;
  metalness: number;
}

const FINISH_SWATCHES: FinishSwatch[] = [
  { id: 'orange_peel', label: 'Kulit Jeruk', hex: '#F05A0A', roughness: 0.34, metalness: 0.14 },
  { id: 'obsidian', label: 'Hitam Doff', hex: '#232730', roughness: 0.48, metalness: 0.35 },
  { id: 'warm_cream', label: 'Krem Hangat', hex: '#E4D4BE', roughness: 0.44, metalness: 0.08 },
  { id: 'sage', label: 'Hijau Sage', hex: '#2D6B5E', roughness: 0.38, metalness: 0.18 },
];

const PART_LABELS: Record<string, string> = {
  part_pos_terminal: 'Terminal Kasir DelPOS',
  part_pos_display: 'Layar Sentuh & Display Pelanggan',
  part_pos_stand: 'Stand Aluminium',
  part_receipt_printer: 'Printer Struk Bluetooth',
  part_nfc_reader: 'Pembaca NFC & Tap Card',
  part_coffee_cup: 'Aksen Meja Kafe',
  part_plinth: 'Plinth Studio',
};

// Reusable math helpers outside render loop (zero per-frame GC)
const _tmpVec = new THREE.Vector3();
const _targetColor = new THREE.Color();

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.49);
    grad.addColorStop(0, 'rgba(15, 18, 24, 0.56)');
    grad.addColorStop(0.55, 'rgba(15, 18, 24, 0.22)');
    grad.addColorStop(1, 'rgba(15, 18, 24, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function resolvePartLabel(obj: THREE.Object3D | null): string | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (PART_LABELS[curr.name]) return PART_LABELS[curr.name];
    curr = curr.parent;
  }
  return null;
}

interface ExplodeEntry {
  node: THREE.Object3D;
  basePos: THREE.Vector3;
  offset: THREE.Vector3;
}

export const InteractivePos3DScene: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeModelName, setActiveModelName] = useState('DelPOS Counter (GLB)');
  const [isCustomModel, setIsCustomModel] = useState(false);
  const [activeFinish, setActiveFinish] = useState<string>('orange_peel');
  const [activePreset, setActivePreset] = useState<CameraPresetId>('hero');
  const [explodeValue, setExplodeValue] = useState<number>(0);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [isDockOpen, setIsDockOpen] = useState<boolean>(true);
  const [hoveredPart, setHoveredPart] = useState<string | null>(null);
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  // Refs synced into the WebGL closure without recreating the renderer
  const finishRef = useRef<FinishSwatch>(FINISH_SWATCHES[0]);
  const explodeTargetRef = useRef(0);
  const autoRotateRef = useRef(true);
  const isDarkRef = useRef(isDark);
  const actionsRef = useRef<{
    applyPreset: (preset: CameraPreset) => void;
    applyFinish: (swatch: FinishSwatch) => void;
    loadUrl: (url: string, label: string, custom: boolean) => void;
    loadBuffer: (buffer: ArrayBuffer, label: string) => void;
    syncTheme: (dark: boolean) => void;
    wake: () => void;
  } | null>(null);

  // Observe light/dark theme toggle dynamically
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const observer = new MutationObserver(() => {
      const dark = document.documentElement.classList.contains('dark');
      setIsDark(dark);
      isDarkRef.current = dark;
      actionsRef.current?.syncTheme(dark);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  // Sync explode slider
  useEffect(() => {
    explodeTargetRef.current = explodeValue / 100;
    actionsRef.current?.wake();
  }, [explodeValue]);

  // Sync auto-rotate
  useEffect(() => {
    autoRotateRef.current = autoRotate;
    actionsRef.current?.wake();
  }, [autoRotate]);

  // Keyboard shortcut H to toggle Cinema / Zen HUD dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'h' || e.key === 'H') {
        setIsDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let frameId = 0;
    let timeoutId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let isSoftwareGl = false;

    const initialW = Math.max(container.clientWidth, 320);
    const initialH = Math.max(container.clientHeight, 280);

    // Detect software WebGL via renderer string (cost-only gating)
    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2');
    if (probeGl) {
      try {
        const ext = probeGl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probeGl.RENDERER;
        const gpu = String(probeGl.getParameter(param) || '');
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        isSoftwareGl = false;
      } finally {
        probeGl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } else {
      setLoadError('Browser belum mendukung WebGL untuk menampilkan scene 3D.');
      setIsLoading(false);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setLoadError('Perangkat tidak dapat menginisialisasi renderer WebGL.');
      setIsLoading(false);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setSize(initialW, initialH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Procedural RoomEnvironment studio reflections
    let envRT: THREE.WebGLRenderTarget | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    } catch {
      // Safe fallback without IBL if PMREM unavailable
    }

    const camera = new THREE.PerspectiveCamera(36, initialW / initialH, 0.1, 60);
    const defaultPreset = CAMERA_PRESETS[0];
    camera.position.set(...defaultPreset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...defaultPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 8.4;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI / 2.02;
    controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
    controls.autoRotateSpeed = 0.85;
    controls.update();

    // Studio 3-point warm/cool lighting rig
    const hemiLight = new THREE.HemisphereLight(0xf6f8ff, 0x8f6b54, isDarkRef.current ? 0.95 : 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1df, 2.35);
    keyLight.position.set(4.5, 6.2, 4.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -3.4;
      keyLight.shadow.camera.right = 3.4;
      keyLight.shadow.camera.top = 3.4;
      keyLight.shadow.camera.bottom = -3.4;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdce8ff, 0.82);
    fillLight.position.set(-4.2, 2.8, -2.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffb380, 0.95);
    rimLight.position.set(0.6, 3.0, -4.6);
    scene.add(rimLight);

    // Subtle soft contact shadow disc beneath plinth
    const shadowTex = createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: isDarkRef.current ? 0.65 : 0.42,
    });
    const shadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.004;
    scene.add(shadowPlane);

    // Model root & animation state
    let currentModel: THREE.Group | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    let explodeEntries: ExplodeEntry[] = [];
    let currentExplode = 0;
    const shellMaterials: THREE.MeshStandardMaterial[] = [];
    const targetCamPos = new THREE.Vector3(...defaultPreset.position);
    const targetLookAt = new THREE.Vector3(...defaultPreset.target);
    let camTransitionActive = false;

    const loader = new GLTFLoader();

    const disposeObjectTree = (root: THREE.Object3D | null) => {
      if (!root) return;
      const geos = new Set<THREE.BufferGeometry>();
      const mats = new Set<THREE.Material>();
      root.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (mesh.geometry) geos.add(mesh.geometry);
          const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          list.forEach((m) => m && mats.add(m));
        }
      });
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    };

    const registerModel = (root: THREE.Group, animations: THREE.AnimationClip[], custom: boolean) => {
      if (currentModel) {
        scene.remove(currentModel);
        disposeObjectTree(currentModel);
        currentModel = null;
      }
      if (mixer) {
        mixer.stopAllAction();
        mixer = null;
      }
      shellMaterials.length = 0;
      explodeEntries = [];
      currentExplode = 0;

      // Normalize & seat model flush at y = 0
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      if (custom && size.length() > 0.001) {
        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = 2.8 / maxDim;
        root.scale.setScalar(scale);
        root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
      } else {
        root.position.set(-center.x, -box.min.y, -center.z);
      }

      const seenMats = new Set<THREE.MeshStandardMaterial>();
      root.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = !isSoftwareGl;
          mesh.receiveShadow = !isSoftwareGl;
          if (mesh.name.startsWith('pos_shell_') || mesh.name === 'studio_plinth_rim') {
            const mat = mesh.material as THREE.MeshStandardMaterial;
            if (mat && mat.isMeshStandardMaterial && !seenMats.has(mat)) {
              seenMats.add(mat);
              shellMaterials.push(mat);
            }
          }
          // Capture named shell material variants from GLTF
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (
            mat &&
            mat.isMeshStandardMaterial &&
            !seenMats.has(mat) &&
            (mat.name === 'mat_accent_shell' ||
              mat.name === 'mat_plinth_rim' ||
              mat.name === 'mat_screen_orange' ||
              mat.name === 'mat_cup_sleeve')
          ) {
            seenMats.add(mat);
            shellMaterials.push(mat);
          }
        }
      });

      // Register exploded-view offsets for DelPOS counter parts
      if (!custom) {
        const offsets: Record<string, [number, number, number]> = {
          part_pos_display: [0, 0.72, -0.14],
          part_pos_stand: [0, 0.25, -0.22],
          part_receipt_printer: [0.58, 0.24, 0.18],
          part_nfc_reader: [0, 0.16, 0.56],
          part_coffee_cup: [-0.52, 0.2, 0.2],
        };
        Object.entries(offsets).forEach(([name, off]) => {
          const node = root.getObjectByName(name);
          if (node) {
            explodeEntries.push({
              node,
              basePos: node.position.clone(),
              offset: new THREE.Vector3(...off),
            });
          }
        });
      }

      scene.add(root);
      currentModel = root;

      if (animations && animations.length > 0) {
        mixer = new THREE.AnimationMixer(root);
        animations.forEach((clip) => mixer?.clipAction(clip).play());
      }

      // Apply currently selected finish
      applyFinishInternal(finishRef.current);

      if (!isSoftwareGl) {
        try {
          renderer.compile(scene, camera);
        } catch {
          // ignore pre-warm error on restricted GPUs
        }
      }

      setIsLoading(false);
      setLoadError(null);
      requestRender();
    };

    const applyFinishInternal = (swatch: FinishSwatch) => {
      _targetColor.set(swatch.hex);
      shellMaterials.forEach((mat) => {
        mat.color.copy(_targetColor);
        if (mat.name === 'mat_screen_orange') {
          mat.emissive.copy(_targetColor).multiplyScalar(0.45);
        }
        if (mat.name !== 'mat_cup_sleeve' && mat.name !== 'mat_screen_orange') {
          mat.roughness = swatch.roughness;
          mat.metalness = swatch.metalness;
        }
        mat.needsUpdate = true;
      });
    };

    const loadUrl = (url: string, label: string, custom: boolean) => {
      setIsLoading(true);
      setLoadError(null);
      setActiveModelName(label);
      setIsCustomModel(custom);
      loader.load(
        url,
        (gltf) => {
          if (disposed) return;
          registerModel(gltf.scene, gltf.animations, custom);
        },
        undefined,
        () => {
          if (disposed) return;
          setLoadError('Model GLTF gagal dimuat. Pastikan file berformat .glb atau .gltf valid.');
          setIsLoading(false);
        }
      );
    };

    const loadBuffer = (buffer: ArrayBuffer, label: string) => {
      setIsLoading(true);
      setLoadError(null);
      setActiveModelName(label);
      setIsCustomModel(true);
      loader.parse(
        buffer,
        '',
        (gltf) => {
          if (disposed) return;
          registerModel(gltf.scene, gltf.animations, true);
          setExplodeValue(0);
        },
        () => {
          if (disposed) return;
          setLoadError('File GLB/GLTF tidak dapat dibaca. Coba file lain.');
          setIsLoading(false);
        }
      );
    };

    // Frame pacing helper for software WebGL
    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        timeoutId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          timeoutId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          timeoutId = window.setTimeout(cb, 80);
        }
      };
      timeoutId = window.setTimeout(poll, 5);
    };

    let lastFrameTime = performance.now();
    let keepAlive = false;

    const renderFrame = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastFrameTime) / 1000, 0.06);
      lastFrameTime = now;

      let needsAnotherFrame = false;

      if (mixer) {
        mixer.update(dt);
        needsAnotherFrame = true;
      }

      // Smooth damped camera preset transition
      if (camTransitionActive) {
        camera.position.lerp(targetCamPos, 1 - Math.exp(-6.5 * dt));
        controls.target.lerp(targetLookAt, 1 - Math.exp(-6.5 * dt));
        if (
          camera.position.distanceTo(targetCamPos) < 0.015 &&
          controls.target.distanceTo(targetLookAt) < 0.015
        ) {
          camera.position.copy(targetCamPos);
          controls.target.copy(targetLookAt);
          camTransitionActive = false;
        } else {
          needsAnotherFrame = true;
        }
      }

      // Smooth damped exploded-view separation
      if (Math.abs(explodeTargetRef.current - currentExplode) > 0.002) {
        currentExplode = THREE.MathUtils.damp(currentExplode, explodeTargetRef.current, 7, dt);
        explodeEntries.forEach(({ node, basePos, offset }) => {
          _tmpVec.copy(offset).multiplyScalar(currentExplode);
          node.position.copy(basePos).add(_tmpVec);
        });
        needsAnotherFrame = true;
      }

      // Subtle floating hover on NFC tap card inside DelPOS model
      if (currentModel && !isSoftwareGl) {
        const tapCard = currentModel.getObjectByName('pos_shell_tap_card');
        if (tapCard) {
          tapCard.position.y = 0.24 + Math.sin(now * 0.0022) * 0.025;
          needsAnotherFrame = true;
        }
      }

      controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
      if (controls.autoRotate) {
        needsAnotherFrame = true;
      }
      const changed = controls.update();
      if (changed && !isSoftwareGl) {
        needsAnotherFrame = true;
      }

      renderer.render(scene, camera);

      const done = () => {
        renderBusy = false;
        if (renderDirty || needsAnotherFrame || keepAlive) {
          keepAlive = false;
          requestRender();
        }
      };

      if (isSoftwareGl) {
        afterDraw(done);
      } else {
        done();
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      renderDirty = false;
      frameId = window.requestAnimationFrame(renderFrame);
    };

    controls.addEventListener('start', () => {
      // Cancel scripted camera transition immediately when user grabs the model
      camTransitionActive = false;
      requestRender();
    });
    controls.addEventListener('change', () => {
      requestRender();
    });

    // Throttled pointer hover raycasting for clean part name inspection
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let lastRaycast = 0;

    const handlePointerMove = (e: PointerEvent) => {
      if (!currentModel || isSoftwareGl) return;
      const now = performance.now();
      if (now - lastRaycast < 55) return;
      lastRaycast = now;

      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObject(currentModel, true);
      const label = hits.length > 0 ? resolvePartLabel(hits[0].object) : null;
      setHoveredPart((prev) => (prev === label ? prev : label));
      renderer.domElement.style.cursor = label ? 'grab' : 'grab';
    };

    const handlePointerLeave = () => {
      setHoveredPart(null);
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove, { passive: true });
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(entry.contentRect.width, 200);
      const h = Math.max(entry.contentRect.height, 200);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setLoadError('Koneksi WebGL terputus sementara.');
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    // Expose imperative controls cleanly to React UI buttons
    actionsRef.current = {
      applyPreset: (preset: CameraPreset) => {
        targetCamPos.set(...preset.position);
        targetLookAt.set(...preset.target);
        camTransitionActive = true;
        keepAlive = true;
        requestRender();
      },
      applyFinish: (swatch: FinishSwatch) => {
        applyFinishInternal(swatch);
        requestRender();
      },
      loadUrl,
      loadBuffer,
      syncTheme: (dark: boolean) => {
        hemiLight.intensity = dark ? 0.95 : 1.15;
        shadowMat.opacity = dark ? 0.65 : 0.42;
        requestRender();
      },
      wake: () => {
        keepAlive = true;
        requestRender();
      },
    };

    // Load default bundled GLTF/GLB binary model
    loadUrl('/models/delpos-terminal.glb', 'DelPOS Counter (GLB)', false);

    return () => {
      disposed = true;
      actionsRef.current = null;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(timeoutId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      if (mixer) mixer.stopAllAction();
      disposeObjectTree(currentModel);
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      if (envRT) envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handlePresetClick = useCallback((preset: CameraPreset) => {
    setActivePreset(preset.id);
    actionsRef.current?.applyPreset(preset);
  }, []);

  const handleFinishClick = useCallback((swatch: FinishSwatch) => {
    setActiveFinish(swatch.id);
    finishRef.current = swatch;
    actionsRef.current?.applyFinish(swatch);
  }, []);

  const handleResetDefault = useCallback(() => {
    setActivePreset('hero');
    setExplodeValue(0);
    setActiveFinish('orange_peel');
    finishRef.current = FINISH_SWATCHES[0];
    if (isCustomModel) {
      actionsRef.current?.loadUrl('/models/delpos-terminal.glb', 'DelPOS Counter (GLB)', false);
    } else {
      actionsRef.current?.applyFinish(FINISH_SWATCHES[0]);
      actionsRef.current?.applyPreset(CAMERA_PRESETS[0]);
    }
  }, [isCustomModel]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        actionsRef.current?.loadBuffer(reader.result, file.name);
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  return (
    <section
      id="interactive-3d-showcase"
      className="relative rounded-3xl matte-surface overflow-hidden"
      style={{
        background: isDark
          ? 'radial-gradient(ellipse 80% 70% at 50% 42%, #242126 0%, #16171C 58%, #111216 100%)'
          : 'radial-gradient(ellipse 80% 70% at 50% 40%, #FFF7ED 0%, #F8F4EE 56%, #EFECE6 100%)',
      }}
    >
      {/* Hidden GLB/GLTF File Picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Dedicated Isolated WebGL Viewport Container */}
      <div
        ref={mountRef}
        className="relative h-[360px] sm:h-[420px] lg:h-[450px] w-full cursor-grab active:cursor-grabbing"
      />

      {/* Minimal Top-Left Spec Label (Zero Side-Panel Clutter, Zero Pulsating Dots) */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-start justify-between gap-3 z-10">
        <div
          className="inline-flex items-center gap-2.5 rounded-2xl px-3.5 py-2 border shadow-xs"
          style={{
            backgroundColor: isDark ? 'rgba(20, 22, 28, 0.88)' : 'rgba(255, 255, 255, 0.9)',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(15, 23, 42, 0.08)',
          }}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white shrink-0">
            <Box className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-white leading-tight truncate max-w-[200px] sm:max-w-[260px]">
              {activeModelName}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-tight mt-0.5">
              {hoveredPart ? hoveredPart : 'Geser untuk putar · Scroll untuk zoom'}
            </p>
          </div>
        </div>
      </div>

      {/* Loading / Error State Overlay */}
      {isLoading && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2.5 z-20">
          <BrandLottieLoader size="md" variant={isDark ? 'white' : 'brand'} />
          <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
            Memuat model 3D GLTF...
          </span>
        </div>
      )}

      {loadError && !isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center z-20">
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{loadError}</p>
          <button
            type="button"
            onClick={handleResetDefault}
            className="rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-700 transition-colors cursor-pointer"
          >
            Muat ulang model
          </button>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Cinema / Zen Mode Toggle, No backdrop-blur over WebGL) */}
      <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[min(860px,94%)] w-max">
        <button
          id="toggle-3d-dock-btn"
          type="button"
          onClick={() => setIsDockOpen((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium border shadow-xs transition-colors cursor-pointer"
          style={{
            backgroundColor: isDark ? 'rgba(22, 24, 30, 0.92)' : 'rgba(255, 255, 255, 0.94)',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.1)',
            color: isDark ? '#E4E4E7' : '#334155',
          }}
        >
          {isDockOpen ? (
            <>
              <ChevronDown className="h-3 w-3" />
              <span>Sembunyikan kontrol</span>
            </>
          ) : (
            <>
              <ChevronUp className="h-3 w-3" />
              <span>Kontrol 3D</span>
            </>
          )}
        </button>

        <div
          className={`overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isDockOpen ? 'max-h-[160px] opacity-100 translate-y-0' : 'max-h-0 opacity-0 translate-y-3 pointer-events-none'
          }`}
        >
          <div
            className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-2xl border px-3.5 py-2.5 shadow-[0_14px_32px_-12px_rgba(15,23,42,0.22)]"
            style={{
              backgroundColor: isDark ? 'rgba(20, 22, 28, 0.94)' : 'rgba(255, 255, 255, 0.96)',
              borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.09)',
            }}
          >
            {/* Camera Presets */}
            <div className="flex items-center gap-1">
              {CAMERA_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activePreset === preset.id
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-white/10'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <span aria-hidden="true" className="hidden sm:block h-4 w-px bg-slate-200 dark:bg-white/12" />

            {/* Material Finish Swatches */}
            <div className="flex items-center gap-1.5" role="group" aria-label="Warna material 3D">
              {FINISH_SWATCHES.map((sw) => {
                const selected = activeFinish === sw.id;
                return (
                  <button
                    key={sw.id}
                    type="button"
                    title={sw.label}
                    aria-label={`Warna ${sw.label}`}
                    onClick={() => handleFinishClick(sw)}
                    className={`h-5 w-5 rounded-full transition-transform cursor-pointer ${
                      selected
                        ? 'scale-110 ring-2 ring-orange-500 ring-offset-2 ring-offset-white dark:ring-offset-[#14161C]'
                        : 'hover:scale-105 opacity-85 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                );
              })}
            </div>

            {/* Exploded View Slider (shown for bundled multi-part POS counter) */}
            {!isCustomModel && (
              <>
                <span aria-hidden="true" className="hidden md:block h-4 w-px bg-slate-200 dark:bg-white/12" />
                <label className="inline-flex items-center gap-2 text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                  <Layers className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={explodeValue}
                    onChange={(e) => setExplodeValue(Number(e.target.value))}
                    aria-label="Pisahkan komponen 3D"
                    className="w-16 sm:w-20 accent-orange-600 cursor-pointer"
                  />
                </label>
              </>
            )}

            <span aria-hidden="true" className="hidden sm:block h-4 w-px bg-slate-200 dark:bg-white/12" />

            {/* Auto-Rotate, Reset & Upload Custom GLB/GLTF */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                title={autoRotate ? 'Hentikan putar otomatis' : 'Aktifkan putar otomatis'}
                aria-label="Putar otomatis"
                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                  autoRotate
                    ? 'bg-orange-500/15 text-orange-700 dark:bg-orange-500/25 dark:text-orange-300'
                    : 'text-slate-500 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-white/10'
                }`}
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleResetDefault}
                title="Reset tampilan 3D"
                aria-label="Reset tampilan 3D"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-zinc-200 hover:border-orange-300 hover:text-orange-700 dark:hover:border-orange-400/50 dark:hover:text-orange-300 transition-colors cursor-pointer whitespace-nowrap"
                title="Unggah model 3D berformat .glb atau .gltf"
              >
                <Upload className="h-3 w-3" />
                <span>Ganti GLTF</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default InteractivePos3DScene;
