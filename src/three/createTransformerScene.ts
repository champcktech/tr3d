import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  DEFAULT_CAMERA_POS,
  DEFAULT_CAMERA_TARGET,
  HV_BUSHING_CAMERA_POS,
  HV_BUSHING_CAMERA_TARGET,
  HV_BUSHING_PARTS_DATA,
  LV_BUSHING_1000_CAMERA_POS,
  LV_BUSHING_1000_CAMERA_TARGET,
  LV_BUSHING_1000_PARTS_DATA,
  LV_BUSHING_630_CAMERA_POS,
  LV_BUSHING_630_CAMERA_TARGET,
  LV_BUSHING_630_PARTS_DATA,
  LV_BUSHING_CAMERA_POS,
  LV_BUSHING_CAMERA_TARGET,
  LV_BUSHING_PARTS_DATA,
  PARTS_DATA,
  SINGLE_PHASE_CAMERA_POS,
  SINGLE_PHASE_CAMERA_TARGET,
  SINGLE_PHASE_PARTS_DATA,
  type TransformerPart,
  type TransformerType,
} from '../data/parts';
import { buildHvBushingAssembly } from './buildHvBushingAssembly';
import { buildLvBushing1000Assembly } from './buildLvBushing1000Assembly';
import { buildLvBushing630Assembly } from './buildLvBushing630Assembly';
import { buildLvBushingAssembly } from './buildLvBushingAssembly';
import { buildSinglePhaseTransformer } from './buildSinglePhaseTransformer';
import { buildThreePhaseTransformer } from './buildThreePhaseTransformer';

export interface TransformerSceneCallbacks {
  onSelectPart: (partId: string) => void;
  onWebGLContextLost?: () => void;
  onWebGLContextRestored?: () => void;
  onAutoRotateChanged?: (active: boolean) => void;
}

export interface TransformerSceneController {
  setModelType: (type: TransformerType) => void;
  setCutaway: (enabled: boolean) => void;
  setShowOil: (visible: boolean) => void;
  setShowLabels: (visible: boolean) => void;
  setAutoRotate: (enabled: boolean) => void;
  setHighlightGaskets: (highlighted: boolean) => void;
  setExplodeFactor: (factor: number) => void;
  focusPart: (partId: string) => void;
  setActivePart: (partId: string | null) => void;
  resetView: () => void;
  registerLabelElement: (partId: string, el: HTMLButtonElement | null) => void;
  dispose: () => void;
}

const _tempVec = new THREE.Vector3();
const _pointer = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createWindingTextures(maxAnisotropy: number): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 256;
  colorCanvas.height = 256;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d')!;

  const stripeH = 8;
  for (let y = 0; y < 256; y += stripeH) {
    const cGrad = cCtx.createLinearGradient(0, y, 0, y + stripeH);
    cGrad.addColorStop(0, '#783010');
    cGrad.addColorStop(0.25, '#c25e22');
    cGrad.addColorStop(0.5, '#ea7b34');
    cGrad.addColorStop(0.75, '#b8531b');
    cGrad.addColorStop(1, '#68270c');
    cCtx.fillStyle = cGrad;
    cCtx.fillRect(0, y, 256, stripeH);

    const bGrad = bCtx.createLinearGradient(0, y, 0, y + stripeH);
    bGrad.addColorStop(0, '#181818');
    bGrad.addColorStop(0.5, '#f2f2f2');
    bGrad.addColorStop(1, '#181818');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(0, y, 256, stripeH);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(1, 3);
  colorMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 3);
  bumpMap.anisotropy = maxAnisotropy;

  return { colorMap, bumpMap };
}

function createCoreLaminationTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? '#55657a' : '#334155';
    ctx.fillRect(0, y, 128, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.14)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTransformerScene(
  container: HTMLDivElement,
  callbacks: TransformerSceneCallbacks
): TransformerSceneController {
  const isSoftwareGl = detectSoftwareWebGL();
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf1f5f9);
  scene.fog = new THREE.Fog(0xf1f5f9, 13, 30);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
  camera.position.set(...DEFAULT_CAMERA_POS);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  // Studio environment reflections (RoomEnvironment)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
  scene.environment = envTarget.texture;
  roomEnv.dispose();
  pmremGenerator.dispose();

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.065;
  controls.target.set(...DEFAULT_CAMERA_TARGET);
  controls.minDistance = 2.1;
  controls.maxDistance = 16.0;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  controls.autoRotateSpeed = 1.65;

  // 3-point warm/cool studio lighting
  const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 0.9);
  hemiLight.position.set(0, 15, 0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff7ea, 1.3);
  keyLight.position.set(6, 10.5, 7);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 26;
  const shadowBound = 5.2;
  keyLight.shadow.camera.left = -shadowBound;
  keyLight.shadow.camera.right = shadowBound;
  keyLight.shadow.camera.top = shadowBound;
  keyLight.shadow.camera.bottom = -shadowBound;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.55);
  fillLight.position.set(-7, 5, -5);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.45);
  rimLight.position.set(0, 6.5, -8);
  scene.add(rimLight);

  // Grounding plane, soft contact shadow & subtle grid
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.ShadowMaterial({ opacity: 0.16 })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);

  const contactShadowTex = createContactShadowTexture();
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 3.8),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.004, 0);
  scene.add(contactShadow);

  const gridHelper = new THREE.GridHelper(18, 24, 0xcbd5e1, 0xe2e8f0);
  gridHelper.position.y = 0.002;
  const gridMat = gridHelper.material as THREE.Material;
  gridMat.polygonOffset = true;
  gridMat.polygonOffsetFactor = -1;
  gridMat.polygonOffsetUnits = -1;
  scene.add(gridHelper);

  // Textures & PBR Materials
  const windingTex = createWindingTextures(maxAnisotropy);
  const coreTex = createCoreLaminationTexture(maxAnisotropy);

  const matDarkSteel = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.36,
  });
  const matCoreSteel = new THREE.MeshStandardMaterial({
    color: 0x718096,
    map: coreTex,
    metalness: 0.8,
    roughness: 0.34,
  });
  const matCopperOuter = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: windingTex.colorMap,
    bumpMap: windingTex.bumpMap,
    bumpScale: 0.032,
    metalness: 0.82,
    roughness: 0.28,
    side: THREE.DoubleSide,
  });
  const matCopperInner = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    metalness: 0.78,
    roughness: 0.36,
  });
  const matPressboard = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.85,
    metalness: 0.02,
  });
  const matBrass = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    metalness: 0.92,
    roughness: 0.2,
  });
  const matPorcelain = new THREE.MeshStandardMaterial({
    color: 0x5c2c16,
    metalness: 0.06,
    roughness: 0.16,
  });
  const matOil = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.3,
    roughness: 0.08,
    metalness: 0.0,
    depthWrite: false,
  });
  const matSilver = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.88,
    roughness: 0.24,
  });
  const matCutFrame = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.42,
    metalness: 0.25,
  });
  const matGasket = new THREE.MeshStandardMaterial({
    color: 0x181b20,
    roughness: 0.9,
    metalness: 0.04,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });

  // Helper to attach shadows & tag meshes for raycasting
  const clickableMeshes: THREE.Object3D[] = [];
  function prepMesh<T extends THREE.Mesh>(
    mesh: T,
    partId: string,
    cast = true,
    receive = true,
    clickable = true
  ): T {
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    mesh.userData.partId = partId;
    if (clickable) {
      clickableMeshes.push(mesh);
    }
    return mesh;
  }

  // Build 3-Phase Hermetically-Sealed 250 kVA Corrugated-Fin Transformer (16 parts)
  const threePhaseRig = buildThreePhaseTransformer({
    maxAnisotropy,
    matDarkSteel,
    matCoreSteel,
    matCopperOuter,
    matCopperInner,
    matPressboard,
    matBrass,
    matPorcelain,
    matOil,
    matSilver,
    matGasket,
    matCutFrame,
    prepMesh,
  });
  threePhaseRig.group.visible = true;
  scene.add(threePhaseRig.group);

  // Build Single-Phase Cylindrical PEA Transformer (15 parts)
  const singlePhaseRig = buildSinglePhaseTransformer({
    maxAnisotropy,
    matDarkSteel,
    matCoreSteel,
    matCopperOuter,
    matCopperInner,
    matPressboard,
    matBrass,
    matPorcelain,
    matOil,
    matSilver,
    matGasket,
    matCutFrame,
    prepMesh,
  });
  singlePhaseRig.group.visible = false;
  scene.add(singlePhaseRig.group);

  // Build Exploded HV Bushing Assembly (3 parts from image_98598cb3.png)
  const hvBushingRig = buildHvBushingAssembly({
    maxAnisotropy,
    matPorcelain,
    matGasket,
    matSilver,
    prepMesh,
  });
  hvBushingRig.group.visible = false;
  scene.add(hvBushingRig.group);

  // Build Exploded LV Bushing 250 A Assembly (50-160 kVA, 5 parts)
  const lvBushingRig = buildLvBushingAssembly({
    maxAnisotropy,
    matPorcelain,
    matGasket,
    matSilver,
    matBrass,
    prepMesh,
  });
  lvBushingRig.group.visible = false;
  scene.add(lvBushingRig.group);

  // Build Exploded LV Bushing 630 A Assembly (250-315 kVA, 5 parts)
  const lvBushing630Rig = buildLvBushing630Assembly({
    maxAnisotropy,
    matPorcelain,
    matGasket,
    matSilver,
    matBrass,
    prepMesh,
  });
  lvBushing630Rig.group.visible = false;
  scene.add(lvBushing630Rig.group);

  // Build Exploded LV Bushing 1000 A Assembly (500 kVA+, 32 mm stud, 4 parts)
  const lvBushing1000Rig = buildLvBushing1000Assembly({
    maxAnisotropy,
    matPorcelain,
    matGasket,
    matSilver,
    matBrass,
    prepMesh,
  });
  lvBushing1000Rig.group.visible = false;
  scene.add(lvBushing1000Rig.group);

  // Pre-compile shaders on hardware GPUs to prevent first-interaction hitch
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // ==========================================
  // Label Projection & Coalesced Render Loop
  // ==========================================
  const partMap = new Map<string, TransformerPart>(
    [
      ...PARTS_DATA,
      ...SINGLE_PHASE_PARTS_DATA,
      ...HV_BUSHING_PARTS_DATA,
      ...LV_BUSHING_PARTS_DATA,
      ...LV_BUSHING_630_PARTS_DATA,
      ...LV_BUSHING_1000_PARTS_DATA,
    ].map((p) => [p.id, p])
  );
  const labelElements = new Map<string, HTMLButtonElement>();
  let currentModelType: TransformerType = 'three_phase';
  let showLabels = true;
  let autoRotate = false;
  let highlightGaskets = false;
  let currentExplode = 1;
  let targetExplode = 1;
  let activePartId: string | null = null;
  let camGoalPos: THREE.Vector3 | null = null;
  let camGoalTarget: THREE.Vector3 | null = null;

  const getCameraDefaults = (type: TransformerType) => {
    if (type === 'three_phase') {
      return { pos: DEFAULT_CAMERA_POS, target: DEFAULT_CAMERA_TARGET };
    }
    if (type === 'single_phase') {
      return { pos: SINGLE_PHASE_CAMERA_POS, target: SINGLE_PHASE_CAMERA_TARGET };
    }
    if (type === 'hv_bushing') {
      return { pos: HV_BUSHING_CAMERA_POS, target: HV_BUSHING_CAMERA_TARGET };
    }
    if (type === 'lv_bushing') {
      return { pos: LV_BUSHING_CAMERA_POS, target: LV_BUSHING_CAMERA_TARGET };
    }
    if (type === 'lv_bushing_630') {
      return { pos: LV_BUSHING_630_CAMERA_POS, target: LV_BUSHING_630_CAMERA_TARGET };
    }
    return { pos: LV_BUSHING_1000_CAMERA_POS, target: LV_BUSHING_1000_CAMERA_TARGET };
  };

  const syncGasketMaterial = () => {
    if (highlightGaskets) {
      matGasket.color.setHex(0xf97316);
      matGasket.emissive.setHex(0xc2410c);
      matGasket.emissiveIntensity = 0.55;
      matGasket.roughness = 0.5;
    } else {
      matGasket.color.setHex(0x181b20);
      matGasket.emissive.setHex(0x000000);
      matGasket.emissiveIntensity = 0;
      matGasket.roughness = 0.9;
    }
  };

  let disposed = false;
  let frameId = 0;
  let renderBusy = false;
  let renderDirty = false;
  let lastTimestamp = performance.now();

  const updateLabels = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    labelElements.forEach((el, partId) => {
      if (!showLabels) {
        el.style.display = 'none';
        return;
      }
      const part = partMap.get(partId);
      if (!part) return;
      const gotDynamic =
        (currentModelType === 'hv_bushing' &&
          hvBushingRig.getLabelPosition(partId, _tempVec)) ||
        (currentModelType === 'lv_bushing' &&
          lvBushingRig.getLabelPosition(partId, _tempVec)) ||
        (currentModelType === 'lv_bushing_630' &&
          lvBushing630Rig.getLabelPosition(partId, _tempVec)) ||
        (currentModelType === 'lv_bushing_1000' &&
          lvBushing1000Rig.getLabelPosition(partId, _tempVec));
      if (!gotDynamic) {
        _tempVec.set(part.labelPos[0], part.labelPos[1], part.labelPos[2]);
      }
      _tempVec.project(camera);
      if (_tempVec.z > 1 || _tempVec.z < -1) {
        el.style.display = 'none';
      } else {
        const x = (_tempVec.x * 0.5 + 0.5) * w;
        const y = (-_tempVec.y * 0.5 + 0.5) * h;
        el.style.display = 'flex';
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.classList.toggle('is-active', activePartId === partId);
      }
    });
  };

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function stepAndRender(now: number): boolean {
    const delta = Math.min((now - lastTimestamp) / 1000, 0.1);
    lastTimestamp = now;

    let keepGoing = false;

    if (Math.abs(currentExplode - targetExplode) > 0.001) {
      if (isSoftwareGl) {
        currentExplode = targetExplode;
      } else {
        currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 8.5, delta);
        if (Math.abs(currentExplode - targetExplode) < 0.002) {
          currentExplode = targetExplode;
        } else {
          keepGoing = true;
        }
      }
      hvBushingRig.setExplodeFactor(currentExplode);
      lvBushingRig.setExplodeFactor(currentExplode);
      lvBushing630Rig.setExplodeFactor(currentExplode);
      lvBushing1000Rig.setExplodeFactor(currentExplode);
    }

    if (camGoalPos && camGoalTarget) {
      if (isSoftwareGl) {
        camera.position.copy(camGoalPos);
        controls.target.copy(camGoalTarget);
        camGoalPos = null;
        camGoalTarget = null;
      } else {
        const lambda = 6.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camGoalPos.x, lambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camGoalPos.y, lambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camGoalPos.z, lambda, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, camGoalTarget.x, lambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, camGoalTarget.y, lambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, camGoalTarget.z, lambda, delta);

        if (
          camera.position.distanceTo(camGoalPos) < 0.025 &&
          controls.target.distanceTo(camGoalTarget) < 0.025
        ) {
          camera.position.copy(camGoalPos);
          controls.target.copy(camGoalTarget);
          camGoalPos = null;
          camGoalTarget = null;
        } else {
          keepGoing = true;
        }
      }
    }

    const prevX = camera.position.x;
    const prevY = camera.position.y;
    const prevZ = camera.position.z;
    controls.update();

    if (autoRotate && !isSoftwareGl) {
      keepGoing = true;
    } else if (!isSoftwareGl && controls.enableDamping) {
      const moved =
        Math.abs(camera.position.x - prevX) +
        Math.abs(camera.position.y - prevY) +
        Math.abs(camera.position.z - prevZ);
      if (moved > 0.0005) {
        keepGoing = true;
      }
    }

    renderer.render(scene, camera);
    updateLabels();

    return keepGoing;
  }

  function requestRender() {
    if (disposed) return;
    if (renderBusy) {
      renderDirty = true;
      return;
    }
    renderBusy = true;
    frameId = requestAnimationFrame((now) => {
      if (disposed) return;
      renderDirty = false;
      const keepGoing = stepAndRender(now);
      const done = () => {
        renderBusy = false;
        if (!disposed && (renderDirty || keepGoing)) {
          requestRender();
        }
      };
      if (isSoftwareGl) {
        afterDraw(done);
      } else {
        done();
      }
    });
  }

  // Interaction listeners
  const onControlStart = () => {
    camGoalPos = null;
    camGoalTarget = null;
  };
  const onControlChange = () => {
    requestRender();
  };
  controls.addEventListener('start', onControlStart);
  controls.addEventListener('change', onControlChange);

  // Direct 3D part click detection (ignoring orbit drags)
  const raycaster = new THREE.Raycaster();
  let pointerDownX = 0;
  let pointerDownY = 0;

  const onPointerDown = (e: PointerEvent) => {
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
  };

  const onPointerUp = (e: PointerEvent) => {
    const dx = e.clientX - pointerDownX;
    const dy = e.clientY - pointerDownY;
    if (dx * dx + dy * dy > 25) return; // Dragged camera, not a click

    const rect = renderer.domElement.getBoundingClientRect();
    _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(_pointer, camera);
    const hits = raycaster.intersectObjects(clickableMeshes, false);
    for (const hit of hits) {
      // Ensure object and all ancestor groups are visible
      let node: THREE.Object3D | null = hit.object;
      let allVisible = true;
      while (node) {
        if (!node.visible) {
          allVisible = false;
          break;
        }
        node = node.parent;
      }
      if (!allVisible) continue;
      const partId = hit.object.userData.partId as string | undefined;
      if (partId && partMap.has(partId)) {
        callbacks.onSelectPart(partId);
        return;
      }
    }
  };

  const onResize = () => {
    if (disposed) return;
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    requestRender();
  };

  const onContextLost = (e: Event) => {
    e.preventDefault();
    callbacks.onWebGLContextLost?.();
  };
  const onContextRestored = () => {
    callbacks.onWebGLContextRestored?.();
    requestRender();
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false);
  window.addEventListener('resize', onResize);

  // Initial draw
  requestRender();

  return {
    setModelType(type: TransformerType) {
      if (currentModelType === type) return;
      currentModelType = type;
      threePhaseRig.group.visible = type === 'three_phase';
      singlePhaseRig.group.visible = type === 'single_phase';
      hvBushingRig.group.visible = type === 'hv_bushing';
      lvBushingRig.group.visible = type === 'lv_bushing';
      lvBushing630Rig.group.visible = type === 'lv_bushing_630';
      lvBushing1000Rig.group.visible = type === 'lv_bushing_1000';
      if (type === 'three_phase') {
        contactShadow.scale.set(1, 1, 1);
      } else if (type === 'single_phase') {
        contactShadow.scale.set(0.56, 0.85, 1);
      } else {
        contactShadow.scale.set(0.42, 0.64, 1);
      }
      activePartId = null;
      syncGasketMaterial();
      const defaults = getCameraDefaults(type);
      camGoalPos = new THREE.Vector3(...defaults.pos);
      camGoalTarget = new THREE.Vector3(...defaults.target);
      updateLabels();
      requestRender();
    },
    setCutaway(enabled: boolean) {
      threePhaseRig.setCutaway(enabled);
      singlePhaseRig.setCutaway(enabled);
      requestRender();
    },
    setShowOil(visible: boolean) {
      threePhaseRig.setShowOil(visible);
      singlePhaseRig.setShowOil(visible);
      requestRender();
    },
    setShowLabels(visible: boolean) {
      showLabels = visible;
      updateLabels();
      requestRender();
    },
    setAutoRotate(enabled: boolean) {
      autoRotate = enabled && !isSoftwareGl;
      controls.autoRotate = autoRotate;
      if (enabled && isSoftwareGl) {
        // On software WebGL, gently step notice is handled by keeping state consistent
        callbacks.onAutoRotateChanged?.(false);
        return;
      }
      if (autoRotate) {
        camGoalPos = null;
        camGoalTarget = null;
        requestRender();
      }
    },
    setHighlightGaskets(highlighted: boolean) {
      highlightGaskets = highlighted;
      syncGasketMaterial();
      requestRender();
    },
    setExplodeFactor(factor: number) {
      targetExplode = THREE.MathUtils.clamp(factor, 0, 1);
      if (isSoftwareGl) {
        currentExplode = targetExplode;
        hvBushingRig.setExplodeFactor(currentExplode);
        lvBushingRig.setExplodeFactor(currentExplode);
        lvBushing630Rig.setExplodeFactor(currentExplode);
        lvBushing1000Rig.setExplodeFactor(currentExplode);
      }
      requestRender();
    },
    focusPart(partId: string) {
      const part = partMap.get(partId);
      if (!part) return;
      activePartId = partId;
      syncGasketMaterial();
      if (autoRotate) {
        autoRotate = false;
        controls.autoRotate = false;
        callbacks.onAutoRotateChanged?.(false);
      }
      camGoalPos = new THREE.Vector3(...part.camPos);
      camGoalTarget = new THREE.Vector3(...part.target);
      updateLabels();
      requestRender();
    },
    setActivePart(partId: string | null) {
      activePartId = partId;
      syncGasketMaterial();
      updateLabels();
      requestRender();
    },
    resetView() {
      activePartId = null;
      syncGasketMaterial();
      const defaults = getCameraDefaults(currentModelType);
      camGoalPos = new THREE.Vector3(...defaults.pos);
      camGoalTarget = new THREE.Vector3(...defaults.target);
      updateLabels();
      requestRender();
    },
    registerLabelElement(partId: string, el: HTMLButtonElement | null) {
      if (el) {
        labelElements.set(partId, el);
      } else {
        labelElements.delete(partId);
      }
      updateLabels();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('resize', onResize);

      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.InstancedMesh ||
          obj instanceof THREE.Line
        ) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      windingTex.colorMap.dispose();
      windingTex.bumpMap.dispose();
      coreTex.dispose();
      contactShadowTex.dispose();
      threePhaseRig.disposeTextures();
      singlePhaseRig.disposeTextures();
      hvBushingRig.disposeTextures();
      lvBushingRig.disposeTextures();
      lvBushing630Rig.disposeTextures();
      lvBushing1000Rig.disposeTextures();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
