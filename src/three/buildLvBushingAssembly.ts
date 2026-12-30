import * as THREE from 'three';

export interface LvBushingBuildParams {
  maxAnisotropy: number;
  matPorcelain: THREE.MeshStandardMaterial;
  matGasket: THREE.MeshStandardMaterial;
  matSilver: THREE.MeshStandardMaterial;
  matBrass: THREE.MeshStandardMaterial;
  prepMesh: <T extends THREE.Mesh>(
    mesh: T,
    partId: string,
    cast?: boolean,
    receive?: boolean,
    clickable?: boolean
  ) => T;
}

export interface LvBushingAssemblyRig {
  group: THREE.Group;
  setExplodeFactor: (factor: number) => void;
  getLabelPosition: (partId: string, out: THREE.Vector3) => boolean;
  disposeTextures: () => void;
}

function createDimension5CmTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 128);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(108, 18, 296, 92, 46);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 50px "Prompt", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Ø 5 cm', 256, 65);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createThreadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3b2e21';
  ctx.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 8) {
    ctx.fillStyle = '#6d5740';
    ctx.fillRect(0, y, 64, 3);
    ctx.fillStyle = '#241b13';
    ctx.fillRect(0, y + 4, 64, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2.5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function buildLvPorcelainProfile(): THREE.Vector2[] {
  // Lathe profile faithfully matching image_4f6a569a.png (centered around local y = 0)
  return [
    new THREE.Vector2(0.068, -0.58),
    new THREE.Vector2(0.245, -0.58),
    new THREE.Vector2(0.258, -0.55),
    new THREE.Vector2(0.258, -0.26),
    // Wide mounting flange collar
    new THREE.Vector2(0.355, -0.235),
    new THREE.Vector2(0.372, -0.2),
    new THREE.Vector2(0.372, -0.105),
    new THREE.Vector2(0.345, -0.075),
    new THREE.Vector2(0.285, -0.06),
    // Waist / rubber collar seat
    new THREE.Vector2(0.278, 0.06),
    // Lower dome
    new THREE.Vector2(0.292, 0.14),
    new THREE.Vector2(0.262, 0.25),
    new THREE.Vector2(0.225, 0.29),
    // Prominent upper shed
    new THREE.Vector2(0.338, 0.345),
    new THREE.Vector2(0.352, 0.385),
    new THREE.Vector2(0.325, 0.43),
    new THREE.Vector2(0.205, 0.465),
    // Crown collar
    new THREE.Vector2(0.195, 0.54),
    new THREE.Vector2(0.165, 0.565),
    new THREE.Vector2(0.068, 0.565),
    new THREE.Vector2(0.068, -0.58),
  ];
}

function buildRingGeometry(outerR: number, innerR: number, thickness: number): THREE.LatheGeometry {
  const h = thickness / 2;
  const pts = [
    new THREE.Vector2(innerR, -h),
    new THREE.Vector2(outerR, -h),
    new THREE.Vector2(outerR + 0.002, -h * 0.65),
    new THREE.Vector2(outerR + 0.002, h * 0.65),
    new THREE.Vector2(outerR, h),
    new THREE.Vector2(innerR, h),
    new THREE.Vector2(innerR - 0.002, h * 0.65),
    new THREE.Vector2(innerR - 0.002, -h * 0.65),
    new THREE.Vector2(innerR, -h),
  ];
  return new THREE.LatheGeometry(pts, 44);
}

function buildRubberJGrommetGeometry(): THREE.LatheGeometry {
  // Small thick rounded black rubber grommet (2-11-005-003-0)
  const pts = [
    new THREE.Vector2(0.06, -0.052),
    new THREE.Vector2(0.1, -0.052),
    new THREE.Vector2(0.125, -0.025),
    new THREE.Vector2(0.128, 0.0),
    new THREE.Vector2(0.122, 0.032),
    new THREE.Vector2(0.098, 0.052),
    new THREE.Vector2(0.06, 0.052),
    new THREE.Vector2(0.057, 0.025),
    new THREE.Vector2(0.057, -0.025),
    new THREE.Vector2(0.06, -0.052),
  ];
  return new THREE.LatheGeometry(pts, 36);
}

function buildLvConnector250FlagGeometry(): THREE.ExtrudeGeometry {
  // Flat spade/flag plate with 2 vertical holes matching middle item in image_1fb7cff2.png
  const shape = new THREE.Shape();
  shape.moveTo(-0.14, 0.0);
  shape.lineTo(0.14, 0.0);
  shape.lineTo(0.14, 0.38);
  shape.lineTo(-0.14, 0.38);
  shape.lineTo(-0.14, 0.0);

  [0.125, 0.275].forEach((hy) => {
    const hole = new THREE.Path();
    hole.absarc(0, hy, 0.044, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  });

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 20,
  });
  geo.translate(0, 0, -0.028);
  return geo;
}

export function buildLvBushingAssembly(
  params: LvBushingBuildParams
): LvBushingAssemblyRig {
  const { maxAnisotropy, matPorcelain, matGasket, matSilver, matBrass, prepMesh } = params;
  const group = new THREE.Group();

  const matLvGlaze = matPorcelain.clone();
  matLvGlaze.color.setHex(0x4c210f);
  matLvGlaze.roughness = 0.14;
  matLvGlaze.metalness = 0.08;

  const threadTex = createThreadTexture(maxAnisotropy);
  const matThreadedStud = new THREE.MeshStandardMaterial({
    map: threadTex,
    metalness: 0.78,
    roughness: 0.38,
  });

  const matDarkBronze = matBrass.clone();
  matDarkBronze.color.setHex(0x5b4c39);
  matDarkBronze.metalness = 0.74;
  matDarkBronze.roughness = 0.4;

  const matConnectorBronze = matBrass.clone();
  matConnectorBronze.color.setHex(0x6e5f46);
  matConnectorBronze.metalness = 0.72;
  matConnectorBronze.roughness = 0.42;

  const matHardware = matSilver.clone();
  matHardware.color.setHex(0x8c949e);
  matHardware.metalness = 0.82;
  matHardware.roughness = 0.32;

  // --- #4: LV Porcelain Bushing 250 A 3-Phase (12 mm stud, 2-11-010-003-0) ---
  const porcelainGroup = new THREE.Group();
  const porcelainBaseY = 1.66;
  porcelainGroup.position.set(0, porcelainBaseY, 0);

  const porcelainMesh = prepMesh(
    new THREE.Mesh(new THREE.LatheGeometry(buildLvPorcelainProfile(), 52), matLvGlaze),
    'lvb_porcelain'
  );
  porcelainGroup.add(porcelainMesh);

  // Dark 12 mm threaded central rod (upper & lower exposed ends)
  const studTop = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.62, 20), matThreadedStud),
    'lvb_porcelain'
  );
  studTop.position.y = 0.87;
  porcelainGroup.add(studTop);

  const studBot = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.34, 20), matThreadedStud),
    'lvb_porcelain'
  );
  studBot.position.y = -0.75;
  porcelainGroup.add(studBot);

  // Upper bronze clamping collar + hex lock nut
  const topCollar = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.15, 0.11, 20), matDarkBronze),
    'lvb_porcelain'
  );
  topCollar.position.y = 0.625;
  const topNut = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.088, 6), matDarkBronze),
    'lvb_porcelain'
  );
  topNut.position.y = 0.725;
  porcelainGroup.add(topCollar, topNut);

  // Lower flat steel washer + hex nut
  const botWasher = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.032, 28), matHardware),
    'lvb_porcelain'
  );
  botWasher.position.y = -0.6;
  const botNut = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.086, 6), matDarkBronze),
    'lvb_porcelain'
  );
  botNut.position.y = -0.72;
  porcelainGroup.add(botWasher, botNut);

  group.add(porcelainGroup);

  // --- #3: LV Rubber Washer M 250 A (2-11-005-013-0) ---
  const rubberMGroup = new THREE.Group();
  const rubberMMesh = prepMesh(
    new THREE.Mesh(buildRingGeometry(0.215, 0.098, 0.036), matGasket),
    'lvb_rubber_m'
  );
  rubberMGroup.add(rubberMMesh);
  group.add(rubberMGroup);

  // --- #2: LV Rubber Grommet J 250 A (2-11-005-003-0) ---
  const rubberJGroup = new THREE.Group();
  const rubberJMesh = prepMesh(
    new THREE.Mesh(buildRubberJGrommetGeometry(), matGasket),
    'lvb_rubber_j'
  );
  rubberJGroup.add(rubberJMesh);
  group.add(rubberJGroup);

  // --- #1: LV Terminal Connector 250 A (2-11-007-003-0, from image_1fb7cff2.png) ---
  const connectorGroup = new THREE.Group();

  // Split cylindrical lower clamp cheeks (2 halves flanking Z slit)
  [-0.048, 0.048].forEach((xOff) => {
    const cheek = prepMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.29, 0.145), matConnectorBronze),
      'lvb_lv_connector'
    );
    cheek.position.set(xOff, 0.145, 0);
    connectorGroup.add(cheek);
  });
  // Tapered bridge connecting split clamp up into flat 2-hole flag plate
  const bridge = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.075, 0.095), matConnectorBronze),
    'lvb_lv_connector'
  );
  bridge.position.y = 0.29;
  connectorGroup.add(bridge);

  // 2 horizontal clamping bolts + nuts across split clamp
  [0.08, 0.2].forEach((by) => {
    const bolt = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.215, 6), matHardware),
      'lvb_lv_connector'
    );
    bolt.rotation.z = Math.PI / 2;
    bolt.position.y = by;
    const nut = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.032, 6), matHardware),
      'lvb_lv_connector'
    );
    nut.rotation.z = Math.PI / 2;
    nut.position.set(0.098, by, 0);
    const head = nut.clone();
    head.position.x = -0.098;
    connectorGroup.add(bolt, nut, head);
  });

  // Top flat 2-hole flag plate
  const flagMesh = prepMesh(
    new THREE.Mesh(buildLvConnector250FlagGeometry(), matConnectorBronze),
    'lvb_lv_connector'
  );
  flagMesh.position.y = 0.31;
  connectorGroup.add(flagMesh);
  group.add(connectorGroup);

  // --- #5: LV Rubber Washer N 250 A (2-11-005-016-0, OD 5 cm) ---
  const rubberNGroup = new THREE.Group();
  const rubberNMesh = prepMesh(
    new THREE.Mesh(buildRingGeometry(0.34, 0.205, 0.044), matGasket),
    'lvb_rubber_n'
  );
  rubberNGroup.add(rubberNMesh);

  // Crisp 3D Ø 5 cm dimension caliper around rubber washer N
  const dimGroup = new THREE.Group();
  const dimLineMat = new THREE.LineBasicMaterial({ color: 0x334155 });
  const rOut = 0.342;
  const tickY = -0.135;
  const makeLine = (pts: THREE.Vector3[]) =>
    new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), dimLineMat);

  dimGroup.add(
    makeLine([new THREE.Vector3(-rOut, -0.024, 0), new THREE.Vector3(-rOut, tickY - 0.05, 0)]),
    makeLine([new THREE.Vector3(rOut, -0.024, 0), new THREE.Vector3(rOut, tickY - 0.05, 0)]),
    makeLine([new THREE.Vector3(-rOut, tickY, 0), new THREE.Vector3(rOut, tickY, 0)])
  );

  const dimTex = createDimension5CmTexture(maxAnisotropy);
  const dimLabelMat = new THREE.MeshBasicMaterial({
    map: dimTex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const dimLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), dimLabelMat);
  dimLabel.position.set(0, tickY, 0.015);
  dimGroup.add(dimLabel);
  rubberNGroup.add(dimGroup);
  group.add(rubberNGroup);

  // --- Vertical dashed center axis guide line ---
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0.18, 0),
    new THREE.Vector3(0, 4.18, 0),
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

  // Assembled & Exploded vertical positions
  const rubberMAssembledY = porcelainBaseY - 0.04; // wraps around flange waist
  const rubberMExplodedY = 2.68;

  const rubberJAssembledY = porcelainBaseY + 0.565 + 0.052; // 2.277 (right on top crown)
  const rubberJExplodedY = 3.06;

  const connectorAssembledY = porcelainBaseY + 1.02; // 2.68 (clamped onto top of 12 mm stud)
  const connectorExplodedY = 3.45;

  const rubberNAssembledY = porcelainBaseY - 0.58 - 0.022; // 1.058 (flush under bottom skirt)
  const rubberNExplodedY = 0.28; // cleanly above floor y = 0

  const applyFactor = (rawFactor: number) => {
    const f = THREE.MathUtils.clamp(rawFactor, 0, 1);
    rubberMGroup.position.set(
      0,
      THREE.MathUtils.lerp(rubberMAssembledY, rubberMExplodedY, f),
      0
    );
    rubberJGroup.position.set(
      0,
      THREE.MathUtils.lerp(rubberJAssembledY, rubberJExplodedY, f),
      0
    );
    connectorGroup.position.set(
      0,
      THREE.MathUtils.lerp(connectorAssembledY, connectorExplodedY, f),
      0
    );
    rubberNGroup.position.set(
      0,
      THREE.MathUtils.lerp(rubberNAssembledY, rubberNExplodedY, f),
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
      if (partId === 'lvb_lv_connector') {
        out.set(0.45, connectorGroup.position.y + 0.34, 0);
        return true;
      }
      if (partId === 'lvb_rubber_j') {
        out.set(0.36, rubberJGroup.position.y, 0);
        return true;
      }
      if (partId === 'lvb_rubber_m') {
        out.set(0.44, rubberMGroup.position.y, 0);
        return true;
      }
      if (partId === 'lvb_porcelain') {
        out.set(0.64, porcelainBaseY, 0);
        return true;
      }
      if (partId === 'lvb_rubber_n') {
        out.set(0.6, rubberNGroup.position.y, 0);
        return true;
      }
      return false;
    },
    disposeTextures() {
      dimTex.dispose();
      threadTex.dispose();
    },
  };
}
