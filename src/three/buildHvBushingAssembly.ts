import * as THREE from 'three';

export interface HvBushingBuildParams {
  maxAnisotropy: number;
  matPorcelain: THREE.MeshStandardMaterial;
  matGasket: THREE.MeshStandardMaterial;
  matSilver: THREE.MeshStandardMaterial;
  prepMesh: <T extends THREE.Mesh>(
    mesh: T,
    partId: string,
    cast?: boolean,
    receive?: boolean,
    clickable?: boolean
  ) => T;
}

export interface HvBushingAssemblyRig {
  group: THREE.Group;
  setExplodeFactor: (factor: number) => void;
  getLabelPosition: (partId: string, out: THREE.Vector3) => boolean;
  disposeTextures: () => void;
}

function createDimensionTextTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 128);

  // Subtle translucent pill background
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(76, 18, 360, 92, 46);
  ctx.fill();
  ctx.stroke();

  // Crisp dimension text
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 50px "Prompt", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Ø 10.5 cm', 256, 65);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function buildPorcelainProfile(): THREE.Vector2[] {
  // Lathe profile matching image_98598cb3.png (centered around local y = 0, height ~2.11)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.088, -1.04),
    new THREE.Vector2(0.21, -1.04),
    new THREE.Vector2(0.235, -1.01),
    // Lower threaded/ribbed tail stem (5 ridges matching photo)
    new THREE.Vector2(0.235, -0.96),
    new THREE.Vector2(0.205, -0.93),
    new THREE.Vector2(0.238, -0.9),
    new THREE.Vector2(0.205, -0.87),
    new THREE.Vector2(0.238, -0.84),
    new THREE.Vector2(0.205, -0.81),
    new THREE.Vector2(0.238, -0.78),
    new THREE.Vector2(0.205, -0.75),
    new THREE.Vector2(0.238, -0.72),
    new THREE.Vector2(0.205, -0.69),
    new THREE.Vector2(0.242, -0.66),
    new THREE.Vector2(0.245, -0.58),
    // Wide mounting flange collar (sits on top of 10.5 cm rubber washer)
    new THREE.Vector2(0.365, -0.575),
    new THREE.Vector2(0.38, -0.555),
    new THREE.Vector2(0.38, -0.425),
    new THREE.Vector2(0.36, -0.405),
    new THREE.Vector2(0.282, -0.4),
    new THREE.Vector2(0.278, -0.17),
    // Shed 1 (largest bottom shed)
    new THREE.Vector2(0.42, -0.13),
    new THREE.Vector2(0.555, -0.075),
    new THREE.Vector2(0.58, -0.03),
    new THREE.Vector2(0.55, 0.02),
    new THREE.Vector2(0.39, 0.05),
    new THREE.Vector2(0.268, 0.08),
    new THREE.Vector2(0.262, 0.31),
    // Shed 2 (middle shed)
    new THREE.Vector2(0.39, 0.35),
    new THREE.Vector2(0.52, 0.405),
    new THREE.Vector2(0.542, 0.448),
    new THREE.Vector2(0.512, 0.495),
    new THREE.Vector2(0.36, 0.525),
    new THREE.Vector2(0.252, 0.555),
    new THREE.Vector2(0.244, 0.77),
    // Shed 3 (top shed)
    new THREE.Vector2(0.355, 0.805),
    new THREE.Vector2(0.468, 0.855),
    new THREE.Vector2(0.488, 0.895),
    new THREE.Vector2(0.455, 0.94),
    new THREE.Vector2(0.32, 0.968),
    new THREE.Vector2(0.215, 0.995),
    // Crown collar
    new THREE.Vector2(0.205, 1.04),
    new THREE.Vector2(0.175, 1.072),
    new THREE.Vector2(0.088, 1.072),
    new THREE.Vector2(0.088, -1.04),
  ];
  return pts;
}

function buildRubberWasherGeometry(): THREE.LatheGeometry {
  // Flat wide ring washer (OD = 10.5 cm scaled to outerR = 0.43, innerR = 0.275, thickness = 0.044)
  const pts = [
    new THREE.Vector2(0.275, -0.022),
    new THREE.Vector2(0.43, -0.022),
    new THREE.Vector2(0.432, -0.015),
    new THREE.Vector2(0.432, 0.015),
    new THREE.Vector2(0.43, 0.022),
    new THREE.Vector2(0.275, 0.022),
    new THREE.Vector2(0.273, 0.015),
    new THREE.Vector2(0.273, -0.015),
    new THREE.Vector2(0.275, -0.022),
  ];
  return new THREE.LatheGeometry(pts, 48);
}

function buildRubberGrommetGeometry(): THREE.LatheGeometry {
  // Small thick rounded black rubber grommet (2-11-005-008-0)
  const pts = [
    new THREE.Vector2(0.048, -0.056),
    new THREE.Vector2(0.095, -0.056),
    new THREE.Vector2(0.125, -0.03),
    new THREE.Vector2(0.132, 0.0),
    new THREE.Vector2(0.122, 0.038),
    new THREE.Vector2(0.092, 0.062),
    new THREE.Vector2(0.048, 0.062),
    new THREE.Vector2(0.045, 0.03),
    new THREE.Vector2(0.045, -0.03),
    new THREE.Vector2(0.048, -0.056),
  ];
  return new THREE.LatheGeometry(pts, 36);
}

function buildHvConnectorBodyGeometry(): THREE.ExtrudeGeometry {
  // Eyebolt clamp body matching left item in image_1fb7cff2.png
  const shape = new THREE.Shape();
  shape.moveTo(-0.115, 0.075);
  shape.lineTo(0.115, 0.075);
  shape.quadraticCurveTo(0.12, 0.145, 0.105, 0.18);
  shape.lineTo(0.098, 0.255);
  shape.absarc(0, 0.255, 0.098, 0, Math.PI, false);
  shape.lineTo(-0.105, 0.18);
  shape.quadraticCurveTo(-0.12, 0.145, -0.115, 0.075);

  // Upper circular eye hole
  const eyeHole = new THREE.Path();
  eyeHole.absarc(0, 0.255, 0.048, 0, Math.PI * 2, true);
  shape.holes.push(eyeHole);

  // Lower arched wire saddle cutout
  const wireSlot = new THREE.Path();
  wireSlot.moveTo(-0.056, 0.102);
  wireSlot.absarc(0, 0.102, 0.056, Math.PI, 0, true);
  wireSlot.lineTo(-0.056, 0.102);
  shape.holes.push(wireSlot);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 24,
  });
  // Center extrusion along Z-axis
  geo.translate(0, 0, -0.06);
  return geo;
}

export function buildHvBushingAssembly(
  params: HvBushingBuildParams
): HvBushingAssemblyRig {
  const { maxAnisotropy, matPorcelain, matGasket, matSilver, prepMesh } = params;
  const group = new THREE.Group();

  // Slightly richer glossy finish dedicated to close-up inspection of porcelain bushing
  const matBushingGlaze = matPorcelain.clone();
  matBushingGlaze.color.setHex(0x4b2210);
  matBushingGlaze.roughness = 0.14;
  matBushingGlaze.metalness = 0.08;

  // Cast galvanized aluminum/steel materials for HV terminal connector
  const matConnectorBody = matSilver.clone();
  matConnectorBody.color.setHex(0xa8aeb6);
  matConnectorBody.metalness = 0.72;
  matConnectorBody.roughness = 0.38;

  const matConnectorBolt = matSilver.clone();
  matConnectorBolt.color.setHex(0x5b636e);
  matConnectorBolt.metalness = 0.82;
  matConnectorBolt.roughness = 0.3;

  // --- #3: HV Porcelain Bushing (2-11-009-016-0) ---
  const porcelainGroup = new THREE.Group();
  const porcelainBaseY = 1.62;
  porcelainGroup.position.set(0, porcelainBaseY, 0);

  const porcelainMesh = prepMesh(
    new THREE.Mesh(new THREE.LatheGeometry(buildPorcelainProfile(), 56), matBushingGlaze),
    'hvb_porcelain'
  );
  porcelainGroup.add(porcelainMesh);
  group.add(porcelainGroup);

  // --- #2: HV Rubber Grommet Seal (2-11-005-008-0) ---
  const grommetGroup = new THREE.Group();
  const grommetMesh = prepMesh(
    new THREE.Mesh(buildRubberGrommetGeometry(), matGasket),
    'hvb_rubber_grommet'
  );
  grommetGroup.add(grommetMesh);
  group.add(grommetGroup);

  // --- #1: HV Terminal Connector (2-11-007-001-0 [1P] / 2-11-007-002-0 [3P]) ---
  const connectorGroup = new THREE.Group();

  const connBody = prepMesh(
    new THREE.Mesh(buildHvConnectorBodyGeometry(), matConnectorBody),
    'hvb_hv_connector'
  );
  connectorGroup.add(connBody);

  // Lower rectangular clamping jaw block
  const connJaw = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.072, 0.165), matConnectorBody),
    'hvb_hv_connector'
  );
  connJaw.position.y = 0.04;
  connectorGroup.add(connJaw);

  // Clamping saddle collar strip between jaw and upper body
  const connBridge = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.022, 0.172), matConnectorBolt),
    'hvb_hv_connector'
  );
  connBridge.position.y = 0.082;
  connectorGroup.add(connBridge);

  // Bottom hex clamping bolt + washer
  const connWasher = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.016, 20), matConnectorBolt),
    'hvb_hv_connector'
  );
  connWasher.position.y = -0.004;
  connectorGroup.add(connWasher);

  const connStud = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.042, 16), matConnectorBolt),
    'hvb_hv_connector'
  );
  connStud.position.y = -0.025;
  connectorGroup.add(connStud);

  const connBolt = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.052, 6), matConnectorBolt),
    'hvb_hv_connector'
  );
  connBolt.position.y = -0.048;
  connectorGroup.add(connBolt);

  group.add(connectorGroup);

  // --- #4: HV Rubber Washer Gasket (2-11-005-012-0, OD 10.5 cm) ---
  const washerGroup = new THREE.Group();
  const washerMesh = prepMesh(
    new THREE.Mesh(buildRubberWasherGeometry(), matGasket),
    'hvb_rubber_washer'
  );
  washerGroup.add(washerMesh);

  // Crisp 3D Ø 10.5 cm dimension caliper around the rubber washer
  const dimGroup = new THREE.Group();
  const dimLineMat = new THREE.LineBasicMaterial({ color: 0x334155 });
  const rOut = 0.432;
  const tickY = -0.135;
  const makeLine = (pts: THREE.Vector3[]) =>
    new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), dimLineMat);

  dimGroup.add(
    makeLine([new THREE.Vector3(-rOut, -0.025, 0), new THREE.Vector3(-rOut, tickY - 0.05, 0)]),
    makeLine([new THREE.Vector3(rOut, -0.025, 0), new THREE.Vector3(rOut, tickY - 0.05, 0)]),
    makeLine([new THREE.Vector3(-rOut, tickY, 0), new THREE.Vector3(rOut, tickY, 0)])
  );

  const dimTex = createDimensionTextTexture(maxAnisotropy);
  const dimLabelMat = new THREE.MeshBasicMaterial({
    map: dimTex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const dimLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.155), dimLabelMat);
  dimLabel.position.set(0, tickY, 0.015);
  dimGroup.add(dimLabel);
  washerGroup.add(dimGroup);
  group.add(washerGroup);

  // --- Vertical dashed center axis guide line (visible when exploded) ---
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0.18, 0),
    new THREE.Vector3(0, 3.82, 0),
  ]);
  const axisMat = new THREE.LineDashedMaterial({
    color: 0x64748b,
    dashSize: 0.08,
    gapSize: 0.06,
    transparent: true,
    opacity: 0.65,
  });
  const axisLine = new THREE.Line(axisGeo, axisMat);
  axisLine.computeLineDistances();
  group.add(axisLine);

  // Base assembled & exploded vertical offsets
  const grommetAssembledY = porcelainBaseY + 1.072 + 0.056; // 2.748 (flush on porcelain crown)
  const grommetExplodedY = grommetAssembledY + 0.3; // 3.048

  const connectorAssembledY = grommetAssembledY + 0.062 + 0.072; // 2.882 (bolt rests flush on grommet)
  const connectorExplodedY = grommetExplodedY + 0.44; // 3.488

  const washerAssembledY = porcelainBaseY - 0.575 - 0.022; // 1.023 (flush under flange collar)
  const washerExplodedY = 0.26; // cleanly above floor y = 0 with caliper at 0.125

  const applyFactor = (rawFactor: number) => {
    const f = THREE.MathUtils.clamp(rawFactor, 0, 1);
    grommetGroup.position.set(
      0,
      THREE.MathUtils.lerp(grommetAssembledY, grommetExplodedY, f),
      0
    );
    connectorGroup.position.set(
      0,
      THREE.MathUtils.lerp(connectorAssembledY, connectorExplodedY, f),
      0
    );
    washerGroup.position.set(
      0,
      THREE.MathUtils.lerp(washerAssembledY, washerExplodedY, f),
      0
    );
    dimGroup.visible = f > 0.22;
    axisLine.visible = f > 0.08;
    axisMat.opacity = 0.65 * f;
  };

  applyFactor(1);

  return {
    group,
    setExplodeFactor(factor: number) {
      applyFactor(factor);
    },
    getLabelPosition(partId: string, out: THREE.Vector3): boolean {
      if (partId === 'hvb_hv_connector') {
        out.set(0.42, connectorGroup.position.y + 0.14, 0);
        return true;
      }
      if (partId === 'hvb_rubber_grommet') {
        out.set(0.36, grommetGroup.position.y, 0);
        return true;
      }
      if (partId === 'hvb_porcelain') {
        out.set(0.78, porcelainBaseY + 0.02, 0);
        return true;
      }
      if (partId === 'hvb_rubber_washer') {
        out.set(0.68, washerGroup.position.y, 0);
        return true;
      }
      return false;
    },
    disposeTextures() {
      dimTex.dispose();
    },
  };
}
