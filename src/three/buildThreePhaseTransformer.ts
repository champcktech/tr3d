import * as THREE from 'three';

export interface ThreePhaseBuildParams {
  maxAnisotropy: number;
  matDarkSteel: THREE.MeshStandardMaterial;
  matCoreSteel: THREE.MeshStandardMaterial;
  matCopperOuter: THREE.MeshStandardMaterial;
  matCopperInner: THREE.MeshStandardMaterial;
  matPressboard: THREE.MeshStandardMaterial;
  matBrass: THREE.MeshStandardMaterial;
  matPorcelain: THREE.MeshStandardMaterial;
  matOil: THREE.MeshPhysicalMaterial;
  matSilver: THREE.MeshStandardMaterial;
  matGasket: THREE.MeshStandardMaterial;
  matCutFrame: THREE.MeshStandardMaterial;
  prepMesh: <T extends THREE.Mesh>(
    mesh: T,
    partId: string,
    cast?: boolean,
    receive?: boolean,
    clickable?: boolean
  ) => T;
}

export interface ThreePhaseTransformerRig {
  group: THREE.Group;
  setCutaway: (enabled: boolean) => void;
  setShowOil: (visible: boolean) => void;
  disposeTextures: () => void;
}

const _dummy = new THREE.Object3D();

function createRating250Texture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  // White/light silver metallic sign matching reference photo
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 494, 366);

  // Subtle corner rivets
  [
    [32, 32],
    [480, 32],
    [32, 352],
    [480, 352],
  ].forEach(([rx, ry]) => {
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(rx, ry, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  // Bold royal blue "250"
  ctx.fillStyle = '#0f4c9a';
  ctx.font = '700 220px "Prompt", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('250', 256, 200);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createManufactoryPlateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#6b7280';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 306);

  // Crisp subtle spec layout on muted slate metallic plate
  ctx.fillStyle = '#e5e7eb';
  ctx.font = '700 26px sans-serif';
  ctx.fillText('DISTRIBUTION TRANSFORMER', 36, 52);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(32, 68);
  ctx.lineTo(480, 68);
  ctx.stroke();

  ctx.fillStyle = '#f3f4f6';
  ctx.font = '600 20px monospace';
  const rows = [
    'POWER RATING  : 250 kVA',
    'PHASE / FREQ  : 3-PHASE / 50 Hz',
    'PRIMARY VOLT  : 22,000 V',
    'SECONDARY VOLT: 400 / 230 V',
    'COOLING TYPE  : ONAN (SEALED)',
    'STANDARD      : IEC 60076 / TIS',
  ];
  rows.forEach((line, i) => {
    ctx.fillText(line, 36, 108 + i * 32);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildThreePhaseTransformer(
  params: ThreePhaseBuildParams
): ThreePhaseTransformerRig {
  const {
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
  } = params;

  const group = new THREE.Group();
  const ratingTex = createRating250Texture(maxAnisotropy);
  const plateTex = createManufactoryPlateTexture(maxAnisotropy);

  const matTankGray = new THREE.MeshStandardMaterial({
    color: 0x7c828a,
    metalness: 0.44,
    roughness: 0.5,
  });
  const matFinGray = new THREE.MeshStandardMaterial({
    color: 0x868d96,
    metalness: 0.48,
    roughness: 0.46,
  });
  const matRating = new THREE.MeshStandardMaterial({
    map: ratingTex,
    roughness: 0.28,
    metalness: 0.15,
  });
  const matManufPlate = new THREE.MeshStandardMaterial({
    map: plateTex,
    roughness: 0.42,
    metalness: 0.55,
  });
  const matRubberWheel = new THREE.MeshStandardMaterial({
    color: 0x1e242b,
    roughness: 0.72,
    metalness: 0.22,
  });

  const tankW = 2.66;
  const tankH = 1.82;
  const tankD = 1.38;
  const wallT = 0.068;
  const baseH = 0.2;
  const tankBottomY = baseH;
  const tankTopY = tankBottomY + tankH; // 2.02
  const lidH = 0.095;
  const lidTopY = tankTopY + lidH; // 2.115

  // --- #16: Sub Base (2 heavy U-channel steel skids flush on y = 0) ---
  [-0.58, 0.58].forEach((sx) => {
    const channelGroup = new THREE.Group();
    const topFlange = prepMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.032, tankD + 0.34), matDarkSteel),
      'tp_sub_base'
    );
    topFlange.position.set(sx, baseH - 0.016, 0);
    channelGroup.add(topFlange);

    // Side webs forming inverted U-channel sitting squarely at y = 0
    [-0.1, 0.1].forEach((wx) => {
      const web = prepMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.032, baseH - 0.032, tankD + 0.34), matDarkSteel),
        'tp_sub_base'
      );
      web.position.set(sx + wx, (baseH - 0.032) / 2, 0);
      channelGroup.add(web);
    });
    group.add(channelGroup);
  });

  // --- Main Hermetically-Sealed Tank Walls ---
  const tankBottom = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(tankW, wallT, tankD), matTankGray),
    'tp_corrugated_fins'
  );
  tankBottom.position.set(0, tankBottomY + wallT / 2, 0);
  group.add(tankBottom);

  const tankBack = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(tankW, tankH, wallT), matTankGray),
    'tp_corrugated_fins'
  );
  tankBack.position.set(0, tankBottomY + tankH / 2, -tankD / 2 + wallT / 2);
  group.add(tankBack);

  const tankLeft = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(wallT, tankH, tankD), matTankGray),
    'tp_corrugated_fins'
  );
  tankLeft.position.set(-tankW / 2 + wallT / 2, tankBottomY + tankH / 2, 0);
  group.add(tankLeft);

  const tankRight = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(wallT, tankH, tankD), matTankGray),
    'tp_corrugated_fins'
  );
  tankRight.position.set(tankW / 2 - wallT / 2, tankBottomY + tankH / 2, 0);
  group.add(tankRight);

  // Upper solid header beam (visible above fins on front/back/sides, holds #13 surge earth bolts)
  const frontHeaderH = 0.42;
  const frontHeader = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(tankW, frontHeaderH, wallT), matTankGray),
    'tp_corrugated_fins'
  );
  frontHeader.position.set(0, tankTopY - frontHeaderH / 2, tankD / 2 - wallT / 2);
  group.add(frontHeader);

  // Toggleable front panel (lower wall + front corrugated fins + plates)
  const frontClosureGroup = new THREE.Group();
  const frontLowerH = tankH - frontHeaderH;
  const frontLowerWall = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(tankW, frontLowerH, wallT), matTankGray),
    'tp_corrugated_fins'
  );
  frontLowerWall.position.set(0, tankBottomY + frontLowerH / 2, tankD / 2 - wallT / 2);
  frontClosureGroup.add(frontLowerWall);

  // --- #5: Corrugated Fins (Deep vertical folded fins across all 4 walls!) ---
  const finH = 1.24;
  const finY = tankBottomY + frontLowerH / 2 - 0.02;
  const finDepth = 0.34;
  const finThick = 0.048;

  // Front corrugated fins (inside frontClosureGroup so cutaway opens cleanly!)
  for (let i = -8; i <= 8; i++) {
    const fin = prepMesh(
      new THREE.Mesh(new THREE.BoxGeometry(finThick, finH, finDepth), matFinGray),
      'tp_corrugated_fins'
    );
    fin.position.set(i * 0.146, finY, tankD / 2 + finDepth / 2 - 0.01);
    frontClosureGroup.add(fin);
  }
  // Subtle horizontal reinforcing bar across front fins
  const finTieTop = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(tankW - 0.14, 0.055, 0.045), matTankGray),
    'tp_corrugated_fins'
  );
  finTieTop.position.set(0, finY + finH / 2 + 0.015, tankD / 2 + finDepth - 0.055);
  const finTieBot = finTieTop.clone();
  finTieBot.position.y = finY - finH / 2 - 0.015;
  frontClosureGroup.add(finTieTop, finTieBot);

  // --- #14: Rating Power Plate ("250" blue on crisp white/silver plate) ---
  const ratingPlate = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.036), matRating),
    'tp_rating_power'
  );
  ratingPlate.position.set(0, 1.15, tankD / 2 + finDepth + 0.016);
  frontClosureGroup.add(ratingPlate);

  // --- #15: Manufactory Plate (rectangular plate directly below "250") ---
  const manufPlate = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.03), matManufPlate),
    'tp_manufactory_plate'
  );
  manufPlate.position.set(0, 0.67, tankD / 2 + finDepth + 0.014);
  frontClosureGroup.add(manufPlate);

  group.add(frontClosureGroup);

  // Back corrugated fins (always visible)
  for (let i = -8; i <= 8; i++) {
    const fin = prepMesh(
      new THREE.Mesh(new THREE.BoxGeometry(finThick, finH, finDepth), matFinGray),
      'tp_corrugated_fins'
    );
    fin.position.set(i * 0.146, finY, -tankD / 2 - finDepth / 2 + 0.01);
    group.add(fin);
  }

  // Left & Right side corrugated fin banks (raised above lower wall to clear #6 oil drain valve)
  const sideFinH = 1.0;
  const sideFinY = finY + (finH - sideFinH) / 2; // 1.00 — aligns top edge (1.50) with front/back fins
  [-1, 1].forEach((sideSign) => {
    const sideDepth = 0.28;
    const endBox = prepMesh(
      new THREE.Mesh(new THREE.BoxGeometry(sideDepth, sideFinH - 0.04, tankD - 0.2), matTankGray),
      'tp_corrugated_fins'
    );
    endBox.position.set(sideSign * (tankW / 2 + sideDepth / 2 - 0.01), sideFinY, 0);
    group.add(endBox);

    for (let i = -3; i <= 3; i++) {
      const fin = prepMesh(
        new THREE.Mesh(new THREE.BoxGeometry(sideDepth + 0.04, sideFinH, finThick), matFinGray),
        'tp_corrugated_fins'
      );
      fin.position.set(sideSign * (tankW / 2 + sideDepth / 2), sideFinY, i * 0.165);
      group.add(fin);
    }
  });

  // Cutaway amber trim border (visible when front wall is opened)
  const cutTrimGroup = new THREE.Group();
  const ctL = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(wallT + 0.01, frontLowerH, 0.022), matCutFrame), 'tp_corrugated_fins', false, false, false);
  ctL.position.set(-tankW / 2 + wallT / 2, tankBottomY + frontLowerH / 2, tankD / 2 - 0.011);
  const ctR = ctL.clone();
  ctR.position.x = tankW / 2 - wallT / 2;
  const ctB = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(tankW, wallT + 0.01, 0.022), matCutFrame), 'tp_corrugated_fins', false, false, false);
  ctB.position.set(0, tankBottomY + wallT / 2, tankD / 2 - 0.011);
  const ctT = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(tankW, 0.032, 0.022), matCutFrame), 'tp_corrugated_fins', false, false, false);
  ctT.position.set(0, tankTopY - frontHeaderH, tankD / 2 - 0.011);
  cutTrimGroup.add(ctL, ctR, ctB, ctT);
  cutTrimGroup.visible = false;
  group.add(cutTrimGroup);

  // --- Internal 3-Phase Magnetic Core, LV/HV Windings & Oil (revealed in cutaway) ---
  const internalGroup = new THREE.Group();
  const limbXs = [-0.74, 0, 0.74];
  const botYoke = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.2, 0.36), matCoreSteel), 'tp_corrugated_fins', true, true, false);
  botYoke.position.set(0, tankBottomY + 0.24, 0);
  const topYoke = botYoke.clone();
  topYoke.position.y = tankTopY - 0.32;
  internalGroup.add(botYoke, topYoke);

  limbXs.forEach((lx, idx) => {
    const limb = prepMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 1.12, 18), matCoreSteel), 'tp_corrugated_fins', true, true, false);
    limb.position.set(lx, tankBottomY + 0.88, 0);
    internalGroup.add(limb);

    const lvCoil = prepMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.94, 28), matCopperInner), 'tp_lv_bushing', true, true, false);
    lvCoil.position.set(lx, tankBottomY + 0.88, 0);
    internalGroup.add(lvCoil);

    [tankBottomY + 0.4, tankBottomY + 1.36].forEach((ry) => {
      const barrier = prepMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.036, 28), matPressboard), 'tp_hv_bushing', false, false, false);
      barrier.position.set(lx, ry, 0);
      internalGroup.add(barrier);
    });

    const thetaLen = idx === 2 ? Math.PI * 1.45 : Math.PI * 2;
    const hvCoil = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.88, 32, 1, true, idx === 2 ? Math.PI * 0.3 : 0, thetaLen), matCopperOuter),
      'tp_hv_bushing',
      true,
      true,
      false
    );
    hvCoil.position.set(lx, tankBottomY + 0.88, 0);
    internalGroup.add(hvCoil);
  });
  group.add(internalGroup);

  // Toggleable transformer oil (shown when cutaway ON and oil ON)
  const oilMesh = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(tankW - 0.16, tankH - 0.22, tankD - 0.16), matOil),
    'tp_oil_drain_valve',
    false,
    false,
    false
  );
  oilMesh.position.set(0, tankBottomY + (tankH - 0.22) / 2 + 0.08, 0);
  oilMesh.renderOrder = 2;
  oilMesh.visible = false;
  group.add(oilMesh);

  // --- Main Tank Top Lid & Perimeter Rubber Gasket ---
  const lidGasketBack = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(tankW + 0.1, 0.034, 0.12), matGasket),
    'tp_corrugated_fins',
    true,
    true,
    false
  );
  lidGasketBack.position.set(0, tankTopY, -tankD / 2 + wallT / 2 - 0.015);
  const lidGasketLeft = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.034, tankD + 0.1), matGasket),
    'tp_corrugated_fins',
    true,
    true,
    false
  );
  lidGasketLeft.position.set(-tankW / 2 + wallT / 2 - 0.015, tankTopY, 0);
  const lidGasketRight = lidGasketLeft.clone();
  lidGasketRight.position.x = tankW / 2 - wallT / 2 + 0.015;
  const lidGasketFront = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(tankW + 0.1, 0.034, 0.12), matGasket),
    'tp_corrugated_fins',
    true,
    true,
    false
  );
  lidGasketFront.position.set(0, tankTopY, tankD / 2 - wallT / 2 + 0.015);
  group.add(lidGasketBack, lidGasketLeft, lidGasketRight, lidGasketFront);

  const topLid = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(tankW + 0.22, lidH, tankD + 0.22), matTankGray),
    'tp_corrugated_fins'
  );
  topLid.position.set(0, tankTopY + lidH / 2, 0);
  group.add(topLid);

  // Instanced lid clamping bolts (>20 repeated parts)
  const boltCoords: [number, number][] = [];
  for (let bx = -1.32; bx <= 1.321; bx += 0.33) {
    boltCoords.push([bx, -0.71], [bx, 0.71]);
  }
  for (let bz = -0.45; bz <= 0.451; bz += 0.3) {
    boltCoords.push([-1.32, bz], [1.32, bz]);
  }
  const boltGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.04, 6);
  const boltsMesh = new THREE.InstancedMesh(boltGeo, matSilver, boltCoords.length);
  boltsMesh.receiveShadow = true;
  boltCoords.forEach(([bx, bz], i) => {
    _dummy.position.set(bx, lidTopY + 0.015, bz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    boltsMesh.setMatrixAt(i, _dummy.matrix);
  });
  boltsMesh.instanceMatrix.needsUpdate = true;
  boltsMesh.computeBoundingSphere();
  group.add(boltsMesh);

  // --- #1: Oil Filling Plug (tall vertical pipe on left side of top lid) ---
  const ofpGroup = new THREE.Group();
  ofpGroup.position.set(-1.18, lidTopY, -0.05);
  const ofpGasket = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.1, 0.022, 20), matGasket),
    'tp_oil_filling_plug'
  );
  ofpGasket.position.y = 0.011;
  const ofpFlange = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.092, 0.036, 20), matDarkSteel),
    'tp_oil_filling_plug'
  );
  ofpFlange.position.y = 0.038;
  const ofpPipe = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.62, 18), matSilver),
    'tp_oil_filling_plug'
  );
  ofpPipe.position.y = 0.36;
  const ofpCapSeal = prepMesh(
    new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 10, 20), matGasket),
    'tp_oil_filling_plug'
  );
  ofpCapSeal.rotation.x = Math.PI / 2;
  ofpCapSeal.position.y = 0.67;
  const ofpCap = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.055, 18), matSilver),
    'tp_oil_filling_plug'
  );
  ofpCap.position.y = 0.7;
  ofpGroup.add(ofpGasket, ofpFlange, ofpPipe, ofpCapSeal, ofpCap);
  group.add(ofpGroup);

  // --- #2 & #3: LV Bushings (4x) BACK ROW (-Z) + LV Terminal Connectors + base gaskets ---
  [-0.68, -0.34, 0.34, 0.68].forEach((lx) => {
    const lvGroup = new THREE.Group();
    lvGroup.position.set(lx, lidTopY, -0.35);

    const gsk = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.104, 0.024, 20), matGasket),
      'tp_lv_bushing'
    );
    gsk.position.y = 0.012;
    const base = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.09, 0.055, 18), matDarkSteel),
      'tp_lv_bushing'
    );
    base.position.y = 0.048;
    const body = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.28, 18), matPorcelain),
      'tp_lv_bushing'
    );
    body.position.y = 0.21;
    for (let s = 0; s < 2; s++) {
      const shed = prepMesh(
        new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.088, 0.036, 20), matPorcelain),
        'tp_lv_bushing'
      );
      shed.position.y = 0.15 + s * 0.1;
      lvGroup.add(shed);
    }

    // #2 LV Terminal Connector
    const termRod = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.14, 12), matBrass),
      'tp_lv_terminal'
    );
    termRod.position.y = 0.38;
    const clamp = prepMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.11, 0.09), matSilver),
      'tp_lv_terminal'
    );
    clamp.position.y = 0.45;
    lvGroup.add(gsk, base, body, termRod, clamp);
    group.add(lvGroup);
  });

  // --- #8, #9, #10: HV Bushings (3x) FRONT ROW (+Z) + HV Terminal Connectors + Arcing Horns ---
  [-0.82, 0.0, 0.82].forEach((hx) => {
    const hvGroup = new THREE.Group();
    hvGroup.position.set(hx, lidTopY, 0.35);

    // Base rubber gasket
    const gsk = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.168, 0.028, 24), matGasket),
      'tp_hv_bushing'
    );
    gsk.position.y = 0.014;
    const base = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.148, 0.085, 20), matDarkSteel),
      'tp_hv_bushing'
    );
    base.position.y = 0.068;
    const core = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.098, 0.72, 20), matPorcelain),
      'tp_hv_bushing'
    );
    core.position.y = 0.46;
    for (let i = 0; i < 4; i++) {
      const sy = 0.2 + i * 0.175;
      const rScale = 1 - i * 0.04;
      const shed = prepMesh(
        new THREE.Mesh(new THREE.CylinderGeometry(0.088 * rScale, 0.188 * rScale, 0.058, 24), matPorcelain),
        'tp_hv_bushing'
      );
      shed.position.y = sy;
      hvGroup.add(shed);
    }

    // #8 HV Terminal Connector (silver eyebolt clamp)
    const cap = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.08, 16), matSilver),
      'tp_hv_terminal'
    );
    cap.position.y = 0.86;
    const lug = prepMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.14, 0.085), matSilver),
      'tp_hv_terminal'
    );
    lug.position.y = 0.96;
    const eye = prepMesh(
      new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.014, 10, 18), matSilver),
      'tp_hv_terminal'
    );
    eye.rotation.y = Math.PI / 2;
    eye.position.y = 1.06;

    // #10 Arcing Horns (curved double metallic spark-gap rods flanking HV bushing)
    const buildHorn = (zOffset: number, height: number) => {
      const pts = [
        new THREE.Vector3(0, 0.08, zOffset * 0.95),
        new THREE.Vector3(0, height * 0.55, zOffset * 1.15),
        new THREE.Vector3(0, height, zOffset * 0.72),
      ];
      const curve = new THREE.CatmullRomCurve3(pts);
      const hornGeo = new THREE.TubeGeometry(curve, 12, 0.013, 8, false);
      return prepMesh(new THREE.Mesh(hornGeo, matSilver), 'tp_arcing_horn');
    };
    const lowerHorn = buildHorn(0.18, 0.44);
    const upperHornPts = [
      new THREE.Vector3(0, 0.84, 0.04),
      new THREE.Vector3(0, 0.76, 0.16),
      new THREE.Vector3(0, 0.58, 0.15),
    ];
    const upperHorn = prepMesh(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(upperHornPts), 12, 0.013, 8, false),
        matSilver
      ),
      'tp_arcing_horn'
    );

    hvGroup.add(gsk, base, core, cap, lug, eye, lowerHorn, upperHorn);
    group.add(hvGroup);
  });

  // --- #4: Lifting Lugs (curved hooks on upper left & right tank corners) ---
  [-1, 1].forEach((sideSign) => {
    const lugGroup = new THREE.Group();
    const plate = prepMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.06), matTankGray),
      'tp_lifting_lugs'
    );
    plate.position.set(sideSign * (tankW / 2 + 0.06), tankTopY - 0.18, 0);
    const hook = prepMesh(
      new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.024, 10, 18, Math.PI * 1.15), matTankGray),
      'tp_lifting_lugs'
    );
    hook.rotation.z = sideSign > 0 ? Math.PI * 0.45 : -Math.PI * 1.6;
    hook.position.set(sideSign * (tankW / 2 + 0.1), tankTopY - 0.21, 0);
    lugGroup.add(plate, hook);
    group.add(lugGroup);
  });

  // --- #6: Oil Drain Valve (bottom-left bare tank wall, clear below side fins) ---
  const dvGroup = new THREE.Group();
  dvGroup.position.set(-tankW / 2, 0.31, 0.48);

  const dvGasket = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.088, 0.022, 20), matGasket),
    'tp_oil_drain_valve'
  );
  dvGasket.rotation.z = Math.PI / 2;
  dvGasket.position.x = -0.008;

  const dvCollar = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.02, 20), matDarkSteel),
    'tp_oil_drain_valve'
  );
  dvCollar.rotation.z = Math.PI / 2;
  dvCollar.position.x = -0.024;

  const dvPipe = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.42, 16), matSilver),
    'tp_oil_drain_valve'
  );
  dvPipe.rotation.z = Math.PI / 2;
  dvPipe.position.x = -0.21;

  const dvStem = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.125, 10), matSilver),
    'tp_oil_drain_valve'
  );
  dvStem.position.set(-0.34, 0.07, 0);

  const dvWheel = prepMesh(
    new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.016, 10, 22), matRubberWheel),
    'tp_oil_drain_valve'
  );
  dvWheel.rotation.x = Math.PI / 2;
  dvWheel.position.set(-0.34, 0.132, 0);

  const spoke1 = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.018), matRubberWheel), 'tp_oil_drain_valve');
  spoke1.position.set(-0.34, 0.132, 0);
  const spoke2 = spoke1.clone();
  spoke2.rotation.y = Math.PI / 2;
  dvGroup.add(dvGasket, dvCollar, dvPipe, dvStem, dvWheel, spoke1, spoke2);
  group.add(dvGroup);

  // --- #7: Off-Load Tap Changer (metallic cylindrical knob on top lid) ---
  const tapGroup = new THREE.Group();
  tapGroup.position.set(0.32, lidTopY, -0.05);
  const tapGsk = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.11, 0.024, 20), matGasket),
    'tp_tap_changer'
  );
  tapGsk.position.y = 0.012;
  const tapBase = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.092, 0.09, 20), matDarkSteel),
    'tp_tap_changer'
  );
  tapBase.position.y = 0.068;
  const tapKnob = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.075, 22), matSilver),
    'tp_tap_changer'
  );
  tapKnob.position.y = 0.15;
  const tapCap = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.16), matSilver),
    'tp_tap_changer'
  );
  tapCap.position.y = 0.2;
  tapGroup.add(tapGsk, tapBase, tapKnob, tapCap);
  group.add(tapGroup);

  // --- #11: Lifting Eye (arched eye loop on top lid side edges) ---
  [-1, 1].forEach((sideSign) => {
    const eye = prepMesh(
      new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.024, 12, 20, Math.PI), matSilver),
      'tp_lifting_eye'
    );
    eye.position.set(sideSign * 1.24, lidTopY, -0.15);
    group.add(eye);
  });

  // --- #12: Pressure Relief Valve (right side of top lid, clear of front-right HV bushing) ---
  const prdGroup = new THREE.Group();
  prdGroup.position.set(1.18, lidTopY, 0.36);
  const prdGsk = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.124, 0.024, 22), matGasket),
    'tp_pressure_relief'
  );
  prdGsk.position.y = 0.012;
  const prdBase = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.11, 0.07, 20), matSilver),
    'tp_pressure_relief'
  );
  prdBase.position.y = 0.056;
  const prdCap = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.104, 0.045, 20), matSilver),
    'tp_pressure_relief'
  );
  prdCap.position.y = 0.11;
  prdGroup.add(prdGsk, prdBase, prdCap);
  group.add(prdGroup);

  // --- #13: Earthing Terminals for Surge Arrester (3 studs across upper front beam) ---
  [-0.76, 0.0, 0.76].forEach((ex) => {
    const stud = new THREE.Group();
    stud.position.set(ex, tankTopY - 0.18, tankD / 2 + 0.015);
    const washer = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.025, 16), matSilver),
      'tp_surge_earth'
    );
    washer.rotation.x = Math.PI / 2;
    const nut = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.042, 6), matBrass),
      'tp_surge_earth'
    );
    nut.rotation.x = Math.PI / 2;
    nut.position.z = 0.028;
    stud.add(washer, nut);
    group.add(stud);
  });

  let oilVisible = true;
  let cutawayEnabled = false;
  const syncVisibility = () => {
    frontClosureGroup.visible = !cutawayEnabled;
    lidGasketFront.visible = !cutawayEnabled;
    cutTrimGroup.visible = cutawayEnabled;
    oilMesh.visible = cutawayEnabled && oilVisible;
  };
  syncVisibility();

  return {
    group,
    setCutaway(enabled: boolean) {
      cutawayEnabled = enabled;
      syncVisibility();
    },
    setShowOil(visible: boolean) {
      oilVisible = visible;
      syncVisibility();
    },
    disposeTextures() {
      ratingTex.dispose();
      plateTex.dispose();
    },
  };
}
