import * as THREE from 'three';

export interface LvBushing630BuildParams {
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

export interface LvBushing630AssemblyRig {
  group: THREE.Group;
  setExplodeFactor: (factor: number) => void;
  getLabelPosition: (partId: string, out: THREE.Vector3) => boolean;
  disposeTextures: () => void;
}

function createDimension7CmTexture(maxAnisotropy: number): THREE.CanvasTexture {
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
  ctx.fillText('Ø 7 cm', 256, 65);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createHeavyThreadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 8) {
    ctx.fillStyle = '#7d5f44';
    ctx.fillRect(0, y, 64, 3);
    ctx.fillStyle = '#2d1f14';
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

function buildLv630PorcelainProfile(): THREE.Vector2[] {
  // Beefier lathe profile matching image_d29e9cc3.png (25 mm central stud)
  return [
    new THREE.Vector2(0.115, -0.62),
    new THREE.Vector2(0.3, -0.62),
    new THREE.Vector2(0.315, -0.585),
    new THREE.Vector2(0.315, -0.27),
    // Wide mounting flange collar
    new THREE.Vector2(0.435, -0.24),
    new THREE.Vector2(0.452, -0.205),
    new THREE.Vector2(0.452, -0.1),
    new THREE.Vector2(0.418, -0.07),
    new THREE.Vector2(0.345, -0.05),
    // Waist / rubber collar seat
    new THREE.Vector2(0.335, 0.08),
    // Lower dome
    new THREE.Vector2(0.352, 0.16),
    new THREE.Vector2(0.315, 0.28),
    new THREE.Vector2(0.27, 0.32),
    // Upper prominent flared shed
    new THREE.Vector2(0.41, 0.38),
    new THREE.Vector2(0.425, 0.42),
    new THREE.Vector2(0.392, 0.47),
    new THREE.Vector2(0.25, 0.505),
    // Crown collar
    new THREE.Vector2(0.238, 0.575),
    new THREE.Vector2(0.2, 0.605),
    new THREE.Vector2(0.115, 0.605),
    new THREE.Vector2(0.115, -0.62),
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
  return new THREE.LatheGeometry(pts, 48);
}

function buildRubberJ630GrommetGeometry(): THREE.LatheGeometry {
  // Larger bore black rubber grommet (J 630 A, 2-11-005-004-0) fitting 25 mm stud
  const pts = [
    new THREE.Vector2(0.102, -0.062),
    new THREE.Vector2(0.148, -0.062),
    new THREE.Vector2(0.178, -0.032),
    new THREE.Vector2(0.184, 0.0),
    new THREE.Vector2(0.176, 0.038),
    new THREE.Vector2(0.145, 0.062),
    new THREE.Vector2(0.102, 0.062),
    new THREE.Vector2(0.098, 0.03),
    new THREE.Vector2(0.098, -0.03),
    new THREE.Vector2(0.102, -0.062),
  ];
  return new THREE.LatheGeometry(pts, 40);
}

export function buildLvBushing630Assembly(
  params: LvBushing630BuildParams
): LvBushing630AssemblyRig {
  const { maxAnisotropy, matPorcelain, matGasket, matSilver, matBrass, prepMesh } = params;
  const group = new THREE.Group();

  const matLvGlaze = matPorcelain.clone();
  matLvGlaze.color.setHex(0x4b1f0e);
  matLvGlaze.roughness = 0.14;
  matLvGlaze.metalness = 0.08;

  const threadTex = createHeavyThreadTexture(maxAnisotropy);
  const matThreadedStud = new THREE.MeshStandardMaterial({
    map: threadTex,
    metalness: 0.78,
    roughness: 0.36,
  });

  const matDarkBronze = matBrass.clone();
  matDarkBronze.color.setHex(0x614f3c);
  matDarkBronze.metalness = 0.76;
  matDarkBronze.roughness = 0.38;

  // Heavy cast tinned aluminum/silver matching rightmost 630 A connector in image_1fb7cff2.png
  const matCastAlum = matSilver.clone();
  matCastAlum.color.setHex(0x9aa2ab);
  matCastAlum.metalness = 0.72;
  matCastAlum.roughness = 0.42;

  const matBoltSteel = matSilver.clone();
  matBoltSteel.color.setHex(0x6d7680);
  matBoltSteel.metalness = 0.84;
  matBoltSteel.roughness = 0.28;

  // --- #4: LV Porcelain Bushing 630 A (25 mm stud, 2-11-010-007-0) ---
  const porcelainGroup = new THREE.Group();
  const porcelainBaseY = 1.66;
  porcelainGroup.position.set(0, porcelainBaseY, 0);

  const porcelainMesh = prepMesh(
    new THREE.Mesh(new THREE.LatheGeometry(buildLv630PorcelainProfile(), 56), matLvGlaze),
    'lvb630_porcelain'
  );
  porcelainGroup.add(porcelainMesh);

  // Heavy 25 mm threaded central shaft (noticeably thicker than 12 mm 250 A)
  const studTop = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.66, 24), matThreadedStud),
    'lvb630_porcelain'
  );
  studTop.position.y = 0.94;
  porcelainGroup.add(studTop);

  const studBot = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.36, 24), matThreadedStud),
    'lvb630_porcelain'
  );
  studBot.position.y = -0.8;
  porcelainGroup.add(studBot);

  // Heavy upper bronze collar + large hex nut
  const topCollar = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.21, 0.16, 24), matDarkBronze),
    'lvb630_porcelain'
  );
  topCollar.position.y = 0.685;
  const topNut = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.115, 6), matDarkBronze),
    'lvb630_porcelain'
  );
  topNut.position.y = 0.82;
  porcelainGroup.add(topCollar, topNut);

  // Heavy lower flat steel washer + thick hex nut
  const botWasher = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.04, 32), matBoltSteel),
    'lvb630_porcelain'
  );
  botWasher.position.y = -0.642;
  const botNut = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.11, 6), matDarkBronze),
    'lvb630_porcelain'
  );
  botNut.position.y = -0.785;
  porcelainGroup.add(botWasher, botNut);

  group.add(porcelainGroup);

  // --- #3: LV Rubber Washer M 630 A (2-11-005-014-0) ---
  const rubberMGroup = new THREE.Group();
  const rubberMMesh = prepMesh(
    new THREE.Mesh(buildRingGeometry(0.285, 0.145, 0.04), matGasket),
    'lvb630_rubber_m'
  );
  rubberMGroup.add(rubberMMesh);
  group.add(rubberMGroup);

  // --- #2: LV Rubber Grommet J 630 A (2-11-005-004-0) ---
  const rubberJGroup = new THREE.Group();
  const rubberJMesh = prepMesh(
    new THREE.Mesh(buildRubberJ630GrommetGeometry(), matGasket),
    'lvb630_rubber_j'
  );
  rubberJGroup.add(rubberJMesh);
  group.add(rubberJGroup);

  // --- #1: LV Terminal Connector 630 A (2-11-007-004-0, rightmost item in image_1fb7cff2.png) ---
  const connectorGroup = new THREE.Group();

  // Heavy horizontal cylindrical socket collar for 25 mm stud
  const socketCollar = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.36, 24), matCastAlum),
    'lvb630_lv_connector'
  );
  socketCollar.rotation.z = Math.PI / 2;
  socketCollar.position.set(-0.02, 0.18, 0.0);
  connectorGroup.add(socketCollar);

  // Lower twin-pin clamping lug under the cylindrical collar
  [-0.08, 0.06].forEach((px) => {
    const lobe = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.16, 16), matCastAlum),
      'lvb630_lv_connector'
    );
    lobe.rotation.x = Math.PI / 2;
    lobe.position.set(px, 0.068, 0);
    const pin = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.185, 10), matBoltSteel),
      'lvb630_lv_connector'
    );
    pin.rotation.x = Math.PI / 2;
    pin.position.set(px, 0.062, 0);
    connectorGroup.add(lobe, pin);
  });

  // Heavy rectangular 4-bolt flag plate rising above collar
  const flagPlate = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.085), matCastAlum),
    'lvb630_lv_connector'
  );
  flagPlate.position.set(0.03, 0.44, -0.025);
  connectorGroup.add(flagPlate);

  // 4 bolted studs, washers, and hex nuts in 2×2 grid matching photo
  [
    [-0.08, 0.35],
    [0.14, 0.35],
    [-0.08, 0.54],
    [0.14, 0.54],
  ].forEach(([bx, by]) => {
    const washer = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.016, 20), matBoltSteel),
      'lvb630_lv_connector'
    );
    washer.rotation.x = Math.PI / 2;
    washer.position.set(bx, by, 0.025);
    const nut = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.045, 6), matBoltSteel),
      'lvb630_lv_connector'
    );
    nut.rotation.x = Math.PI / 2;
    nut.position.set(bx, by, 0.055);
    const stud = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.115, 14), matBoltSteel),
      'lvb630_lv_connector'
    );
    stud.rotation.x = Math.PI / 2;
    stud.position.set(bx, by, 0.075);
    connectorGroup.add(washer, nut, stud);
  });

  group.add(connectorGroup);

  // --- #5: LV Rubber Washer N 630 A (2-11-005-017-0, OD 7 cm) ---
  const rubberNGroup = new THREE.Group();
  const rubberNMesh = prepMesh(
    new THREE.Mesh(buildRingGeometry(0.45, 0.275, 0.048), matGasket),
    'lvb630_rubber_n'
  );
  rubberNGroup.add(rubberNMesh);

  // Crisp 3D Ø 7 cm dimension caliper
  const dimGroup = new THREE.Group();
  const dimLineMat = new THREE.LineBasicMaterial({ color: 0x334155 });
  const rOut = 0.452;
  const tickY = -0.145;
  const makeLine = (pts: THREE.Vector3[]) =>
    new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), dimLineMat);

  dimGroup.add(
    makeLine([new THREE.Vector3(-rOut, -0.026, 0), new THREE.Vector3(-rOut, tickY - 0.05, 0)]),
    makeLine([new THREE.Vector3(rOut, -0.026, 0), new THREE.Vector3(rOut, tickY - 0.05, 0)]),
    makeLine([new THREE.Vector3(-rOut, tickY, 0), new THREE.Vector3(rOut, tickY, 0)])
  );

  const dimTex = createDimension7CmTexture(maxAnisotropy);
  const dimLabelMat = new THREE.MeshBasicMaterial({
    map: dimTex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const dimLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.145), dimLabelMat);
  dimLabel.position.set(0, tickY, 0.015);
  dimGroup.add(dimLabel);
  rubberNGroup.add(dimGroup);
  group.add(rubberNGroup);

  // --- Vertical dashed center axis guide line ---
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0.16, 0),
    new THREE.Vector3(0, 4.3, 0),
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
  const rubberMAssembledY = porcelainBaseY - 0.04;
  const rubberMExplodedY = 2.74;

  const rubberJAssembledY = porcelainBaseY + 0.605 + 0.062; // 2.327
  const rubberJExplodedY = 3.16;

  const connectorAssembledY = porcelainBaseY + 1.1; // 2.76
  const connectorExplodedY = 3.55;

  const rubberNAssembledY = porcelainBaseY - 0.62 - 0.024; // 1.016
  const rubberNExplodedY = 0.28;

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
      if (partId === 'lvb630_lv_connector') {
        out.set(0.56, connectorGroup.position.y + 0.36, 0);
        return true;
      }
      if (partId === 'lvb630_rubber_j') {
        out.set(0.42, rubberJGroup.position.y, 0);
        return true;
      }
      if (partId === 'lvb630_rubber_m') {
        out.set(0.5, rubberMGroup.position.y, 0);
        return true;
      }
      if (partId === 'lvb630_porcelain') {
        out.set(0.74, porcelainBaseY, 0);
        return true;
      }
      if (partId === 'lvb630_rubber_n') {
        out.set(0.7, rubberNGroup.position.y, 0);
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
