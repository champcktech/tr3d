import * as THREE from 'three';

export interface LvBushing1000BuildParams {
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

export interface LvBushing1000AssemblyRig {
  group: THREE.Group;
  setExplodeFactor: (factor: number) => void;
  getLabelPosition: (partId: string, out: THREE.Vector3) => boolean;
  disposeTextures: () => void;
}

function createDimension75CmTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 128);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(96, 18, 320, 92, 46);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 48px "Prompt", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Ø 7.5 cm', 256, 65);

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

function buildLv1000PorcelainProfile(): THREE.Vector2[] {
  // Larger heavy-duty reference profile for 32 mm central stud (500 kVA+)
  return [
    new THREE.Vector2(0.145, -0.66),
    new THREE.Vector2(0.34, -0.66),
    new THREE.Vector2(0.358, -0.625),
    new THREE.Vector2(0.358, -0.29),
    // Wide mounting flange collar
    new THREE.Vector2(0.495, -0.26),
    new THREE.Vector2(0.515, -0.22),
    new THREE.Vector2(0.515, -0.11),
    new THREE.Vector2(0.478, -0.075),
    new THREE.Vector2(0.39, -0.055),
    // Waist / rubber collar seat
    new THREE.Vector2(0.38, 0.09),
    // Lower dome
    new THREE.Vector2(0.398, 0.175),
    new THREE.Vector2(0.358, 0.305),
    new THREE.Vector2(0.31, 0.348),
    // Upper prominent flared shed
    new THREE.Vector2(0.465, 0.41),
    new THREE.Vector2(0.482, 0.455),
    new THREE.Vector2(0.445, 0.505),
    new THREE.Vector2(0.29, 0.545),
    // Crown collar
    new THREE.Vector2(0.275, 0.625),
    new THREE.Vector2(0.235, 0.655),
    new THREE.Vector2(0.145, 0.655),
    new THREE.Vector2(0.145, -0.66),
  ];
}

function buildFlatRingGeometry(
  outerR: number,
  innerR: number,
  thickness: number
): THREE.LatheGeometry {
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

function buildSteppedRubberN1000Geometry(): THREE.LatheGeometry {
  // Distinctive double-stepped / inner-lipped rubber ring matching image_acb37f17.png (Ø 7.5 cm)
  const pts = [
    new THREE.Vector2(0.31, -0.032),
    new THREE.Vector2(0.482, -0.032),
    new THREE.Vector2(0.486, -0.015),
    new THREE.Vector2(0.486, 0.012),
    new THREE.Vector2(0.478, 0.022),
    // Outer flat rim transitioning to raised molded inner sealing lip
    new THREE.Vector2(0.415, 0.024),
    new THREE.Vector2(0.404, 0.044),
    new THREE.Vector2(0.39, 0.05),
    new THREE.Vector2(0.328, 0.05),
    new THREE.Vector2(0.315, 0.038),
    new THREE.Vector2(0.308, 0.0),
    new THREE.Vector2(0.31, -0.032),
  ];
  return new THREE.LatheGeometry(pts, 56);
}

function buildRubberJ1000GrommetGeometry(): THREE.LatheGeometry {
  // Heavy thick-walled rounded grommet (J 1000 A, 2-11-005-005-0) fitting 32 mm stud
  const pts = [
    new THREE.Vector2(0.132, -0.072),
    new THREE.Vector2(0.19, -0.072),
    new THREE.Vector2(0.228, -0.036),
    new THREE.Vector2(0.236, 0.0),
    new THREE.Vector2(0.226, 0.042),
    new THREE.Vector2(0.186, 0.072),
    new THREE.Vector2(0.132, 0.072),
    new THREE.Vector2(0.126, 0.036),
    new THREE.Vector2(0.126, -0.036),
    new THREE.Vector2(0.132, -0.072),
  ];
  return new THREE.LatheGeometry(pts, 44);
}

export function buildLvBushing1000Assembly(
  params: LvBushing1000BuildParams
): LvBushing1000AssemblyRig {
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

  const matBoltSteel = matSilver.clone();
  matBoltSteel.color.setHex(0x6d7680);
  matBoltSteel.metalness = 0.84;
  matBoltSteel.roughness = 0.28;

  // --- #3: Reference LV Porcelain Bushing 1000 A (32 mm stud, no code on photo) ---
  const porcelainGroup = new THREE.Group();
  const porcelainBaseY = 1.62;
  porcelainGroup.position.set(0, porcelainBaseY, 0);

  const porcelainMesh = prepMesh(
    new THREE.Mesh(new THREE.LatheGeometry(buildLv1000PorcelainProfile(), 56), matLvGlaze),
    'lvb1000_porcelain'
  );
  porcelainGroup.add(porcelainMesh);

  // Heavy 32 mm threaded central stud (noticeably thicker than 25 mm 630 A)
  const studTop = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.128, 0.72, 24), matThreadedStud),
    'lvb1000_porcelain'
  );
  studTop.position.y = 1.02;
  porcelainGroup.add(studTop);

  const studBot = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.128, 0.4, 24), matThreadedStud),
    'lvb1000_porcelain'
  );
  studBot.position.y = -0.86;
  porcelainGroup.add(studBot);

  // Heavy upper bronze collar + hex nut
  const topCollar = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.245, 0.175, 24), matDarkBronze),
    'lvb1000_porcelain'
  );
  topCollar.position.y = 0.74;
  const topNut = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.125, 6), matDarkBronze),
    'lvb1000_porcelain'
  );
  topNut.position.y = 0.89;
  porcelainGroup.add(topCollar, topNut);

  // Lower flat steel washer + hex nut
  const botWasher = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.044, 32), matBoltSteel),
    'lvb1000_porcelain'
  );
  botWasher.position.y = -0.682;
  const botNut = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.12, 6), matDarkBronze),
    'lvb1000_porcelain'
  );
  botNut.position.y = -0.835;
  porcelainGroup.add(botWasher, botNut);

  group.add(porcelainGroup);

  // --- #2: LV Rubber Washer M 1000 A (2-11-005-015-0) ---
  const rubberMGroup = new THREE.Group();
  const rubberMMesh = prepMesh(
    new THREE.Mesh(buildFlatRingGeometry(0.335, 0.19, 0.044), matGasket),
    'lvb1000_rubber_m'
  );
  rubberMGroup.add(rubberMMesh);
  group.add(rubberMGroup);

  // --- #1: LV Rubber Grommet J 1000 A (2-11-005-005-0) ---
  const rubberJGroup = new THREE.Group();
  const rubberJMesh = prepMesh(
    new THREE.Mesh(buildRubberJ1000GrommetGeometry(), matGasket),
    'lvb1000_rubber_j'
  );
  rubberJGroup.add(rubberJMesh);
  group.add(rubberJGroup);

  // --- #4: LV Rubber Washer N 1000 A (2-11-005-018-0, stepped lip, OD 7.5 cm) ---
  const rubberNGroup = new THREE.Group();
  const rubberNMesh = prepMesh(
    new THREE.Mesh(buildSteppedRubberN1000Geometry(), matGasket),
    'lvb1000_rubber_n'
  );
  rubberNGroup.add(rubberNMesh);

  // Crisp 3D Ø 7.5 cm dimension caliper
  const dimGroup = new THREE.Group();
  const dimLineMat = new THREE.LineBasicMaterial({ color: 0x334155 });
  const rOut = 0.486;
  const tickY = -0.155;
  const makeLine = (pts: THREE.Vector3[]) =>
    new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), dimLineMat);

  dimGroup.add(
    makeLine([new THREE.Vector3(-rOut, -0.032, 0), new THREE.Vector3(-rOut, tickY - 0.05, 0)]),
    makeLine([new THREE.Vector3(rOut, -0.032, 0), new THREE.Vector3(rOut, tickY - 0.05, 0)]),
    makeLine([new THREE.Vector3(-rOut, tickY, 0), new THREE.Vector3(rOut, tickY, 0)])
  );

  const dimTex = createDimension75CmTexture(maxAnisotropy);
  const dimLabelMat = new THREE.MeshBasicMaterial({
    map: dimTex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const dimLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.155), dimLabelMat);
  dimLabel.position.set(0, tickY, 0.015);
  dimGroup.add(dimLabel);
  rubberNGroup.add(dimGroup);
  group.add(rubberNGroup);

  // --- Vertical dashed center axis guide line ---
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0.16, 0),
    new THREE.Vector3(0, 3.85, 0),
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
  const rubberMAssembledY = porcelainBaseY - 0.045;
  const rubberMExplodedY = 2.86;

  const rubberJAssembledY = porcelainBaseY + 0.655 + 0.072;
  const rubberJExplodedY = 3.42;

  const rubberNAssembledY = porcelainBaseY - 0.66 - 0.032;
  const rubberNExplodedY = 0.3;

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
      if (partId === 'lvb1000_rubber_j') {
        out.set(0.48, rubberJGroup.position.y, 0);
        return true;
      }
      if (partId === 'lvb1000_rubber_m') {
        out.set(0.56, rubberMGroup.position.y, 0);
        return true;
      }
      if (partId === 'lvb1000_porcelain') {
        out.set(0.82, porcelainBaseY, 0);
        return true;
      }
      if (partId === 'lvb1000_rubber_n') {
        out.set(0.76, rubberNGroup.position.y, 0);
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
