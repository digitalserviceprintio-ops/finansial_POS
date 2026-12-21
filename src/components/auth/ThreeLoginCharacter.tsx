import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type CharacterPhase =
  | 'walk_in'
  | 'wave'
  | 'walk_to_form'
  | 'carry_and_place'
  | 'step_back'
  | 'idle';

export interface CardTransformState {
  x: number;
  y: number;
  scale: number;
  rotateZ: number;
  opacity: number;
  shadowBoost: number;
}

interface ThreeLoginCharacterProps {
  isDark: boolean;
  replayKey: number;
  cardWidthPx?: number;
  onCardTransform?: (state: CardTransformState) => void;
  onPhaseChange?: (phase: CharacterPhase) => void;
}

// Smooth easing curves
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutCubic = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const easeOutBack = (t: number): number => {
  const x = clamp01(t);
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const damp = (current: number, target: number, lambda: number, dt: number): number =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

// Safe rounded-rect canvas helper (avoids TypeError on older browsers without ctx.roundRect)
function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

// Procedural bold "2R" shirt print texture (front & back)
function createShirt2RTexture(variant: 'front' | 'back'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 384);

    if (variant === 'front') {
      // Subtle crisp translucent backing glow for readability
      const grad = ctx.createRadialGradient(256, 196, 16, 256, 196, 180);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 384);

      // Subtle underline accent bar
      ctx.fillStyle = '#38BDF8';
      drawRoundedRect(ctx, 148, 294, 216, 16, 8);
      ctx.fill();

      // Bold crisp "2R" athletic display mark
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 228px Inter, system-ui, -apple-system, sans-serif';

      // Crisp dark navy outline shadow for 3D pop against blue shirt
      ctx.lineWidth = 16;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.strokeText('2R', 256, 192);

      // Pure white fill
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('2R', 256, 186);
    } else {
      // Clean subtle back collar mark
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 132px Inter, system-ui, -apple-system, sans-serif';
      ctx.lineWidth = 10;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.strokeText('2R', 256, 178);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillText('2R', 256, 174);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Procedural soft radial contact shadow texture
function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
    grad.addColorStop(0.45, 'rgba(15, 23, 42, 0.22)');
    grad.addColorStop(0.75, 'rgba(15, 23, 42, 0.06)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface CharacterRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightLeg: THREE.Group;
  rightKnee: THREE.Group;
  leftArm: THREE.Group;
  leftElbow: THREE.Group;
  rightArm: THREE.Group;
  rightElbow: THREE.Group;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouthGroup: THREE.Group;
  shadowMesh: THREE.Mesh;
  handAnchorWorld: THREE.Object3D;
}

function buildCharacter(shadowEnabled: boolean): CharacterRig {
  const root = new THREE.Group();

  // Materials — crafted with distinct PBR roughness/metalness values
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0x1668f3,
    roughness: 0.72,
    metalness: 0.04,
  });
  const shirtTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.65,
    metalness: 0.02,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf5c8a8,
    roughness: 0.58,
    metalness: 0.02,
  });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: 0xf4978e,
    roughness: 0.85,
    metalness: 0.0,
    transparent: true,
    opacity: 0.34,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e29,
    roughness: 0.42,
    metalness: 0.12,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.84,
    metalness: 0.03,
  });
  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.5,
    metalness: 0.1,
  });
  const buckleMat = new THREE.MeshStandardMaterial({
    color: 0xd4d4d8,
    roughness: 0.24,
    metalness: 0.88,
  });
  const shoeUpperMat = new THREE.MeshStandardMaterial({
    color: 0x0f52ba,
    roughness: 0.52,
    metalness: 0.08,
  });
  const shoeSoleMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.62,
    metalness: 0.04,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.02,
  });
  const eyePupilMat = new THREE.MeshStandardMaterial({
    color: 0x111318,
    roughness: 0.08,
    metalness: 0.15,
  });
  const mouthMat = new THREE.MeshStandardMaterial({
    color: 0x9f3f48,
    roughness: 0.48,
    metalness: 0.02,
  });
  const teethMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.02,
  });
  const buttonMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.35,
    metalness: 0.2,
  });

  const shirt2RFrontTex = createShirt2RTexture('front');
  const shirt2RFrontMat = new THREE.MeshStandardMaterial({
    map: shirt2RFrontTex,
    transparent: true,
    roughness: 0.56,
    metalness: 0.02,
    depthWrite: false,
  });

  const shirt2RBackTex = createShirt2RTexture('back');
  const shirt2RBackMat = new THREE.MeshStandardMaterial({
    map: shirt2RBackTex,
    transparent: true,
    roughness: 0.56,
    metalness: 0.02,
    depthWrite: false,
  });

  // Backwards cap materials (matte streetwear charcoal + electric sky-blue underbrim)
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x161b26,
    roughness: 0.84,
    metalness: 0.04,
  });
  const capAccentMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.62,
    metalness: 0.08,
  });
  const capStrapMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.55,
    metalness: 0.06,
  });
  const capHoleMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.9,
    metalness: 0.0,
  });

  const enableShadow = (mesh: THREE.Mesh) => {
    mesh.castShadow = shadowEnabled;
    mesh.receiveShadow = shadowEnabled;
    return mesh;
  };

  // --- PELVIS (hip pivot at y = 0.78) ---
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.78, 0);
  root.add(pelvis);

  const hipMesh = enableShadow(
    new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.14, 8, 20), pantsMat)
  );
  hipMesh.rotation.z = Math.PI / 2;
  hipMesh.scale.set(1, 0.96, 0.84);
  hipMesh.position.set(0, 0.02, 0);
  pelvis.add(hipMesh);

  // Helper to build articulated leg
  const buildLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.145, -0.02, 0);
    pelvis.add(legPivot);

    const thigh = enableShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.24, 8, 16), pantsMat)
    );
    thigh.position.set(0, -0.17, 0);
    legPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.35, 0);
    legPivot.add(kneePivot);

    const shin = enableShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.24, 8, 16), pantsMat)
    );
    shin.position.set(0, -0.16, 0);
    kneePivot.add(shin);

    // Rolled cuff trim at ankle
    const cuff = enableShadow(
      new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.017, 8, 18), shoeSoleMat)
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.3, 0);
    kneePivot.add(cuff);

    // Sneaker group anchored cleanly so bottom sits at y = 0 in standing pose
    const shoe = new THREE.Group();
    shoe.position.set(0, -0.36, 0.03);
    kneePivot.add(shoe);

    const sole = enableShadow(
      new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.048, 0.29), shoeSoleMat)
    );
    sole.position.set(0, -0.026, 0.03);
    shoe.add(sole);

    const soleToe = enableShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.048, 16), shoeSoleMat)
    );
    soleToe.position.set(0, -0.026, 0.16);
    shoe.add(soleToe);

    const soleHeel = enableShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.048, 16), shoeSoleMat)
    );
    soleHeel.position.set(0, -0.026, -0.095);
    shoe.add(soleHeel);

    const upper = enableShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.11, 8, 16), shoeUpperMat)
    );
    upper.rotation.x = Math.PI / 2;
    upper.scale.set(1.0, 1.0, 0.72);
    upper.position.set(0, 0.022, 0.04);
    shoe.add(upper);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.164, 0.018, 0.12),
      shoeSoleMat
    );
    stripe.position.set(0, 0.018, 0.02);
    shoe.add(stripe);

    return { legPivot, kneePivot };
  };

  const leftLegBuilt = buildLeg(-1);
  const rightLegBuilt = buildLeg(1);

  // --- TORSO ---
  const torso = new THREE.Group();
  torso.position.set(0, 0.08, 0);
  pelvis.add(torso);

  // Belt
  const belt = enableShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.242, 0.06, 28), beltMat)
  );
  belt.scale.set(1.05, 1, 0.8);
  belt.position.set(0, 0.01, 0);
  torso.add(belt);

  const buckle = enableShadow(
    new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.052, 0.028), buckleMat)
  );
  buckle.position.set(0, 0.01, 0.2);
  torso.add(buckle);

  // Sculpted Polo Shirt Lathe silhouette (smooth rounded shoulders + waist)
  const torsoPoints: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.23, 0.0),
    new THREE.Vector2(0.255, 0.12),
    new THREE.Vector2(0.29, 0.34),
    new THREE.Vector2(0.305, 0.48),
    new THREE.Vector2(0.25, 0.56),
    new THREE.Vector2(0.11, 0.60),
    new THREE.Vector2(0.0, 0.60),
  ];
  const torsoMesh = enableShadow(
    new THREE.Mesh(new THREE.LatheGeometry(torsoPoints, 32), shirtMat)
  );
  torsoMesh.scale.set(1.06, 1, 0.78);
  torsoMesh.position.set(0, 0.02, 0);
  torso.add(torsoMesh);

  // Crisp Crewneck Collar Rib (clean streetwear tee look that showcases "2R")
  const collar = enableShadow(
    new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.03, 12, 28), shirtTrimMat)
  );
  collar.rotation.x = Math.PI / 2 - 0.1;
  collar.position.set(0, 0.608, 0.012);
  torso.add(collar);

  // Subtle curved front "2R" shirt print wrapped cleanly onto chest curvature
  const frontPrintGeo = new THREE.CylinderGeometry(
    0.305,
    0.295,
    0.29,
    24,
    1,
    true,
    -0.68,
    1.36
  );
  const frontPrint = new THREE.Mesh(frontPrintGeo, shirt2RFrontMat);
  frontPrint.scale.set(1.06, 1, 0.8);
  frontPrint.position.set(0, 0.365, 0.004);
  torso.add(frontPrint);

  // Subtle curved back "2R" shirt print
  const backPrintGeo = new THREE.CylinderGeometry(
    0.305,
    0.295,
    0.22,
    20,
    1,
    true,
    Math.PI - 0.52,
    1.04
  );
  const backPrint = new THREE.Mesh(backPrintGeo, shirt2RBackMat);
  backPrint.scale.set(1.06, 1, 0.8);
  backPrint.position.set(0, 0.41, -0.004);
  torso.add(backPrint);

  // Neck
  const neck = enableShadow(
    new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.098, 0.14, 20), skinMat)
  );
  neck.position.set(0, 0.66, 0);
  torso.add(neck);

  // --- HEAD ---
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0.01);
  torso.add(head);

  // Rounded charming stylized head
  const cranium = enableShadow(
    new THREE.Mesh(new THREE.SphereGeometry(0.285, 32, 28), skinMat)
  );
  cranium.scale.set(0.98, 1.06, 0.94);
  cranium.position.set(0, 0.24, 0);
  head.add(cranium);

  // Ears
  for (const side of [-1, 1] as const) {
    const ear = enableShadow(
      new THREE.Mesh(new THREE.SphereGeometry(0.064, 16, 14), skinMat)
    );
    ear.scale.set(0.56, 1.0, 0.75);
    ear.position.set(side * 0.275, 0.22, -0.01);
    head.add(ear);
  }

  // Soft warm cheeks
  for (const side of [-1, 1] as const) {
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.054, 18), cheekMat);
    cheek.position.set(side * 0.15, 0.175, 0.236);
    cheek.rotation.y = side * 0.48;
    cheek.rotation.x = 0.12;
    head.add(cheek);
  }

  // Cute small nose
  const nose = enableShadow(
    new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), skinMat)
  );
  nose.scale.set(0.95, 0.88, 1.15);
  nose.position.set(0, 0.205, 0.272);
  head.add(nose);

  // Hair peeking underneath the backwards cap (clean side edges + back nape)
  const hairBack = enableShadow(
    new THREE.Mesh(new THREE.SphereGeometry(0.282, 22, 18), hairMat)
  );
  hairBack.scale.set(0.95, 0.82, 0.84);
  hairBack.position.set(0, 0.225, -0.088);
  head.add(hairBack);

  // Small front bangs tuft peeking cheerfully through the backwards cap snapback opening!
  const frontPeekTuft = enableShadow(
    new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.1, 8, 14), hairMat)
  );
  frontPeekTuft.rotation.z = Math.PI / 2 - 0.16;
  frontPeekTuft.position.set(-0.01, 0.388, 0.266);
  head.add(frontPeekTuft);

  const frontPeekTuftB = enableShadow(
    new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.065, 6, 12), hairMat)
  );
  frontPeekTuftB.rotation.z = Math.PI / 2 + 0.32;
  frontPeekTuftB.position.set(0.075, 0.382, 0.258);
  head.add(frontPeekTuftB);

  // Sideburns
  for (const side of [-1, 1] as const) {
    const sideburn = enableShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.09, 6, 10), hairMat)
    );
    sideburn.position.set(side * 0.245, 0.268, 0.075);
    sideburn.rotation.z = side * -0.14;
    head.add(sideburn);
  }

  // --- BACKWARDS BASEBALL CAP (topi terbalik) ---
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 0.285, -0.012);
  // Tilted slightly backwards & subtly cocked for playful streetwear silhouette
  capGroup.rotation.set(-0.18, 0, -0.04);
  head.add(capGroup);

  // Main rounded 6-panel crown
  const capCrown = enableShadow(
    new THREE.Mesh(
      new THREE.SphereGeometry(0.304, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.52),
      capMat
    )
  );
  capCrown.scale.set(1.01, 0.96, 1.01);
  capCrown.position.set(0, 0.02, 0);
  capGroup.add(capCrown);

  // Lower cap rim band with crisp sky-blue accent trim
  const capBand = enableShadow(
    new THREE.Mesh(new THREE.TorusGeometry(0.296, 0.02, 10, 34), capMat)
  );
  capBand.rotation.x = Math.PI / 2;
  capBand.scale.set(1.0, 1.0, 1.0);
  capBand.position.set(0, 0.02, 0);
  capGroup.add(capBand);

  const capTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.0085, 8, 34),
    capAccentMat
  );
  capTrim.rotation.x = Math.PI / 2;
  capTrim.position.set(0, 0.026, 0);
  capGroup.add(capTrim);

  // Top fabric button
  const capButton = enableShadow(
    new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), capAccentMat)
  );
  capButton.scale.set(1.0, 0.55, 1.0);
  capButton.position.set(0, 0.312, 0);
  capGroup.add(capButton);

  // Sculpted curved visor/brim pointing BACKWARD (-Z)!
  const brimShape = new THREE.Shape();
  brimShape.moveTo(-0.22, 0);
  brimShape.quadraticCurveTo(-0.24, 0.25, 0, 0.29);
  brimShape.quadraticCurveTo(0.24, 0.25, 0.22, 0);
  brimShape.closePath();

  const brimGeo = new THREE.ExtrudeGeometry(brimShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 16,
  });
  // Rotate so shape extends strictly along -Z (backward!)
  brimGeo.rotateX(-Math.PI / 2);

  // Slight classic arch curvature across brim X vertices
  const posAttr = brimGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const archDrop = -vx * vx * 0.95;
    // Slight backward lift toward tip
    const tipTilt = Math.max(0, -vz) * 0.1;
    posAttr.setY(i, posAttr.getY(i) + archDrop + tipTilt);
  }
  brimGeo.computeVertexNormals();

  const capBrimTop = enableShadow(new THREE.Mesh(brimGeo, capMat));
  capBrimTop.position.set(0, 0.015, -0.175);
  capGroup.add(capBrimTop);

  // Vibrant sky-blue under-brim layer directly beneath the backwards visor
  const capUnderBrim = new THREE.Mesh(brimGeo, capAccentMat);
  capUnderBrim.scale.set(0.96, 0.6, 0.96);
  capUnderBrim.position.set(0, 0.002, -0.175);
  capGroup.add(capUnderBrim);

  // Snapback keyhole cutout opening + crisp adjustment strap facing FORWARD (+Z)!
  const snapOpening = new THREE.Mesh(
    new THREE.CircleGeometry(0.072, 20, 0, Math.PI),
    capHoleMat
  );
  snapOpening.position.set(0, 0.032, 0.298);
  capGroup.add(snapOpening);

  const snapArchBorder = new THREE.Mesh(
    new THREE.TorusGeometry(0.074, 0.012, 8, 20, Math.PI),
    capAccentMat
  );
  snapArchBorder.position.set(0, 0.032, 0.298);
  capGroup.add(snapArchBorder);

  const snapStrap = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.026, 0.022),
    capStrapMat
  );
  snapStrap.position.set(0, 0.034, 0.305);
  capGroup.add(snapStrap);

  // Tiny snap fastener dots on the strap
  for (const dx of [-0.045, -0.015, 0.015, 0.045]) {
    const snapDot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0055, 0.0055, 0.008, 8),
      buttonMat
    );
    snapDot.rotation.x = Math.PI / 2;
    snapDot.position.set(dx, 0.034, 0.317);
    capGroup.add(snapDot);
  }

  // Subtle side crest badge so cap pops on profile & 3/4 angles
  const sidePin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.012, 16),
    capAccentMat
  );
  sidePin.rotation.z = Math.PI / 2;
  sidePin.position.set(0.285, 0.115, 0.03);
  capGroup.add(sidePin);

  // Expressive Eyes with catchlights & animated eyelids
  const buildEye = (side: -1 | 1) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.105, 0.258, 0.238);
    eyeGroup.rotation.y = side * 0.24;
    head.add(eyeGroup);

    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 18, 14),
      eyeWhiteMat
    );
    sclera.scale.set(0.95, 1.08, 0.45);
    eyeGroup.add(sclera);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 16, 14),
      eyePupilMat
    );
    pupil.scale.set(0.94, 1.06, 0.45);
    pupil.position.set(side * -0.004, -0.002, 0.015);
    eyeGroup.add(pupil);

    // Primary & secondary specular catchlights for alive Pixar look
    const catchBig = new THREE.Mesh(
      new THREE.SphereGeometry(0.013, 10, 10),
      eyeWhiteMat
    );
    catchBig.position.set(-0.013, 0.015, 0.031);
    eyeGroup.add(catchBig);

    const catchSmall = new THREE.Mesh(
      new THREE.SphereGeometry(0.006, 8, 8),
      eyeWhiteMat
    );
    catchSmall.position.set(0.014, -0.013, 0.03);
    eyeGroup.add(catchSmall);

    // Eyelid mesh (scales Y from 0.05 -> 1.1 during blink)
    const eyelid = new THREE.Mesh(
      new THREE.BoxGeometry(0.118, 0.125, 0.045),
      skinMat
    );
    eyelid.position.set(0, 0.06, 0.018);
    eyelid.scale.y = 0.04;
    eyeGroup.add(eyelid);

    // Friendly eyebrow
    const brow = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.016, 0.072, 6, 12),
      hairMat
    );
    brow.rotation.z = Math.PI / 2 + side * -0.14;
    brow.position.set(side * 0.105, 0.355, 0.236);
    brow.rotation.y = side * 0.22;
    head.add(brow);

    return { eyelid, brow };
  };

  const leftEye = buildEye(-1);
  const rightEye = buildEye(1);

  // Expressive smiling mouth
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.128, 0.256);
  head.add(mouthGroup);

  const smileArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.014, 10, 20, Math.PI),
    mouthMat
  );
  smileArc.rotation.z = Math.PI;
  smileArc.scale.set(1.22, 0.78, 0.8);
  mouthGroup.add(smileArc);

  const teethPeek = new THREE.Mesh(
    new THREE.BoxGeometry(0.074, 0.018, 0.012),
    teethMat
  );
  teethPeek.position.set(0, -0.008, 0.004);
  mouthGroup.add(teethPeek);

  // --- ARMS (Left & Right with elbow pivots for waving + carrying!) ---
  const buildArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.335, 0.505, 0);
    torso.add(armPivot);

    // Polo short sleeve shoulder cap
    const shoulder = enableShadow(
      new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 16), shirtMat)
    );
    armPivot.add(shoulder);

    const sleeve = enableShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.082, 0.16, 18), shirtMat)
    );
    sleeve.position.set(side * 0.01, -0.075, 0);
    armPivot.add(sleeve);

    const sleeveTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.082, 0.014, 8, 18),
      shirtTrimMat
    );
    sleeveTrim.rotation.x = Math.PI / 2;
    sleeveTrim.position.set(side * 0.01, -0.15, 0);
    armPivot.add(sleeveTrim);

    // Upper arm skin
    const upperArm = enableShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.12, 8, 14), skinMat)
    );
    upperArm.position.set(side * 0.012, -0.19, 0);
    armPivot.add(upperArm);

    // Elbow pivot
    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(side * 0.012, -0.275, 0);
    armPivot.add(elbowPivot);

    const forearm = enableShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.19, 8, 14), skinMat)
    );
    forearm.position.set(0, -0.135, 0);
    elbowPivot.add(forearm);

    // Sculpted cute hand (palm + thumb)
    const hand = new THREE.Group();
    hand.position.set(0, -0.27, 0.01);
    elbowPivot.add(hand);

    const palm = enableShadow(
      new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), skinMat)
    );
    palm.scale.set(0.88, 1.12, 0.62);
    hand.add(palm);

    const thumb = enableShadow(
      new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.052, 6, 10), skinMat)
    );
    thumb.position.set(side * -0.055, 0.025, 0.015);
    thumb.rotation.z = side * 0.68;
    hand.add(thumb);

    return { armPivot, elbowPivot };
  };

  const leftArmBuilt = buildArm(-1);
  const rightArmBuilt = buildArm(1);

  // Invisible anchor sitting right between hands in front of character for projecting carried card
  const handAnchorWorld = new THREE.Object3D();
  handAnchorWorld.position.set(0.46, 0.96, 0.25);
  root.add(handAnchorWorld);

  // Soft Ground Contact Shadow
  const shadowTex = createContactShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.68), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0, 0.005, 0);

  return {
    root,
    pelvis,
    torso,
    head,
    leftLeg: leftLegBuilt.legPivot,
    leftKnee: leftLegBuilt.kneePivot,
    rightLeg: rightLegBuilt.legPivot,
    rightKnee: rightLegBuilt.kneePivot,
    leftArm: leftArmBuilt.armPivot,
    leftElbow: leftArmBuilt.elbowPivot,
    rightArm: rightArmBuilt.armPivot,
    rightElbow: rightArmBuilt.elbowPivot,
    leftEyelid: leftEye.eyelid,
    rightEyelid: rightEye.eyelid,
    leftBrow: leftEye.brow,
    rightBrow: rightEye.brow,
    mouthGroup,
    shadowMesh,
    handAnchorWorld,
  };
}

export const ThreeLoginCharacter: React.FC<ThreeLoginCharacterProps> = ({
  isDark,
  replayKey,
  cardWidthPx = 440,
  onCardTransform,
  onPhaseChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isDarkRef = useRef(isDark);
  const cardWidthRef = useRef(cardWidthPx);
  const onCardTransformRef = useRef(onCardTransform);
  const onPhaseChangeRef = useRef(onPhaseChange);
  const replayTriggerRef = useRef<(() => void) | null>(null);
  const themeSyncRef = useRef<((dark: boolean) => void) | null>(null);

  useEffect(() => {
    isDarkRef.current = isDark;
    themeSyncRef.current?.(isDark);
  }, [isDark]);

  useEffect(() => {
    cardWidthRef.current = cardWidthPx;
  }, [cardWidthPx]);

  useEffect(() => {
    onCardTransformRef.current = onCardTransform;
  }, [onCardTransform]);

  useEffect(() => {
    onPhaseChangeRef.current = onPhaseChange;
  }, [onPhaseChange]);

  useEffect(() => {
    if (replayKey > 0) {
      replayTriggerRef.current?.();
    }
  }, [replayKey]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const revealCardFallback = () => {
      onCardTransformRef.current?.({
        x: 0,
        y: 0,
        scale: 1,
        rotateZ: 0,
        opacity: 1,
        shadowBoost: 0,
      });
      onPhaseChangeRef.current?.('idle');
    };

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'default',
      });
    } catch {
      revealCardFallback();
      return;
    }

    let isSoftwareGl = false;
    try {
      const gl = renderer.getContext();
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      const gpuRenderer = debugInfo
        ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
        : '';
      isSoftwareGl =
        /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpuRenderer);
    } catch {
      isSoftwareGl = true;
    }

    let envTarget: THREE.WebGLRenderTarget | null = null;
    const scene = new THREE.Scene();

    try {
      renderer.setClearColor(0x000000, 0);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFShadowMap;

      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.setAttribute('aria-hidden', 'true');
      container.appendChild(renderer.domElement);

      // Mandatory PBR environment reflections
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      try {
        envTarget?.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      } catch {}
      revealCardFallback();
      return;
    }

    // 3-Point Warm Key + Cool Hemisphere Fill + Theme-tinted Rim Backlight
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.55);
    keyLight.position.set(3.4, 5.2, 4.4);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      const d = 4.2;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
    rimLight.position.set(-3.2, 2.8, -3.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x818cf8, 0.36);
    fillLight.position.set(-2.2, 1.2, 3.0);
    scene.add(fillLight);

    // Subtle ground receiver plane for soft cast shadow
    const shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 10),
      new THREE.ShadowMaterial({ opacity: 0.14 })
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.set(0, 0, 0);
    shadowCatcher.receiveShadow = !isSoftwareGl;
    scene.add(shadowCatcher);

    // Theme-aware lighting updates without destroying WebGL context
    const applyLightingTheme = (dark: boolean) => {
      if (dark) {
        hemiLight.color.setHex(0xc7d2fe);
        hemiLight.groundColor.setHex(0x0f172a);
        hemiLight.intensity = 0.78;
        keyLight.color.setHex(0xfff1dc);
        keyLight.intensity = 1.48;
        rimLight.color.setHex(0x38bdf8);
        rimLight.intensity = 1.05;
        fillLight.color.setHex(0x818cf8);
        fillLight.intensity = 0.55;
        renderer.toneMappingExposure = 1.04;
        (shadowCatcher.material as THREE.ShadowMaterial).opacity = 0.28;
      } else {
        hemiLight.color.setHex(0xe0f2fe);
        hemiLight.groundColor.setHex(0x94a3b8);
        hemiLight.intensity = 0.92;
        keyLight.color.setHex(0xfff7eb);
        keyLight.intensity = 1.55;
        rimLight.color.setHex(0x60a5fa);
        rimLight.intensity = 0.68;
        fillLight.color.setHex(0xc7d2fe);
        fillLight.intensity = 0.42;
        renderer.toneMappingExposure = 1.08;
        (shadowCatcher.material as THREE.ShadowMaterial).opacity = 0.14;
      }
    };
    applyLightingTheme(isDarkRef.current);
    themeSyncRef.current = applyLightingTheme;

    // Build character
    const rig = buildCharacter(!isSoftwareGl);
    scene.add(rig.shadowMesh);
    scene.add(rig.root);

    // Camera
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);

    let stageW = Math.max(container.clientWidth, 1);
    let stageH = Math.max(container.clientHeight, 1);
    let isDesktop = stageW >= 1024 && stageH >= 480;
    let isTablet = !isDesktop && stageW >= 720;
    let camZ = 6.2;
    let restX = -1.65;
    let restY = 0;
    let restScale = 1;
    let currentX = restX;
    let currentY = 0;
    let currentScale = 1;
    let currentYRot = 0.25;

    const computeRestPose = (w: number, h: number, aspect: number, z: number) => {
      const visH = 2 * z * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const visHalfW = visH * 0.5 * aspect;
      const pxPerUnit = h / visH;

      if (w >= 1024 && h >= 480) {
        // Desktop: stand full-height neatly beside left edge of the login card
        const cardHalfPx = Math.min(w * 0.88, cardWidthRef.current) / 2;
        const desired = -(cardHalfPx / pxPerUnit + 0.68);
        return {
          x: Math.max(desired, -(visHalfW - 0.58)),
          y: 0,
          scale: 1,
        };
      }

      if (w >= 720) {
        // Tablet: same side-by-side layout, gently scaled so both fit side-by-side
        const cardHalfPx = Math.min(w * 0.62, cardWidthRef.current) / 2;
        const desired = -(cardHalfPx / pxPerUnit + 0.5);
        return {
          x: Math.max(desired, -(visHalfW - 0.48)),
          y: 0,
          scale: 0.86,
        };
      }

      // Narrow Mobile: identical side pull entrance, then rests gracefully above top-left edge
      // (grounding card's top border so character stays clearly visible without covering inputs!)
      const estCardHalfH = Math.min(h * 0.34, 240);
      const cardTopWorld = 1.02 + (estCardHalfH - 8) / pxPerUnit;
      const cardLeftEdgePx = -Math.min(w - 32, 420) * 0.5 + 46;
      const idleX = Math.max(cardLeftEdgePx / pxPerUnit, -(visHalfW - 0.46));
      return {
        x: idleX,
        y: Math.min(cardTopWorld - 0.08, 1.85),
        scale: 0.58,
      };
    };

    const computeLayout = () => {
      stageW = Math.max(container.clientWidth, 1);
      stageH = Math.max(container.clientHeight, 1);
      const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(stageW, stageH, false);

      camera.aspect = stageW / stageH;
      isDesktop = stageW >= 1024 && stageH >= 480;
      isTablet = !isDesktop && stageW >= 720;

      if (isDesktop) {
        const widthFactor = THREE.MathUtils.clamp((1360 - stageW) / 360, 0, 1);
        camZ = lerp(5.95, 7.15, widthFactor);
        camera.position.set(0, 1.38, camZ);
        camera.lookAt(0, 1.08, 0);
      } else if (isTablet) {
        camZ = 7.45;
        camera.position.set(0, 1.34, camZ);
        camera.lookAt(0, 1.04, 0);
      } else {
        // Mobile full-viewport side stage: pull camera back smoothly so full side walk-in & pull stay in frame
        const narrowFactor = THREE.MathUtils.clamp((520 - stageW) / 160, 0, 1);
        camZ = lerp(7.8, 9.2, narrowFactor);
        camera.position.set(0, 1.24, camZ);
        camera.lookAt(0, 1.02, 0);
      }
      camera.updateProjectionMatrix();

      const pose = computeRestPose(stageW, stageH, camera.aspect, camZ);
      restX = pose.x;
      restY = pose.y;
      restScale = pose.scale;
    };

    computeLayout();

    const resizeObserver = new ResizeObserver(() => {
      computeLayout();
    });
    resizeObserver.observe(container);

    // Pointer tracking for subtle idle head gaze (supports mouse + touch smoothly)
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      pointer.tx = clamp01((nx + 1) * 0.5) * 2 - 1;
      pointer.ty = clamp01((ny + 1) * 0.5) * 2 - 1;
    };
    const handlePointerReset = () => {
      pointer.tx = 0;
      pointer.ty = 0;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerReset, { passive: true });
    window.addEventListener('blur', handlePointerReset, { passive: true });

    // Choreography timeline (seconds)
    const T_WALK_IN = 1.15;
    const T_WAVE_END = 2.15;
    const T_GRAB_END = 2.8;
    const T_PLACE_END = 3.75;
    const T_STEP_BACK_END = 4.4;

    let elapsed = reducedMotion ? T_STEP_BACK_END + 0.2 : 0;
    let lastPhase: CharacterPhase = reducedMotion ? 'idle' : 'walk_in';
    let lastTime = performance.now();
    let rafId = 0;
    let timerId = 0;
    let disposed = false;

    onPhaseChangeRef.current?.(lastPhase);

    // Emit initial resting card state immediately for reduced-motion
    if (reducedMotion) {
      onCardTransformRef.current?.({
        x: 0,
        y: 0,
        scale: 1,
        rotateZ: 0,
        opacity: 1,
        shadowBoost: 0,
      });
    }

    // Track blinking
    let nextBlinkAt = 2.6;
    let blinkTimer = -1;

    // Last emitted card values to avoid redundant DOM style writes
    let lastCardX = NaN;
    let lastCardY = NaN;
    let lastCardScale = NaN;
    let lastCardRot = NaN;
    let lastCardOp = NaN;
    let lastCardShad = NaN;

    const emitCard = (
      x: number,
      y: number,
      scale: number,
      rotateZ: number,
      opacity: number,
      shadowBoost: number
    ) => {
      if (
        Math.abs(x - lastCardX) < 0.15 &&
        Math.abs(y - lastCardY) < 0.15 &&
        Math.abs(scale - lastCardScale) < 0.001 &&
        Math.abs(rotateZ - lastCardRot) < 0.05 &&
        Math.abs(opacity - lastCardOp) < 0.005 &&
        Math.abs(shadowBoost - lastCardShad) < 0.01
      ) {
        return;
      }
      lastCardX = x;
      lastCardY = y;
      lastCardScale = scale;
      lastCardRot = rotateZ;
      lastCardOp = opacity;
      lastCardShad = shadowBoost;
      onCardTransformRef.current?.({ x, y, scale, rotateZ, opacity, shadowBoost });
    };

    const setPhase = (p: CharacterPhase) => {
      if (p !== lastPhase) {
        lastPhase = p;
        onPhaseChangeRef.current?.(p);
      }
    };

    // Replay handler
    replayTriggerRef.current = () => {
      if (reducedMotion) return;
      elapsed = 0;
      lastCardX = NaN;
      setPhase('walk_in');
    };

    // Frame smoothing
    const scheduleNext = (cb: () => void) => {
      if (disposed) return;
      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(cb);
        }, 48);
      } else {
        rafId = requestAnimationFrame(cb);
      }
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.06);

      // Refresh resting pose dynamically across resize / Login <-> Register width switch
      const pose = computeRestPose(stageW, stageH, camera.aspect, camZ);
      restX = damp(restX, pose.x, 6.5, dt);
      restY = damp(restY, pose.y, 6.5, dt);
      restScale = damp(restScale, pose.scale, 6.5, dt);

      const isMobile = !isDesktop && !isTablet;

      elapsed += dt;
      pointer.x = damp(pointer.x, pointer.tx, 5, dt);
      pointer.y = damp(pointer.y, pointer.ty, 5, dt);

      // Identical side-pull waiting card position across desktop, tablet, and mobile!
      const waitCardX = isDesktop
        ? Math.min(stageW * 0.23, 275)
        : isTablet
        ? Math.min(stageW * 0.34, 270)
        : Math.min(stageW * 0.72, 310);
      const waitCardY = isDesktop ? -22 : -14;

      // Active choreography X spots (same side-pull path on ALL viewports)
      const waveStandX = isMobile ? -0.78 : restX;
      const grabApproachX = isDesktop ? 0.24 : isTablet ? 0.16 : 0.18;
      const walkStartLeft = waveStandX - 2.65;
      const activeScale = isMobile ? 0.92 : restScale;

      // Target joint pose variables
      let posX = restX;
      let posY = 0;
      let posZ = 0;
      let targetScale = activeScale;
      let rotY = 0.22;

      let pelvisBob = 0;
      let torsoLeanX = 0;
      let torsoLeanZ = 0;
      let torsoTwistY = 0;

      let headYaw = 0;
      let headPitch = 0;
      let headRoll = 0;

      let leftLegX = 0;
      let leftKneeX = 0;
      let rightLegX = 0;
      let rightKneeX = 0;

      let leftArmX = 0.06;
      let leftArmZ = -0.18;
      let leftElbowX = -0.22;

      let rightArmX = 0.06;
      let rightArmZ = 0.18;
      let rightElbowX = -0.22;
      let rightElbowZ = 0;

      let browLift = 0;
      let mouthScale = 1;
      let winkRight = 0;

      // Card choreography state
      let cardX = 0;
      let cardY = 0;
      let cardScale = 1;
      let cardRotZ = 0;
      let cardOpacity = 1;
      let cardShadowBoost = 0;

      if (elapsed < T_WALK_IN) {
        // 1. WALK IN from left side (identical on Desktop & Mobile!)
        setPhase('walk_in');
        const p = elapsed / T_WALK_IN;
        const ep = easeOutCubic(p);

        posX = lerp(walkStartLeft, waveStandX, ep);
        rotY = lerp(Math.PI * 0.42, Math.PI * 0.28, p * p);
        targetScale = activeScale;

        const stridePhase = elapsed * 10.2;
        const strideAmp = 1 - Math.pow(p, 5) * 0.65;
        const swing = Math.sin(stridePhase) * strideAmp;
        leftLegX = swing * 0.52;
        rightLegX = -swing * 0.52;
        leftKneeX = Math.max(0, -Math.cos(stridePhase)) * 0.42 * strideAmp;
        rightKneeX = Math.max(0, Math.cos(stridePhase)) * 0.42 * strideAmp;

        leftArmX = -swing * 0.48;
        rightArmX = swing * 0.48;
        leftElbowX = -0.35 - Math.max(0, swing) * 0.22;
        rightElbowX = -0.35 - Math.max(0, -swing) * 0.22;

        pelvisBob = Math.abs(Math.sin(stridePhase)) * 0.065 * strideAmp;
        torsoLeanX = 0.08 * strideAmp;
        headYaw = -0.15;

        cardX = waitCardX;
        cardY = waitCardY;
        cardScale = isMobile ? 0.8 : 0.84;
        cardRotZ = 3.5;
        cardOpacity = lerp(0, 0.94, clamp01(p * 1.4));
        cardShadowBoost = 0.4;
      } else if (elapsed < T_WAVE_END) {
        // 2. WAVE warmly at the user!
        setPhase('wave');
        const p = (elapsed - T_WALK_IN) / (T_WAVE_END - T_WALK_IN);
        const turnIn = easeOutCubic(clamp01(p / 0.28));
        const waveDrop = easeInOutCubic(clamp01((p - 0.82) / 0.18));
        const waveWeight = turnIn * (1 - waveDrop);

        posX = waveStandX;
        rotY = lerp(Math.PI * 0.36, 0.08, turnIn);
        targetScale = activeScale;

        const waveOsc = Math.sin((elapsed - T_WALK_IN) * 12.5);
        rightArmX = lerp(0.06, -0.22, waveWeight);
        rightArmZ = lerp(0.18, 2.38, waveWeight) + waveOsc * 0.08 * waveWeight;
        rightElbowX = lerp(-0.22, -0.32, waveWeight);
        rightElbowZ = waveOsc * 0.44 * waveWeight;

        torsoLeanZ = 0.065 * waveWeight;
        headRoll = -0.08 * waveWeight;
        headYaw = 0.04;
        headPitch = -0.04;
        leftArmZ = -0.24;
        leftElbowX = -0.25;
        browLift = 0.022 * waveWeight;
        mouthScale = 1 + 0.14 * waveWeight;

        if (p > 0.42 && p < 0.6) {
          winkRight = Math.sin(((p - 0.42) / 0.18) * Math.PI);
        }

        const floatY = Math.sin(elapsed * 3.0) * 5;
        cardX = waitCardX;
        cardY = waitCardY + floatY;
        cardScale = isMobile ? 0.8 : 0.84;
        cardRotZ = 3.5 + Math.sin(elapsed * 2.2) * 0.6;
        cardOpacity = 0.96;
        cardShadowBoost = 0.45;
      } else if (elapsed < T_GRAB_END) {
        // 3. TURN & WALK/REACH toward the waiting form card on the right!
        setPhase('walk_to_form');
        const p = (elapsed - T_WAVE_END) / (T_GRAB_END - T_WAVE_END);
        const ep = easeInOutCubic(p);

        posX = lerp(waveStandX, grabApproachX, ep);
        rotY = lerp(0.08, Math.PI * 0.46, ep);
        targetScale = activeScale;

        const stride = Math.sin(p * Math.PI * 2.5) * Math.sin(p * Math.PI);
        leftLegX = stride * 0.36;
        rightLegX = -stride * 0.36;
        pelvisBob = Math.abs(stride) * 0.04;

        // Reach both arms firmly toward the right-side login card edge!
        const reach = easeOutCubic(clamp01((p - 0.2) / 0.8));
        leftArmX = lerp(0.06, -1.28, reach);
        rightArmX = lerp(0.06, -1.22, reach);
        leftArmZ = lerp(-0.18, -0.1, reach);
        rightArmZ = lerp(0.18, 0.1, reach);
        leftElbowX = lerp(-0.22, -0.32, reach);
        rightElbowX = lerp(-0.22, -0.32, reach);
        torsoLeanX = lerp(0, 0.18, reach);

        const crouch = p > 0.72 ? Math.sin(((p - 0.72) / 0.28) * Math.PI) : 0;
        pelvisBob -= crouch * 0.06;

        const gripPop = p > 0.82 ? easeOutBack((p - 0.82) / 0.18) : 0;
        cardX = waitCardX;
        cardY = waitCardY - gripPop * 6;
        cardScale = (isMobile ? 0.8 : 0.84) + gripPop * 0.03;
        cardRotZ = lerp(3.5, 2.0, gripPop);
        cardOpacity = 1;
        cardShadowBoost = 0.55 + gripPop * 0.35;
      } else if (elapsed < T_PLACE_END) {
        // 4. PULL & PLACE the login form horizontally from right to dead-center!
        setPhase('carry_and_place');
        const p = (elapsed - T_GRAB_END) / (T_PLACE_END - T_GRAB_END);
        const carryP = easeInOutCubic(clamp01(p / 0.76));
        const settleP = easeOutBack(clamp01((p - 0.72) / 0.28));

        const carryEndX = isMobile ? -0.95 : restX + 0.16;
        posX = lerp(grabApproachX, carryEndX, carryP);
        rotY = lerp(Math.PI * 0.46, 0.36, carryP);
        targetScale = activeScale;

        // Lively backward pulling steps
        const stepOsc = Math.sin(p * Math.PI * 3.5) * (1 - clamp01((p - 0.65) / 0.35));
        leftLegX = stepOsc * 0.34;
        rightLegX = -stepOsc * 0.34;
        pelvisBob = Math.abs(stepOsc) * 0.04;

        // Soft knee bend while gently setting card down!
        const setDownDip = p > 0.62 ? Math.sin(((p - 0.62) / 0.38) * Math.PI) : 0;
        pelvisBob -= setDownDip * 0.1;
        leftKneeX += setDownDip * 0.26;
        rightKneeX += setDownDip * 0.26;

        const releaseFade = clamp01((p - 0.85) / 0.15);
        leftArmX = lerp(-1.26, -0.4, releaseFade);
        rightArmX = lerp(-1.22, -0.4, releaseFade);
        leftArmZ = -0.12;
        rightArmZ = 0.12;
        torsoLeanX = lerp(0.16, 0.04, carryP) + setDownDip * 0.14;
        torsoTwistY = lerp(0, -0.1, carryP);

        cardX = lerp(waitCardX, 0, carryP);
        const arcLift = Math.sin(clamp01(p / 0.78) * Math.PI) * (isMobile ? -18 : -26);
        cardY = lerp(waitCardY - 6, 0, carryP) + arcLift;
        cardScale = lerp(
          isMobile ? 0.83 : 0.87,
          1.0,
          p < 0.72 ? carryP * 0.96 : 0.96 + settleP * 0.04
        );
        cardRotZ = lerp(2.0, 0, carryP);
        cardOpacity = 1;
        cardShadowBoost = lerp(0.95, 0.05, clamp01((p - 0.6) / 0.4));
      } else if (elapsed < T_STEP_BACK_END) {
        // 5. STEP BACK lightly to resting position with proud happy nod!
        setPhase('step_back');
        const p = (elapsed - T_PLACE_END) / (T_STEP_BACK_END - T_PLACE_END);
        const ep = easeOutCubic(p);

        posX = lerp(isMobile ? -0.95 : restX + 0.16, restX, ep);
        posY = lerp(0, restY, ep);
        targetScale = lerp(activeScale, restScale, ep);
        rotY = lerp(0.36, 0.26, ep);

        leftArmX = lerp(-0.4, 0.06, ep);
        rightArmX = lerp(-0.4, -0.18 * Math.sin(p * Math.PI), ep);
        leftArmZ = lerp(-0.12, -0.18, ep);
        rightArmZ = lerp(0.12, 0.24, ep);
        leftElbowX = lerp(-0.32, -0.24, ep);
        rightElbowX = lerp(-0.32, -0.58 * Math.sin(p * Math.PI), ep);

        const nod = Math.sin(p * Math.PI * 2) * (1 - p) * 0.12;
        headPitch = nod;
        browLift = 0.015 * Math.sin(p * Math.PI);
        mouthScale = 1.08;

        const settle = Math.sin(p * Math.PI) * 3 * (1 - p);
        cardX = 0;
        cardY = settle;
        cardScale = 1;
        cardRotZ = 0;
        cardOpacity = 1;
        cardShadowBoost = 0;
      } else {
        // 6. ALIVE IDLE — breathing, blinking, gentle weight shift & cursor tracking!
        setPhase('idle');
        const t = elapsed - T_STEP_BACK_END;

        posX = restX;
        posY = restY;
        targetScale = restScale;
        rotY = 0.26 + pointer.x * 0.09;

        const breath = Math.sin(t * 2.1);
        pelvisBob = breath * 0.016;
        torsoLeanX = 0.02 + breath * 0.012;
        torsoLeanZ = Math.sin(t * 0.9) * 0.018;

        leftArmX = 0.04 + Math.sin(t * 1.6) * 0.03;
        rightArmX = 0.04 - Math.sin(t * 1.6) * 0.03;
        leftArmZ = -0.18 - breath * 0.02;
        rightArmZ = 0.18 + breath * 0.02;
        leftElbowX = -0.24;
        rightElbowX = -0.26;

        headYaw = clamp01((pointer.x + 1) * 0.5) * 0.5 - 0.25;
        headPitch = pointer.y * 0.14;
        headRoll = -pointer.x * 0.06;

        cardX = 0;
        cardY = 0;
        cardScale = 1;
        cardRotZ = 0;
        cardOpacity = 1;
        cardShadowBoost = 0;
      }

      // Natural blinking timer
      if (elapsed >= nextBlinkAt && blinkTimer < 0) {
        blinkTimer = 0;
        nextBlinkAt = elapsed + 2.8 + Math.random() * 2.4;
      }
      let blinkAmount = 0;
      if (blinkTimer >= 0) {
        blinkTimer += dt;
        const blinkDur = 0.18;
        if (blinkTimer >= blinkDur) {
          blinkTimer = -1;
        } else {
          blinkAmount = Math.sin((blinkTimer / blinkDur) * Math.PI);
        }
      }

      // Apply smooth damping for root position, scale, and yaw
      currentX = damp(currentX, posX, 12, dt);
      currentY = damp(currentY, posY, 10, dt);
      currentScale = damp(currentScale, targetScale, 10, dt);
      currentYRot = damp(currentYRot, rotY, 10, dt);

      rig.root.position.set(currentX, currentY, posZ);
      rig.root.scale.setScalar(currentScale);
      rig.root.rotation.y = currentYRot;

      rig.pelvis.position.y = 0.78 + pelvisBob;
      rig.torso.rotation.set(torsoLeanX, torsoTwistY, torsoLeanZ);

      rig.head.rotation.x = damp(rig.head.rotation.x, headPitch, 8, dt);
      rig.head.rotation.y = damp(rig.head.rotation.y, headYaw, 8, dt);
      rig.head.rotation.z = damp(rig.head.rotation.z, headRoll, 8, dt);

      rig.leftLeg.rotation.x = damp(rig.leftLeg.rotation.x, leftLegX, 14, dt);
      rig.rightLeg.rotation.x = damp(rig.rightLeg.rotation.x, rightLegX, 14, dt);
      rig.leftKnee.rotation.x = damp(rig.leftKnee.rotation.x, leftKneeX, 14, dt);
      rig.rightKnee.rotation.x = damp(rig.rightKnee.rotation.x, rightKneeX, 14, dt);

      rig.leftArm.rotation.x = damp(rig.leftArm.rotation.x, leftArmX, 12, dt);
      rig.leftArm.rotation.z = damp(rig.leftArm.rotation.z, leftArmZ, 12, dt);
      rig.leftElbow.rotation.x = damp(rig.leftElbow.rotation.x, leftElbowX, 12, dt);

      rig.rightArm.rotation.x = damp(rig.rightArm.rotation.x, rightArmX, 12, dt);
      rig.rightArm.rotation.z = damp(rig.rightArm.rotation.z, rightArmZ, 12, dt);
      rig.rightElbow.rotation.x = damp(rig.rightElbow.rotation.x, rightElbowX, 12, dt);
      rig.rightElbow.rotation.z = damp(rig.rightElbow.rotation.z, rightElbowZ, 14, dt);

      // Eyelids & eyebrows & smile
      const leftLidScale = Math.max(0.04, blinkAmount * 1.15);
      const rightLidScale = Math.max(0.04, Math.max(blinkAmount, winkRight) * 1.15);
      rig.leftEyelid.scale.y = leftLidScale;
      rig.rightEyelid.scale.y = rightLidScale;
      rig.leftEyelid.position.y = lerp(0.06, 0.0, leftLidScale / 1.15);
      rig.rightEyelid.position.y = lerp(0.06, 0.0, rightLidScale / 1.15);

      rig.leftBrow.position.y = 0.355 + browLift;
      rig.rightBrow.position.y = 0.355 + browLift;
      rig.mouthGroup.scale.set(mouthScale, mouthScale, 1);

      // Ground contact shadow tracks character smoothly on both ground plane and mobile perch
      const shadowBounce = 1 - clamp01(pelvisBob * 2.2) * 0.25;
      rig.shadowMesh.position.set(currentX, currentY + 0.005, posZ);
      rig.shadowMesh.scale.set(shadowBounce * currentScale, shadowBounce * currentScale, 1);
      (rig.shadowMesh.material as THREE.MeshBasicMaterial).opacity =
        (isDarkRef.current ? 0.5 : 0.62) * shadowBounce;

      // Sync login card DOM transform at 60fps with ZERO React re-renders!
      emitCard(cardX, cardY, cardScale, cardRotZ, cardOpacity, cardShadowBoost);

      try {
        renderer.render(scene, camera);
      } catch {
        disposed = true;
        revealCardFallback();
        return;
      }

      scheduleNext(tick);
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      revealCardFallback();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    // Start render loop
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerReset);
      window.removeEventListener('blur', handlePointerReset);
      replayTriggerRef.current = null;
      themeSyncRef.current = null;

      // Deduplicate shared geometries/materials/textures before disposing
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      const textures = new Set<THREE.Texture>();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (mesh.geometry) geometries.add(mesh.geometry);
          const mat = mesh.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => {
              materials.add(m);
              if ('map' in m && m.map) textures.add(m.map as THREE.Texture);
            });
          } else if (mat) {
            materials.add(mat);
            if ('map' in mat && mat.map) textures.add(mat.map as THREE.Texture);
          }
        }
      });

      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
      geometries.forEach((g) => g.dispose());

      envTarget?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="w-full h-full pointer-events-none select-none"
    />
  );
};
