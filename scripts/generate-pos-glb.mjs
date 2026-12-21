import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

// Minimal FileReader polyfill so Three.js GLTFExporter can serialize binary GLB in Node.js
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    onloadend = null;
    onload = null;
    onerror = null;
    result = null;
    async readAsArrayBuffer(blob) {
      try {
        this.result = await blob.arrayBuffer();
        if (this.onload) this.onload({ target: this });
        if (this.onloadend) this.onloadend({ target: this });
      } catch (err) {
        if (this.onerror) this.onerror(err);
      }
    }
    async readAsDataURL(blob) {
      try {
        const buf = Buffer.from(await blob.arrayBuffer());
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${buf.toString('base64')}`;
        if (this.onload) this.onload({ target: this });
        if (this.onloadend) this.onloadend({ target: this });
      } catch (err) {
        if (this.onerror) this.onerror(err);
      }
    }
  };
}

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw, hh);
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

function createExtrudedRoundedBox(w, h, d, r, bevel = 0.02, mat) {
  const shape = roundedRectShape(w, h, r);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 7,
  });
  geo.center();
  return new THREE.Mesh(geo, mat);
}

// Materials (rich PBR roughness/metalness variation matching Orange Kulit Jeruk & Obsidian palette)
const matChassisOrange = new THREE.MeshStandardMaterial({
  name: 'mat_accent_shell',
  color: 0xf05a0a,
  roughness: 0.36,
  metalness: 0.14,
});

const matAnodizedDark = new THREE.MeshStandardMaterial({
  name: 'mat_anodized_dark',
  color: 0x1d2129,
  roughness: 0.42,
  metalness: 0.58,
});

const matBrushedAluminum = new THREE.MeshStandardMaterial({
  name: 'mat_brushed_metal',
  color: 0xd4d8df,
  roughness: 0.24,
  metalness: 0.88,
});

const matScreenGlass = new THREE.MeshStandardMaterial({
  name: 'mat_screen_glass',
  color: 0x12151c,
  roughness: 0.09,
  metalness: 0.18,
});

const matScreenUI = new THREE.MeshStandardMaterial({
  name: 'mat_screen_ui',
  color: 0x1a1d24,
  emissive: 0x261206,
  emissiveIntensity: 0.45,
  roughness: 0.16,
  metalness: 0.08,
});

const matScreenOrangeCard = new THREE.MeshStandardMaterial({
  name: 'mat_screen_orange',
  color: 0xf97316,
  emissive: 0x7c2d12,
  emissiveIntensity: 0.35,
  roughness: 0.24,
  metalness: 0.06,
});

const matScreenCream = new THREE.MeshStandardMaterial({
  name: 'mat_screen_cream',
  color: 0xfff7ed,
  emissive: 0x443222,
  emissiveIntensity: 0.16,
  roughness: 0.3,
  metalness: 0.0,
});

const matPaper = new THREE.MeshStandardMaterial({
  name: 'mat_receipt_paper',
  color: 0xfcfaf6,
  roughness: 0.88,
  metalness: 0.0,
  side: THREE.DoubleSide,
});

const matCeramicCup = new THREE.MeshStandardMaterial({
  name: 'mat_ceramic',
  color: 0xf5f1eb,
  roughness: 0.26,
  metalness: 0.02,
});

const matRubberPad = new THREE.MeshStandardMaterial({
  name: 'mat_rubber',
  color: 0x17191e,
  roughness: 0.85,
  metalness: 0.02,
});

const matPlinth = new THREE.MeshStandardMaterial({
  name: 'mat_plinth',
  color: 0x242832,
  roughness: 0.56,
  metalness: 0.28,
});

const matPlinthRim = new THREE.MeshStandardMaterial({
  name: 'mat_plinth_rim',
  color: 0xf05a0a,
  roughness: 0.32,
  metalness: 0.55,
});

const root = new THREE.Group();
root.name = 'DelPOS_Smart_Counter';

// 1. Studio Display Plinth (grounded flush at y = 0)
const plinthGroup = new THREE.Group();
plinthGroup.name = 'part_plinth';

const plinthBody = new THREE.Mesh(
  new THREE.CylinderGeometry(2.05, 2.15, 0.12, 48),
  matPlinth
);
plinthBody.name = 'studio_plinth_body';
plinthBody.position.y = 0.06;
plinthGroup.add(plinthBody);

const plinthTrim = new THREE.Mesh(
  new THREE.TorusGeometry(2.04, 0.018, 10, 56),
  matPlinthRim
);
plinthTrim.name = 'studio_plinth_rim';
plinthTrim.rotation.x = Math.PI / 2;
plinthTrim.position.y = 0.116;
plinthGroup.add(plinthTrim);

root.add(plinthGroup);

const SURFACE_Y = 0.12;

// 2. Hero POS Terminal Assembly
const terminalGroup = new THREE.Group();
terminalGroup.name = 'part_pos_terminal';
terminalGroup.position.set(-0.22, SURFACE_Y, 0.05);

// Weighted Base
const basePad = createExtrudedRoundedBox(0.95, 0.04, 0.82, 0.12, 0.012, matRubberPad);
basePad.name = 'pos_base_pad';
basePad.position.set(0, 0.025, 0);
terminalGroup.add(basePad);

const baseShell = createExtrudedRoundedBox(0.92, 0.1, 0.78, 0.12, 0.024, matChassisOrange);
baseShell.name = 'pos_shell_base';
baseShell.position.set(0, 0.09, 0);
terminalGroup.add(baseShell);

// Machined Aluminum Pedestal Neck
const neckGroup = new THREE.Group();
neckGroup.name = 'part_pos_stand';
const neckColumn = createExtrudedRoundedBox(0.28, 0.76, 0.18, 0.05, 0.018, matBrushedAluminum);
neckColumn.name = 'pos_neck_column';
neckColumn.position.set(0, 0.48, -0.14);
neckColumn.rotation.x = -0.18;
neckGroup.add(neckColumn);

const hingeCylinder = new THREE.Mesh(
  new THREE.CylinderGeometry(0.085, 0.085, 0.44, 20),
  matAnodizedDark
);
hingeCylinder.name = 'pos_hinge';
hingeCylinder.rotation.z = Math.PI / 2;
hingeCylinder.position.set(0, 0.84, -0.2);
neckGroup.add(hingeCylinder);

const hingeCapL = new THREE.Mesh(
  new THREE.CylinderGeometry(0.068, 0.068, 0.02, 18),
  matChassisOrange
);
hingeCapL.name = 'pos_shell_hinge_l';
hingeCapL.rotation.z = Math.PI / 2;
hingeCapL.position.set(-0.225, 0.84, -0.2);
neckGroup.add(hingeCapL);

const hingeCapR = hingeCapL.clone();
hingeCapR.name = 'pos_shell_hinge_r';
hingeCapR.position.x = 0.225;
neckGroup.add(hingeCapR);

terminalGroup.add(neckGroup);

// Main Tilted Touchscreen Tablet Head
const headGroup = new THREE.Group();
headGroup.name = 'part_pos_display';
headGroup.position.set(0, 1.05, -0.02);
headGroup.rotation.x = -0.34;

const tabletBack = createExtrudedRoundedBox(1.52, 1.0, 0.065, 0.09, 0.026, matChassisOrange);
tabletBack.name = 'pos_shell_tablet';
headGroup.add(tabletBack);

const tabletBezel = createExtrudedRoundedBox(1.44, 0.92, 0.032, 0.06, 0.012, matAnodizedDark);
tabletBezel.name = 'pos_screen_bezel';
tabletBezel.position.z = 0.042;
headGroup.add(tabletBezel);

const screenGlass = createExtrudedRoundedBox(1.36, 0.84, 0.014, 0.04, 0.005, matScreenGlass);
screenGlass.name = 'pos_screen_glass';
screenGlass.position.z = 0.056;
headGroup.add(screenGlass);

// Layered 3D UI Dashboard miniature inside the touchscreen glass
const uiCanvasPlane = createExtrudedRoundedBox(1.31, 0.79, 0.006, 0.025, 0.001, matScreenUI);
uiCanvasPlane.name = 'pos_screen_ui';
uiCanvasPlane.position.z = 0.063;
headGroup.add(uiCanvasPlane);

// 3 tiny orange KPI tiles on screen
for (let i = 0; i < 3; i++) {
  const kpi = createExtrudedRoundedBox(0.36, 0.16, 0.008, 0.018, 0.002, matScreenOrangeCard);
  kpi.name = `pos_ui_kpi_${i}`;
  kpi.position.set(-0.4 + i * 0.4, 0.24, 0.069);
  headGroup.add(kpi);
}

// Product grid cards (2x3)
for (let row = 0; row < 2; row++) {
  for (let col = 0; col < 3; col++) {
    const tile = createExtrudedRoundedBox(0.24, 0.19, 0.006, 0.014, 0.001, matScreenCream);
    tile.name = `pos_ui_prod_${row}_${col}`;
    tile.position.set(-0.46 + col * 0.28, -0.02 - row * 0.23, 0.068);
    headGroup.add(tile);
  }
}

// Right side cart summary panel on screen
const cartPanel = createExtrudedRoundedBox(0.34, 0.44, 0.008, 0.016, 0.002, matScreenCream);
cartPanel.name = 'pos_ui_cart';
cartPanel.position.set(0.41, -0.14, 0.069);
headGroup.add(cartPanel);

const payBtn = createExtrudedRoundedBox(0.28, 0.08, 0.008, 0.012, 0.002, matScreenOrangeCard);
payBtn.name = 'pos_ui_pay_btn';
payBtn.position.set(0.41, -0.29, 0.074);
headGroup.add(payBtn);

// Rear customer-facing display bar
const customerDisplay = createExtrudedRoundedBox(0.84, 0.34, 0.03, 0.03, 0.01, matAnodizedDark);
customerDisplay.name = 'pos_customer_screen';
customerDisplay.position.set(0, 0.16, -0.056);
headGroup.add(customerDisplay);

const customerGlow = createExtrudedRoundedBox(0.74, 0.24, 0.008, 0.016, 0.002, matScreenOrangeCard);
customerGlow.name = 'pos_customer_glow';
customerGlow.position.set(0, 0.16, -0.072);
headGroup.add(customerGlow);

terminalGroup.add(headGroup);
root.add(terminalGroup);

// 3. Thermal Bluetooth Receipt Printer Assembly
const printerGroup = new THREE.Group();
printerGroup.name = 'part_receipt_printer';
printerGroup.position.set(0.95, SURFACE_Y, 0.28);
printerGroup.rotation.y = -0.34;

const printerBody = createExtrudedRoundedBox(0.62, 0.38, 0.66, 0.08, 0.022, matAnodizedDark);
printerBody.name = 'pos_printer_body';
printerBody.position.y = 0.205;
printerGroup.add(printerBody);

const printerLid = createExtrudedRoundedBox(0.58, 0.09, 0.52, 0.05, 0.018, matChassisOrange);
printerLid.name = 'pos_shell_printer_lid';
printerLid.position.set(0, 0.42, -0.03);
printerGroup.add(printerLid);

const printerSlot = createExtrudedRoundedBox(0.44, 0.026, 0.05, 0.008, 0.003, matRubberPad);
printerSlot.name = 'pos_printer_slot';
printerSlot.position.set(0, 0.418, 0.25);
printerGroup.add(printerSlot);

// Curved Receipt Paper Ribbon emerging from slot
const paperCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0.42, 0.24),
  new THREE.Vector3(0, 0.58, 0.28),
  new THREE.Vector3(0, 0.72, 0.22),
  new THREE.Vector3(0, 0.80, 0.12),
]);
const paperWidth = 0.34;
const paperSegments = 20;
const paperGeo = new THREE.BufferGeometry();
const positions = [];
const indices = [];
for (let i = 0; i <= paperSegments; i++) {
  const pt = paperCurve.getPoint(i / paperSegments);
  positions.push(pt.x - paperWidth / 2, pt.y, pt.z);
  positions.push(pt.x + paperWidth / 2, pt.y, pt.z);
  if (i < paperSegments) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, d, a, d, c);
  }
}
paperGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
paperGeo.setIndex(indices);
paperGeo.computeVertexNormals();
const receiptMesh = new THREE.Mesh(paperGeo, matPaper);
receiptMesh.name = 'pos_receipt_paper';
printerGroup.add(receiptMesh);

// Status power button
const powerBtn = new THREE.Mesh(
  new THREE.CylinderGeometry(0.032, 0.032, 0.018, 24),
  matBrushedAluminum
);
powerBtn.name = 'pos_printer_btn';
powerBtn.position.set(0.19, 0.47, -0.14);
printerGroup.add(powerBtn);

root.add(printerGroup);

// 4. Contactless NFC / Card Tap Pad
const nfcGroup = new THREE.Group();
nfcGroup.name = 'part_nfc_reader';
nfcGroup.position.set(-0.22, SURFACE_Y, 0.96);

const nfcBody = createExtrudedRoundedBox(0.58, 0.08, 0.42, 0.06, 0.018, matAnodizedDark);
nfcBody.name = 'pos_nfc_pad';
nfcBody.position.y = 0.052;
nfcBody.rotation.x = 0.12;
nfcGroup.add(nfcBody);

const nfcRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.11, 0.012, 12, 36),
  matChassisOrange
);
nfcRing.name = 'pos_shell_nfc_ring';
nfcRing.rotation.x = Math.PI / 2 + 0.12;
nfcRing.position.set(0, 0.106, 0);
nfcGroup.add(nfcRing);

// Floating contactless card tilted playfully slightly above NFC pad
const cardMesh = createExtrudedRoundedBox(0.36, 0.23, 0.014, 0.025, 0.004, matChassisOrange);
cardMesh.name = 'pos_shell_tap_card';
cardMesh.position.set(0.06, 0.24, 0.02);
cardMesh.rotation.set(-1.18, -0.18, 0.34);
nfcGroup.add(cardMesh);

const cardChip = createExtrudedRoundedBox(0.06, 0.048, 0.006, 0.008, 0.001, matBrushedAluminum);
cardChip.name = 'pos_tap_card_chip';
cardChip.position.set(-0.08, 0.02, 0.011);
cardMesh.add(cardChip);

root.add(nfcGroup);

// 5. Boutique UMKM Coffee Cup Prop (adds lifestyle warmth!)
const cupGroup = new THREE.Group();
cupGroup.name = 'part_coffee_cup';
cupGroup.position.set(-1.24, SURFACE_Y, 0.42);
cupGroup.rotation.y = 0.48;

const cupProfile = [
  new THREE.Vector2(0.0, 0.0),
  new THREE.Vector2(0.18, 0.0),
  new THREE.Vector2(0.23, 0.46),
  new THREE.Vector2(0.24, 0.50),
  new THREE.Vector2(0.21, 0.50),
];
const cupGeo = new THREE.LatheGeometry(cupProfile, 36);
const cupBody = new THREE.Mesh(cupGeo, matCeramicCup);
cupBody.name = 'prop_cup_body';
cupGroup.add(cupBody);

const sleeveProfile = [
  new THREE.Vector2(0.195, 0.14),
  new THREE.Vector2(0.218, 0.34),
];
const sleeveGeo = new THREE.LatheGeometry(sleeveProfile, 36);
const cupSleeve = new THREE.Mesh(
  sleeveGeo,
  new THREE.MeshStandardMaterial({
    name: 'mat_cup_sleeve',
    color: 0xf05a0a,
    roughness: 0.72,
    metalness: 0.04,
    side: THREE.DoubleSide,
  })
);
cupSleeve.name = 'pos_shell_cup_sleeve';
cupGroup.add(cupSleeve);

const cupLid = new THREE.Mesh(
  new THREE.CylinderGeometry(0.235, 0.25, 0.06, 36),
  matAnodizedDark
);
cupLid.name = 'prop_cup_lid';
cupLid.position.y = 0.525;
cupGroup.add(cupLid);

const lidLip = new THREE.Mesh(
  new THREE.CylinderGeometry(0.20, 0.215, 0.04, 36),
  matAnodizedDark
);
lidLip.name = 'prop_cup_lid_top';
lidLip.position.y = 0.568;
cupGroup.add(lidLip);

root.add(cupGroup);

// Ensure output directory exists and export real binary GLTF 2.0 (.glb)
const outDir = path.resolve('public/models');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'delpos-terminal.glb');

const exporter = new GLTFExporter();
exporter.parse(
  root,
  (result) => {
    const buffer = Buffer.from(result);
    fs.writeFileSync(outPath, buffer);
    console.log(`Generated ${outPath} (${buffer.length} bytes)`);
    console.log('Header magic:', buffer.subarray(0, 4).toString('ascii'), 'version:', buffer.readUInt32LE(4));
  },
  (error) => {
    console.error('GLTF export failed:', error);
    process.exit(1);
  },
  { binary: true, onlyVisible: true }
);
