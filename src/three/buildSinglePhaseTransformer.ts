import * as THREE from 'three';

export interface SinglePhaseBuildParams {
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

export interface SinglePhaseTransformerRig {
  group: THREE.Group;
  setCutaway: (enabled: boolean) => void;
  setShowOil: (visible: boolean) => void;
  disposeTextures: () => void;
}

function createPeaTankTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 2048;
  const h = 1024;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Base industrial PEA gray metallic paint
  ctx.fillStyle = '#8b9198';
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical satin variation
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(255,255,255,0.06)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
  grad.addColorStop(1, 'rgba(15,23,42,0.12)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Front face is centered at u = 0.5 (x = 1024) when mesh is rotated by Math.PI
  const cx = w * 0.5;

  // 480-240V stencil near top front
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 46px "Prompt", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('480-240V', cx, 118);

  // Subtle terminal labels below LV bushing row
  ctx.font = 'bold 34px sans-serif';
  ctx.fillStyle = '#111827';
  const termOffsets = [-180, -60, 60, 180];
  const termLabels = ['a1', 'b1', 'a2', 'b2'];
  termOffsets.forEach((dx, i) => {
    ctx.fillText(termLabels[i], cx + dx, 295);
  });

  // Rating Power "30" (bold white kVA marking)
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = 'rgba(30,41,59,0.22)';
  ctx.lineWidth = 3;
  ctx.font = '700 132px sans-serif';
  ctx.fillText('30', cx, 505);
  ctx.strokeText('30', cx, 505);

  // Subtle front emblem badge (PEA purple triangle + EEI)
  const bx = cx - 185;
  const by = 595;
  const bw = 370;
  const bh = 165;
  ctx.fillStyle = '#d1d5db';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeRect(bx, by, bw, bh);

  // Purple circular badge + triangle emblem
  const ex = bx + 92;
  const ey = by + bh / 2;
  ctx.strokeStyle = '#6b21a8';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(ex, ey, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7e22ce';
  ctx.beginPath();
  ctx.moveTo(ex, ey - 38);
  ctx.lineTo(ex + 36, ey + 26);
  ctx.lineTo(ex - 36, ey + 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('PEA', ex, ey + 14);

  // Divider line inside badge
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(bx + 185, by + 22);
  ctx.lineTo(bx + 185, by + bh - 22);
  ctx.stroke();

  // EEI bold lettering
  ctx.fillStyle = '#1f2937';
  ctx.font = '700 84px sans-serif';
  ctx.fillText('EEI', bx + 278, ey + 4);

  // Vertical red PEA Numbers on left & right flanks (matching photo)
  const drawVerticalRedText = (xPos: number, yStart: number, text: string) => {
    ctx.save();
    ctx.translate(xPos, yStart);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#b91c1c';
    ctx.font = '700 68px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  drawVerticalRedText(cx - 285, 290, '2 PEA-TR67');
  drawVerticalRedText(cx + 315, 290, '2 PEA-TR67');
  drawVerticalRedText(cx + 395, 345, '033885');

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createNameplateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 176);

  ctx.fillStyle = '#f1f5f9';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('1-PHASE TRANSFORMER', 22, 34);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 44);
  ctx.lineTo(238, 44);
  ctx.stroke();

  ctx.font = '14px monospace';
  const rows = [
    'RATING : 30 kVA',
    'PHASE  : 1-PHASE 50Hz',
    'HV     : 22 kV',
    'LV     : 480 / 240 V',
    'COOLING: ONAN (OIL)',
    'STD    : TIS 384-2543',
  ];
  rows.forEach((line, i) => {
    ctx.fillText(line, 24, 68 + i * 20);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildSinglePhaseTransformer(
  params: SinglePhaseBuildParams
): SinglePhaseTransformerRig {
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
  const tankTex = createPeaTankTexture(maxAnisotropy);
  const nameplateTex = createNameplateTexture(maxAnisotropy);

  const matPeaTank = new THREE.MeshStandardMaterial({
    map: tankTex,
    metalness: 0.36,
    roughness: 0.56,
    side: THREE.DoubleSide,
  });
  const matPeaGray = new THREE.MeshStandardMaterial({
    color: 0x8b9198,
    metalness: 0.38,
    roughness: 0.54,
    side: THREE.DoubleSide,
  });
  const matRedKnob = new THREE.MeshStandardMaterial({
    color: 0xc81e1e,
    metalness: 0.18,
    roughness: 0.38,
  });
  const matNameplate = new THREE.MeshStandardMaterial({
    map: nameplateTex,
    metalness: 0.72,
    roughness: 0.32,
  });
  const matHitZone = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const tankR = 0.78;
  const tankH = 2.02;

  // Base bottom rim plate (grounded flush at y = 0)
  const bottomDisc = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(tankR + 0.015, tankR + 0.025, 0.07, 48), matPeaGray),
    'sp_rating_power',
    true,
    true,
    false
  );
  bottomDisc.position.y = 0.035;
  group.add(bottomDisc);

  // Full cylindrical body (closed state — shows complete seamless PEA decals)
  const fullTankShell = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(tankR, tankR, tankH, 56, 1, true), matPeaTank),
    'sp_rating_power',
    true,
    true,
    false
  );
  fullTankShell.position.y = tankH / 2 + 0.04;
  fullTankShell.rotation.y = Math.PI; // places u=0.5 front artwork on +Z
  group.add(fullTankShell);

  // Rear shell for cutaway mode (keeps back 225 deg closed when cutaway opens +Z front)
  const cutAngleSpan = (Math.PI * 135) / 180; // 135 deg opening centered on +Z front after rotation.y = Math.PI
  const rearTankShell = prepMesh(
    new THREE.Mesh(
      new THREE.CylinderGeometry(
        tankR,
        tankR,
        tankH,
        48,
        1,
        true,
        Math.PI + cutAngleSpan / 2,
        Math.PI * 2 - cutAngleSpan
      ),
      matPeaGray
    ),
    'sp_pea_number',
    true,
    true,
    false
  );
  rearTankShell.position.y = tankH / 2 + 0.04;
  rearTankShell.rotation.y = Math.PI;
  rearTankShell.visible = false;
  group.add(rearTankShell);

  // Subtle cutaway border trim strips (visible in cutaway mode)
  const cutTrimGroup = new THREE.Group();
  [-cutAngleSpan / 2, cutAngleSpan / 2].forEach((a) => {
    const strip = prepMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.026, tankH, 0.045), matCutFrame),
      'sp_rating_power',
      false,
      false,
      false
    );
    strip.position.set(Math.sin(a) * tankR, tankH / 2 + 0.04, Math.cos(a) * tankR);
    strip.rotation.y = a;
    cutTrimGroup.add(strip);
  });
  cutTrimGroup.visible = false;
  group.add(cutTrimGroup);

  // Active Internal Single-Phase Core + Windings (revealed in cutaway mode)
  const coreGroup = new THREE.Group();
  const spCoreLegL = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.32, 0.36), matCoreSteel), 'sp_rating_power', true, true, false);
  spCoreLegL.position.set(-0.26, 1.0, 0);
  const spCoreLegR = spCoreLegL.clone();
  spCoreLegR.position.x = 0.26;
  const spYokeBot = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.2, 0.36), matCoreSteel), 'sp_rating_power', true, true, false);
  spYokeBot.position.set(0, 0.36, 0);
  const spYokeTop = spYokeBot.clone();
  spYokeTop.position.y = 1.62;
  coreGroup.add(spCoreLegL, spCoreLegR, spYokeBot, spYokeTop);

  // Concentric LV + HV copper windings around center window
  const spLvCoil = prepMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.94, 32), matCopperInner), 'sp_lv_bushing', true, true, false);
  spLvCoil.position.set(0, 1.0, 0);
  const spHvCoil = prepMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.88, 36, 1, true), matCopperOuter), 'sp_hv_bushing', true, true, false);
  spHvCoil.position.set(0, 1.0, 0);
  const spBarrierTop = prepMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.04, 36), matPressboard), 'sp_hv_bushing', false, false, false);
  spBarrierTop.position.set(0, 1.46, 0);
  const spBarrierBot = spBarrierTop.clone();
  spBarrierBot.position.y = 0.54;
  coreGroup.add(spLvCoil, spHvCoil, spBarrierTop, spBarrierBot);
  group.add(coreGroup);

  // Internal Oil cylinder (visible when cutaway is ON and showOil is ON)
  const spOil = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(tankR - 0.06, tankR - 0.06, tankH - 0.26, 40), matOil),
    'sp_drain_valve',
    false,
    false,
    false
  );
  spOil.position.y = (tankH - 0.26) / 2 + 0.08;
  spOil.renderOrder = 2;
  spOil.visible = false;
  group.add(spOil);

  // Top rim collar & bolted circular cover lid
  const topCollar = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(tankR + 0.045, tankR + 0.03, 0.06, 56), matPeaGray),
    'sp_hand_hole',
    true,
    true,
    false
  );
  topCollar.position.y = tankH + 0.04;
  group.add(topCollar);

  // Main tank lid perimeter rubber gasket ring
  const lidGasket = prepMesh(
    new THREE.Mesh(new THREE.TorusGeometry(tankR + 0.04, 0.022, 12, 56), matGasket),
    'sp_hand_hole',
    true,
    true,
    false
  );
  lidGasket.rotation.x = Math.PI / 2;
  lidGasket.position.y = tankH + 0.072;
  group.add(lidGasket);

  const topLid = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(tankR + 0.06, tankR + 0.06, 0.07, 56), matPeaGray),
    'sp_hand_hole',
    true,
    true,
    false
  );
  topLid.position.y = tankH + 0.11;
  group.add(topLid);

  // Lid rim clamping bolts
  const rimBoltGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const b = new THREE.Mesh(rimBoltGeo, matSilver);
    b.position.set(Math.sin(ang) * (tankR + 0.01), tankH + 0.155, Math.cos(ang) * (tankR + 0.01));
    group.add(b);
  }

  // Clickable decal hit zones for #7 PEA Number & #8 Rating Power
  const ratingHit = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.36, 0.08), matHitZone), 'sp_rating_power', false, false, true);
  ratingHit.position.set(0, 1.0, tankR + 0.01);
  group.add(ratingHit);

  const peaHitL = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.25), matHitZone), 'sp_pea_number', false, false, true);
  peaHitL.position.set(-0.69, 1.05, 0.36);
  peaHitL.rotation.y = -0.5;
  group.add(peaHitL);

  const peaHitR = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.32), matHitZone), 'sp_pea_number', false, false, true);
  peaHitR.position.set(0.68, 1.05, 0.35);
  peaHitR.rotation.y = 0.52;
  group.add(peaHitR);

  // --- #1 & #2: HV Bushings (2x) + HV Terminal Connectors + base gaskets ---
  const createSpHvBushing = (xPos: number) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(xPos, tankH + 0.145, 0);

    // Base rubber gasket
    const gasket = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.168, 0.026, 24), matGasket),
      'sp_hv_bushing'
    );
    gasket.position.y = 0.012;
    bGroup.add(gasket);

    // Mounting flange
    const flange = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.075, 20), matDarkSteel),
      'sp_hv_bushing'
    );
    flange.position.y = 0.055;
    bGroup.add(flange);

    // Porcelain core
    const core = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.72, 20), matPorcelain),
      'sp_hv_bushing'
    );
    core.position.y = 0.45;
    bGroup.add(core);

    // 4 glazed porcelain sheds (tall PEA style)
    for (let i = 0; i < 4; i++) {
      const sy = 0.18 + i * 0.175;
      const rScale = 1 - i * 0.05;
      const shed = prepMesh(
        new THREE.Mesh(new THREE.CylinderGeometry(0.085 * rScale, 0.185 * rScale, 0.06, 24), matPorcelain),
        'sp_hv_bushing'
      );
      shed.position.y = sy;
      bGroup.add(shed);
    }

    // #1 HV Terminal Connector (silver/aluminum eyebolt clamp)
    const cap = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.08, 16), matSilver),
      'sp_hv_terminal'
    );
    cap.position.y = 0.85;
    bGroup.add(cap);

    const lug = prepMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.14, 0.085), matSilver),
      'sp_hv_terminal'
    );
    lug.position.set(0, 0.96, 0);
    bGroup.add(lug);

    const eyeBolt = prepMesh(
      new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.014, 10, 18), matSilver),
      'sp_hv_terminal'
    );
    eyeBolt.rotation.y = Math.PI / 2;
    eyeBolt.position.set(0, 1.05, 0);
    bGroup.add(eyeBolt);

    group.add(bGroup);
  };
  createSpHvBushing(-0.36);
  createSpHvBushing(0.36);

  // --- #15: Hand Hole (circular bolted cover between HV bushings with gasket) ---
  const hhGroup = new THREE.Group();
  hhGroup.position.set(0, tankH + 0.145, 0);

  const hhGasket = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.188, 0.024, 28), matGasket),
    'sp_hand_hole'
  );
  hhGasket.position.y = 0.012;
  hhGroup.add(hhGasket);

  const hhCover = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.175, 0.048, 28), matPeaGray),
    'sp_hand_hole'
  );
  hhCover.position.y = 0.04;
  hhGroup.add(hhCover);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bolt = prepMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), matSilver), 'sp_hand_hole');
    bolt.position.set(Math.cos(a) * 0.125, 0.072, Math.sin(a) * 0.125);
    hhGroup.add(bolt);
  }
  group.add(hhGroup);

  // --- #3: Mounting Brackets (left & right on top lid rim for surge arresters) ---
  [-1, 1].forEach((side) => {
    const mb = new THREE.Group();
    const plate = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.14), matPeaGray), 'sp_mounting_bracket');
    plate.position.set(side * (tankR + 0.13), tankH + 0.1, 0);
    const lip = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.14), matPeaGray), 'sp_mounting_bracket');
    lip.position.set(side * (tankR + 0.21), tankH + 0.07, 0);
    mb.add(plate, lip);
    group.add(mb);
  });

  // --- #4: Lifting Lugs (left & right upper tank sides) ---
  [-1, 1].forEach((side) => {
    const lugGroup = new THREE.Group();
    const ear = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.045), matPeaGray), 'sp_lifting_lug');
    ear.position.set(side * (tankR + 0.07), 1.88, 0);
    const gusset = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.052), matDarkSteel), 'sp_lifting_lug');
    gusset.position.set(side * (tankR + 0.095), 1.9, 0);
    lugGroup.add(ear, gusset);
    group.add(lugGroup);
  });

  // --- #5: Earthing Terminal for Surge Arrester ---
  const surgeEarth = new THREE.Group();
  const seAngle = -0.58; // front-left side
  surgeEarth.position.set(Math.sin(seAngle) * (tankR + 0.01), 1.72, Math.cos(seAngle) * (tankR + 0.01));
  surgeEarth.rotation.y = seAngle;
  const sePad = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.065, 0.03), matSilver), 'sp_surge_earth');
  const seStud = prepMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.09, 10), matBrass), 'sp_surge_earth');
  seStud.rotation.x = Math.PI / 2;
  seStud.position.z = 0.045;
  const seNut = prepMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.025, 6), matBrass), 'sp_surge_earth');
  seNut.rotation.x = Math.PI / 2;
  seNut.position.z = 0.075;
  surgeEarth.add(sePad, seStud, seNut);
  group.add(surgeEarth);

  // --- #14 & #6: LV Bushings (4x front) + LV Terminal Connectors + base gaskets ---
  const lvAngles = [-0.52, -0.17, 0.17, 0.52];
  lvAngles.forEach((ang) => {
    const lvGroup = new THREE.Group();
    lvGroup.position.set(Math.sin(ang) * tankR, 1.56, Math.cos(ang) * tankR);
    lvGroup.rotation.y = ang;
    lvGroup.rotation.x = Math.PI / 2; // point outward +Z

    // Base rubber gasket
    const gasket = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.084, 0.022, 20), matGasket),
      'sp_lv_bushing'
    );
    gasket.position.y = 0.008;
    lvGroup.add(gasket);

    const flange = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.072, 0.042, 18), matDarkSteel),
      'sp_lv_bushing'
    );
    flange.position.y = 0.036;
    lvGroup.add(flange);

    const porce = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.056, 0.14, 18), matPorcelain),
      'sp_lv_bushing'
    );
    porce.position.y = 0.12;
    lvGroup.add(porce);

    const shed = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.078, 0.032, 20), matPorcelain),
      'sp_lv_bushing'
    );
    shed.position.y = 0.11;
    lvGroup.add(shed);

    // #6 LV Terminal Connector
    const stud = prepMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 12), matBrass),
      'sp_lv_terminal'
    );
    stud.position.y = 0.22;
    lvGroup.add(stud);

    const clamp = prepMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.085, 0.072), matSilver),
      'sp_lv_terminal'
    );
    clamp.position.set(0, 0.26, 0);
    lvGroup.add(clamp);

    group.add(lvGroup);
  });

  // --- #9: Oil Drain Valve (bottom front, red handwheel + flange gasket) ---
  const dvGroup = new THREE.Group();
  dvGroup.position.set(0, 0.26, tankR);

  const dvGasket = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.076, 0.022, 20), matGasket),
    'sp_drain_valve'
  );
  dvGasket.rotation.x = Math.PI / 2;
  dvGasket.position.z = 0.008;
  dvGroup.add(dvGasket);

  const dvPipe = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.16, 14), matBrass),
    'sp_drain_valve'
  );
  dvPipe.rotation.x = Math.PI / 2;
  dvPipe.position.z = 0.08;
  dvGroup.add(dvPipe);

  const dvSpout = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.09, 12), matBrass),
    'sp_drain_valve'
  );
  dvSpout.position.set(0, -0.045, 0.13);
  dvGroup.add(dvSpout);

  const dvStem = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.08, 10), matSilver),
    'sp_drain_valve'
  );
  dvStem.position.set(0, 0.055, 0.12);
  dvGroup.add(dvStem);

  const dvWheel = prepMesh(
    new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 10, 22), matRedKnob),
    'sp_drain_valve'
  );
  dvWheel.rotation.x = Math.PI / 2;
  dvWheel.position.set(0, 0.095, 0.12);
  dvGroup.add(dvWheel);

  const dvCross1 = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.016, 0.016), matRedKnob), 'sp_drain_valve');
  dvCross1.position.set(0, 0.095, 0.12);
  const dvCross2 = dvCross1.clone();
  dvCross2.rotation.y = Math.PI / 2;
  dvGroup.add(dvCross1, dvCross2);
  group.add(dvGroup);

  // --- #10: Supporting Lugs / Pole-Mounting Brackets (2 sets on back -Z) ---
  [0.62, 1.66].forEach((by) => {
    const bSet = new THREE.Group();
    const backBar = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.05), matPeaGray), 'sp_supporting_lugs');
    backBar.position.set(0, by, -(tankR + 0.02));
    bSet.add(backBar);

    [-0.36, 0.36].forEach((lx) => {
      const arm = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.22, 0.42), matPeaGray), 'sp_supporting_lugs');
      arm.position.set(lx, by, -(tankR + 0.22));
      bSet.add(arm);

      const holeCap = prepMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.062, 14), matDarkSteel), 'sp_supporting_lugs');
      holeCap.rotation.z = Math.PI / 2;
      holeCap.position.set(lx, by, -(tankR + 0.35));
      bSet.add(holeCap);
    });
    group.add(bSet);
  });

  // --- #11: Off-Load Tap Changer (bright red knob on right-rear flank) ---
  const tapAng = Math.PI * 0.58; // +X, slightly toward -Z
  const tapGroup = new THREE.Group();
  tapGroup.position.set(Math.sin(tapAng) * tankR, 1.62, Math.cos(tapAng) * tankR);
  tapGroup.rotation.y = tapAng;

  const tapGasket = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.075, 0.02, 20), matGasket),
    'sp_tap_changer'
  );
  tapGasket.rotation.x = Math.PI / 2;
  tapGasket.position.z = 0.008;
  tapGroup.add(tapGasket);

  const tapBase = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.062, 0.05, 18), matDarkSteel),
    'sp_tap_changer'
  );
  tapBase.rotation.x = Math.PI / 2;
  tapBase.position.z = 0.04;
  tapGroup.add(tapBase);

  const tapKnob = prepMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.082, 0.065, 24), matRedKnob),
    'sp_tap_changer'
  );
  tapKnob.rotation.x = Math.PI / 2;
  tapKnob.position.z = 0.095;
  tapGroup.add(tapKnob);

  const tapPointer = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.14, 0.03), matRedKnob),
    'sp_tap_changer'
  );
  tapPointer.position.set(0, 0.02, 0.13);
  tapGroup.add(tapPointer);
  group.add(tapGroup);

  // --- #12: Earthing Terminal (lower right-rear side) ---
  const ethAng = Math.PI * 0.56;
  const ethGroup = new THREE.Group();
  ethGroup.position.set(Math.sin(ethAng) * tankR, 0.45, Math.cos(ethAng) * tankR);
  ethGroup.rotation.y = ethAng;
  const ethPad = prepMesh(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.03), matPeaGray), 'sp_earthing_terminal');
  const ethStud = prepMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 10), matBrass), 'sp_earthing_terminal');
  ethStud.rotation.x = Math.PI / 2;
  ethStud.position.z = 0.05;
  const ethNut = prepMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.028, 6), matBrass), 'sp_earthing_terminal');
  ethNut.rotation.x = Math.PI / 2;
  ethNut.position.z = 0.082;
  ethGroup.add(ethPad, ethStud, ethNut);
  group.add(ethGroup);

  // --- #13: Name Plate (lower right-rear flank) ---
  const npAng = Math.PI * 0.67;
  const npGroup = new THREE.Group();
  npGroup.position.set(Math.sin(npAng) * (tankR + 0.014), 0.36, Math.cos(npAng) * (tankR + 0.014));
  npGroup.rotation.y = npAng;
  const npPlate = prepMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.016), matNameplate),
    'sp_name_plate'
  );
  npGroup.add(npPlate);
  group.add(npGroup);

  let oilVisible = true;
  let cutawayEnabled = false;
  const syncVisibility = () => {
    fullTankShell.visible = !cutawayEnabled;
    rearTankShell.visible = cutawayEnabled;
    cutTrimGroup.visible = cutawayEnabled;
    spOil.visible = cutawayEnabled && oilVisible;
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
      tankTex.dispose();
      nameplateTex.dispose();
    },
  };
}
