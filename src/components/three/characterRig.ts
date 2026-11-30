import * as THREE from 'three';
import { getBoutiqueItem } from '../../data/boutiqueCatalog';
import type {
  CharacterAnimationState,
  EquippedOutfit,
  GarmentShape,
  GuideCharacter,
} from '../../types/vie';

export interface CharacterRigHandles {
  root: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  tail: THREE.Group;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftEar?: THREE.Object3D;
  rightEar?: THREE.Object3D;
  celebrationStars: THREE.Group;
  stateTime: number;
  blinkTimer: number;
  currentState: CharacterAnimationState;
  dispose: () => void;
}

function makeToonOrStandardMaterial(
  color: string | number,
  options: {
    roughness?: number;
    metalness?: number;
    emissive?: string | number;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    side?: THREE.Side;
  } = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.58,
    metalness: options.metalness ?? 0.04,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    side: options.side ?? THREE.FrontSide,
  });
}

function createStarMesh(color: string | number, radius: number, depth = 0.025): THREE.Mesh {
  const shape = new THREE.Shape();
  const points = 5;
  const inner = radius * 0.45;
  for (let i = 0; i < points * 2; i += 1) {
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const r = i % 2 === 0 ? radius : inner;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.006,
    bevelThickness: 0.006,
  });
  geom.center();
  return new THREE.Mesh(
    geom,
    makeToonOrStandardMaterial(color, { roughness: 0.35, metalness: 0.2 })
  );
}

export function buildCharacterRig(
  character: GuideCharacter,
  outfit: EquippedOutfit
): CharacterRigHandles {
  const p = character.bodyProfile;
  const root = new THREE.Group();

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const track = <T extends THREE.Object3D>(obj: T): T => {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.geometry && !geometries.includes(mesh.geometry)) {
          geometries.push(mesh.geometry);
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (m && !materials.includes(m)) materials.push(m);
        });
      }
    });
    return obj;
  };

  const furMainMat = makeToonOrStandardMaterial(character.furPrimary, { roughness: 0.65 });
  const furSecMat = makeToonOrStandardMaterial(character.furSecondary, { roughness: 0.68 });
  const detailMat = makeToonOrStandardMaterial(character.detailColor, { roughness: 0.55 });
  const darkEyeMat = makeToonOrStandardMaterial('#0F172A', { roughness: 0.2, metalness: 0.1 });
  const whiteMat = makeToonOrStandardMaterial('#FFFFFF', { roughness: 0.25 });
  const cheekMat = makeToonOrStandardMaterial('#FDA4AF', { roughness: 0.72 });

  const footHeight = 0.1;
  const hipBaseY = p.legLength + footHeight;

  // Ground contact shadow
  const shadowGeo = new THREE.CircleGeometry(Math.max(0.45, p.torsoBottomRadius * 1.35), 24);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.006;
  geometries.push(shadowGeo);
  materials.push(shadowMat);
  root.add(shadowMesh);

  // Pelvis / Center of gravity
  const pelvis = new THREE.Group();
  pelvis.position.set(0, hipBaseY, 0);
  root.add(pelvis);

  // Torso group
  const torso = new THREE.Group();
  pelvis.add(torso);

  const torsoGeo = new THREE.CylinderGeometry(
    p.torsoTopRadius,
    p.torsoBottomRadius,
    p.torsoHeight,
    24
  );
  const torsoMesh = new THREE.Mesh(torsoGeo, furMainMat);
  torsoMesh.position.y = p.torsoHeight * 0.5;
  torsoMesh.scale.set(1, 1, p.torsoDepthScale);
  torso.add(track(torsoMesh));

  // Rounded shoulder cap & hip bottom cap for seamless silhouette
  const hipCapGeo = new THREE.SphereGeometry(p.torsoBottomRadius, 22, 16);
  const hipCapMesh = new THREE.Mesh(hipCapGeo, furMainMat);
  hipCapMesh.scale.set(1, 0.52, p.torsoDepthScale);
  hipCapMesh.position.y = 0.04;
  torso.add(track(hipCapMesh));

  const shoulderCapGeo = new THREE.SphereGeometry(p.torsoTopRadius, 22, 16);
  const shoulderCapMesh = new THREE.Mesh(shoulderCapGeo, furMainMat);
  shoulderCapMesh.scale.set(1, 0.52, p.torsoDepthScale);
  shoulderCapMesh.position.y = p.torsoHeight - 0.02;
  torso.add(track(shoulderCapMesh));

  // Belly patch
  const bellyGeo = new THREE.SphereGeometry(p.torsoBottomRadius * 0.78, 20, 16);
  const bellyMesh = new THREE.Mesh(bellyGeo, furSecMat);
  bellyMesh.scale.set(0.92, 1.08, 0.45);
  bellyMesh.position.set(0, p.torsoHeight * 0.42, p.torsoBottomRadius * p.torsoDepthScale * 0.62);
  torso.add(track(bellyMesh));

  // Head group
  const head = new THREE.Group();
  head.position.set(0, p.torsoHeight + p.headRadius * 0.68, 0.02);
  torso.add(head);

  const headGeo = new THREE.SphereGeometry(p.headRadius, 26, 22);
  const headMesh = new THREE.Mesh(headGeo, furMainMat);
  headMesh.scale.set(1, 0.96, p.headDepthScale);
  head.add(track(headMesh));

  // Lion mane for Leo
  if (p.hasMane) {
    const maneGroup = new THREE.Group();
    const tufts = 12;
    for (let i = 0; i < tufts; i += 1) {
      const angle = (i / tufts) * Math.PI * 2;
      const puffGeo = new THREE.SphereGeometry(p.headRadius * 0.34, 14, 12);
      const puff = new THREE.Mesh(puffGeo, detailMat);
      puff.position.set(
        Math.cos(angle) * p.headRadius * 0.9,
        Math.sin(angle) * p.headRadius * 0.88,
        -p.headRadius * 0.14
      );
      maneGroup.add(puff);
    }
    head.add(track(maneGroup));
  }

  // Face / Muzzle / Beak
  if (p.hasBeak) {
    // Penguin white face mask
    const maskGeoL = new THREE.SphereGeometry(p.headRadius * 0.56, 18, 16);
    const maskL = new THREE.Mesh(maskGeoL, furSecMat);
    maskL.scale.set(0.75, 0.88, 0.45);
    maskL.position.set(-p.headRadius * 0.24, -0.02, p.headRadius * p.headDepthScale * 0.62);
    const maskR = maskL.clone();
    maskR.position.x = p.headRadius * 0.24;
    head.add(track(maskL), track(maskR));

    // Orange beak
    const beakGeo = new THREE.ConeGeometry(0.1, 0.2, 16);
    const beak = new THREE.Mesh(beakGeo, detailMat);
    beak.rotation.x = Math.PI * 0.52;
    beak.position.set(0, -0.04, p.headRadius * p.headDepthScale + 0.06);
    head.add(track(beak));
  } else {
    // Soft muzzle
    const muzzleGeo = new THREE.SphereGeometry(p.headRadius * 0.42 * p.muzzleScale, 18, 14);
    const muzzle = new THREE.Mesh(muzzleGeo, furSecMat);
    muzzle.scale.set(1.15, 0.78, 0.76);
    muzzle.position.set(0, -p.headRadius * 0.2, p.headRadius * p.headDepthScale * 0.82);
    head.add(track(muzzle));

    // Cute nose
    const noseGeo = new THREE.SphereGeometry(
      character.id === 'koko' ? 0.085 : 0.055,
      14,
      12
    );
    const nose = new THREE.Mesh(
      noseGeo,
      character.id === 'koko' ? detailMat : darkEyeMat
    );
    nose.scale.set(character.id === 'koko' ? 0.9 : 1.2, character.id === 'koko' ? 1.35 : 0.85, 0.8);
    nose.position.set(
      0,
      -p.headRadius * 0.08,
      p.headRadius * p.headDepthScale + p.headRadius * 0.24 * p.muzzleScale
    );
    head.add(track(nose));

    // Cheerful smile arc
    const smileGeo = new THREE.TorusGeometry(0.065, 0.012, 8, 16, Math.PI);
    const smile = new THREE.Mesh(smileGeo, darkEyeMat);
    smile.rotation.z = Math.PI;
    smile.position.set(
      0,
      -p.headRadius * 0.22,
      p.headRadius * p.headDepthScale + p.headRadius * 0.21 * p.muzzleScale
    );
    head.add(track(smile));
  }

  // Red panda white cheek markings for Ruby
  if (character.id === 'ruby') {
    const patchGeo = new THREE.SphereGeometry(0.11, 14, 12);
    const patchL = new THREE.Mesh(patchGeo, furSecMat);
    patchL.scale.set(1.1, 0.7, 0.4);
    patchL.position.set(-p.eyeSpread * 1.15, -p.headRadius * 0.2, p.headRadius * 0.84);
    const patchR = patchL.clone();
    patchR.position.x = p.eyeSpread * 1.15;
    head.add(track(patchL), track(patchR));
  }

  // Rosy cheeks
  const cheekGeo = new THREE.SphereGeometry(0.06, 12, 10);
  const cheekL = new THREE.Mesh(cheekGeo, cheekMat);
  cheekL.scale.set(1.2, 0.8, 0.35);
  cheekL.position.set(-p.eyeSpread * 1.32, -p.headRadius * 0.14, p.headRadius * p.headDepthScale * 0.85);
  const cheekR = cheekL.clone();
  cheekR.position.x = p.eyeSpread * 1.32;
  head.add(track(cheekL), track(cheekR));

  // Glossy Eyes + Eyelids for blinking
  const eyeZ = p.headRadius * p.headDepthScale * 0.91;
  const eyeY = p.headRadius * 0.06;
  const eyeGeo = new THREE.SphereGeometry(0.062, 16, 14);
  const sparkleGeo = new THREE.SphereGeometry(0.022, 10, 10);
  const lidGeo = new THREE.SphereGeometry(0.068, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);

  const eyeL = new THREE.Mesh(eyeGeo, darkEyeMat);
  eyeL.scale.set(0.95, 1.12, 0.72);
  eyeL.position.set(-p.eyeSpread, eyeY, eyeZ);
  const sparkleL = new THREE.Mesh(sparkleGeo, whiteMat);
  sparkleL.position.set(-p.eyeSpread + 0.018, eyeY + 0.024, eyeZ + 0.038);

  const eyeR = eyeL.clone();
  eyeR.position.x = p.eyeSpread;
  const sparkleR = sparkleL.clone();
  sparkleR.position.x = p.eyeSpread + 0.018;

  const leftEyelid = new THREE.Mesh(lidGeo, furMainMat);
  leftEyelid.position.set(-p.eyeSpread, eyeY + 0.005, eyeZ + 0.004);
  leftEyelid.rotation.x = -Math.PI * 0.5;
  leftEyelid.scale.set(1, 0.01, 1);

  const rightEyelid = leftEyelid.clone();
  rightEyelid.position.x = p.eyeSpread;

  head.add(track(eyeL), track(eyeR), track(sparkleL), track(sparkleR), track(leftEyelid), track(rightEyelid));

  // Ears per character species
  let leftEar: THREE.Object3D | undefined;
  let rightEar: THREE.Object3D | undefined;

  if (p.earStyle === 'round_lion') {
    const earGeo = new THREE.SphereGeometry(0.13, 16, 14);
    const innerGeo = new THREE.SphereGeometry(0.075, 14, 12);
    const eL = new THREE.Group();
    const outerL = new THREE.Mesh(earGeo, furMainMat);
    outerL.scale.set(1, 1, 0.55);
    const inL = new THREE.Mesh(innerGeo, furSecMat);
    inL.scale.set(1, 1, 0.5);
    inL.position.z = 0.04;
    eL.add(outerL, inL);
    eL.position.set(-p.headRadius * 0.72, p.headRadius * 0.72, 0.02);
    const eR = eL.clone();
    eR.position.x = p.headRadius * 0.72;
    head.add(track(eL), track(eR));
    leftEar = eL;
    rightEar = eR;
  } else if (p.earStyle === 'koala_fluffy') {
    const earGeo = new THREE.SphereGeometry(0.21, 18, 16);
    const innerGeo = new THREE.SphereGeometry(0.14, 16, 14);
    const eL = new THREE.Group();
    const outerL = new THREE.Mesh(earGeo, furMainMat);
    outerL.scale.set(1.05, 1.08, 0.45);
    const inL = new THREE.Mesh(innerGeo, furSecMat);
    inL.scale.set(1, 1, 0.48);
    inL.position.set(0.02, 0, 0.045);
    eL.add(outerL, inL);
    eL.position.set(-p.headRadius * 0.92, p.headRadius * 0.36, -0.02);
    const eR = eL.clone();
    eR.position.x = p.headRadius * 0.92;
    eR.children[1].position.x = -0.02;
    head.add(track(eL), track(eR));
    leftEar = eL;
    rightEar = eR;
  } else if (p.earStyle === 'fox_pointed' || p.earStyle === 'red_panda_pointed') {
    const earGeo = new THREE.ConeGeometry(0.14, 0.3, 16);
    const innerGeo = new THREE.ConeGeometry(0.08, 0.2, 14);
    const eL = new THREE.Group();
    const outerL = new THREE.Mesh(
      earGeo,
      p.earStyle === 'red_panda_pointed' ? detailMat : furMainMat
    );
    outerL.scale.set(1, 1, 0.55);
    const inL = new THREE.Mesh(innerGeo, furSecMat);
    inL.scale.set(1, 1, 0.55);
    inL.position.set(0, -0.02, 0.04);
    eL.add(outerL, inL);
    eL.position.set(-p.headRadius * 0.64, p.headRadius * 0.85, 0.02);
    eL.rotation.z = 0.32;
    const eR = eL.clone();
    eR.position.x = p.headRadius * 0.64;
    eR.rotation.z = -0.32;
    head.add(track(eL), track(eR));
    leftEar = eL;
    rightEar = eR;
  } else if (p.earStyle === 'bunny_tall') {
    const earGeo = new THREE.CapsuleGeometry(0.095, 0.36, 8, 16);
    const innerGeo = new THREE.CapsuleGeometry(0.052, 0.26, 6, 12);
    const eL = new THREE.Group();
    const outerL = new THREE.Mesh(earGeo, furMainMat);
    outerL.scale.set(1, 1, 0.55);
    outerL.position.y = 0.24;
    const inL = new THREE.Mesh(innerGeo, detailMat);
    inL.scale.set(1, 1, 0.48);
    inL.position.set(0, 0.22, 0.036);
    eL.add(outerL, inL);
    eL.position.set(-p.headRadius * 0.42, p.headRadius * 0.72, 0.0);
    eL.rotation.z = 0.14;
    const eR = eL.clone();
    eR.position.x = p.headRadius * 0.42;
    eR.rotation.z = -0.18;
    head.add(track(eL), track(eR));
    leftEar = eL;
    rightEar = eR;
  } else if (p.earStyle === 'penguin_tuft') {
    const tuftGeo = new THREE.ConeGeometry(0.06, 0.14, 12);
    const tL = new THREE.Mesh(tuftGeo, furMainMat);
    tL.position.set(-0.04, p.headRadius * 0.98, 0);
    tL.rotation.z = 0.25;
    const tR = new THREE.Mesh(tuftGeo, furMainMat);
    tR.position.set(0.04, p.headRadius * 0.98, 0);
    tR.rotation.z = -0.22;
    head.add(track(tL), track(tR));
    leftEar = tL;
    rightEar = tR;
  }

  // Arms (Left & Right Shoulder pivots)
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(-p.shoulderWidth, p.torsoHeight * 0.8, 0);
  torso.add(leftShoulder);

  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(p.shoulderWidth, p.torsoHeight * 0.8, 0);
  torso.add(rightShoulder);

  const buildArm = (side: -1 | 1) => {
    const armGeo = new THREE.CapsuleGeometry(p.armRadius, p.armLength * 0.65, 8, 14);
    const armMesh = new THREE.Mesh(armGeo, furMainMat);
    if (p.wingArms) {
      armMesh.scale.set(0.55, 1.05, 1.35);
    }
    armMesh.position.set(side * 0.03, -p.armLength * 0.45, 0);
    armMesh.rotation.z = side * -0.14;
    return track(armMesh);
  };
  leftShoulder.add(buildArm(-1));
  rightShoulder.add(buildArm(1));

  // Legs (Left & Right Hip pivots)
  const leftHip = new THREE.Group();
  leftHip.position.set(-p.hipSpread, 0.02, 0);
  pelvis.add(leftHip);

  const rightHip = new THREE.Group();
  rightHip.position.set(p.hipSpread, 0.02, 0);
  pelvis.add(rightHip);

  const buildLeg = () => {
    const g = new THREE.Group();
    const legGeo = new THREE.CapsuleGeometry(p.legRadius, p.legLength * 0.62, 8, 14);
    const legMesh = new THREE.Mesh(
      legGeo,
      character.id === 'ruby' ? detailMat : furMainMat
    );
    legMesh.position.y = -p.legLength * 0.48;
    g.add(legMesh);

    const footGeo = new THREE.SphereGeometry(p.legRadius * 1.18, 14, 12);
    const footMesh = new THREE.Mesh(
      footGeo,
      p.hasBeak ? detailMat : character.id === 'ruby' ? detailMat : furSecMat
    );
    footMesh.scale.set(1.0, 0.62, p.footLength / (p.legRadius * 1.18));
    footMesh.position.set(0, -p.legLength - 0.02, p.footLength * 0.28);
    g.add(footMesh);
    return track(g);
  };
  leftHip.add(buildLeg());
  rightHip.add(buildLeg());

  // Tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.14, -(p.torsoBottomRadius * p.torsoDepthScale * 0.88));
  pelvis.add(tail);

  if (p.tailStyle === 'lion_tuft') {
    const stemGeo = new THREE.CapsuleGeometry(0.035, 0.34, 6, 10);
    const stem = new THREE.Mesh(stemGeo, furMainMat);
    stem.rotation.x = -Math.PI * 0.35;
    stem.position.set(0, 0.12, -0.16);
    const tipGeo = new THREE.SphereGeometry(0.09, 14, 12);
    const tip = new THREE.Mesh(tipGeo, detailMat);
    tip.position.set(0, 0.25, -0.32);
    tail.add(track(stem), track(tip));
  } else if (p.tailStyle === 'fox_bushy') {
    const bushGeo = new THREE.CapsuleGeometry(0.14, 0.32, 8, 14);
    const bush = new THREE.Mesh(bushGeo, furMainMat);
    bush.rotation.x = -Math.PI * 0.34;
    bush.position.set(0, 0.15, -0.2);
    const tipGeo = new THREE.SphereGeometry(0.135, 14, 12);
    const tip = new THREE.Mesh(tipGeo, furSecMat);
    tip.position.set(0, 0.28, -0.34);
    tail.add(track(bush), track(tip));
  } else if (p.tailStyle === 'bunny_puff') {
    const puffGeo = new THREE.SphereGeometry(0.13, 14, 12);
    const puff = new THREE.Mesh(puffGeo, furSecMat);
    puff.position.set(0, 0.02, -0.08);
    tail.add(track(puff));
  } else if (p.tailStyle === 'penguin_stub') {
    const stubGeo = new THREE.ConeGeometry(0.09, 0.18, 12);
    const stub = new THREE.Mesh(stubGeo, furMainMat);
    stub.rotation.x = -Math.PI * 0.42;
    stub.position.set(0, 0.02, -0.09);
    tail.add(track(stub));
  } else if (p.tailStyle === 'panda_ringed') {
    const segCount = 4;
    for (let i = 0; i < segCount; i += 1) {
      const segGeo = new THREE.SphereGeometry(0.12 - i * 0.012, 14, 12);
      const seg = new THREE.Mesh(segGeo, i % 2 === 0 ? furMainMat : detailMat);
      seg.position.set(0, 0.06 + i * 0.06, -0.1 - i * 0.09);
      tail.add(track(seg));
    }
  }

  // =========================================================================
  // BODY-FITTING 3D CLOTHING SYSTEM (Tailored to each character's BodyProfile)
  // =========================================================================
  const shirtItem = getBoutiqueItem(outfit.shirt);
  const jacketItem = getBoutiqueItem(outfit.jacket);
  const dressItem = getBoutiqueItem(outfit.dress);
  const pantsItem = getBoutiqueItem(outfit.pants);
  const shoesItem = getBoutiqueItem(outfit.shoes);
  const hatItem = getBoutiqueItem(outfit.hat);
  const glassesItem = getBoutiqueItem(outfit.glasses);
  const bagItem = getBoutiqueItem(outfit.bag);
  const accItem = getBoutiqueItem(outfit.accessory);
  const specialItem = getBoutiqueItem(outfit.special);

  const dressShape: GarmentShape | undefined = dressItem?.garmentShape;
  const isFullDress = Boolean(dressItem && dressShape !== 'skirt');
  const isSkirtOnly = Boolean(dressItem && dressShape === 'skirt');
  const isCaptainSuit = Boolean(specialItem && specialItem.garmentShape === 'captain');

  // 1. Torso Upper Wear: Special Captain Suit OR Full Dress OR Shirt + Jacket
  if (isCaptainSuit && specialItem) {
    const tunicMat = makeToonOrStandardMaterial(specialItem.primaryColor, { roughness: 0.45 });
    const trimMat = makeToonOrStandardMaterial(specialItem.secondaryColor, {
      roughness: 0.3,
      metalness: 0.35,
    });
    const tunicGeo = new THREE.CylinderGeometry(
      p.torsoTopRadius + 0.038,
      p.torsoBottomRadius + 0.036,
      p.torsoHeight * 0.9,
      24
    );
    const tunic = new THREE.Mesh(tunicGeo, tunicMat);
    tunic.scale.set(1, 1, p.torsoDepthScale * 1.03);
    tunic.position.y = p.torsoHeight * 0.48;

    const beltGeo = new THREE.CylinderGeometry(
      p.torsoBottomRadius + 0.044,
      p.torsoBottomRadius + 0.044,
      0.075,
      24
    );
    const belt = new THREE.Mesh(beltGeo, trimMat);
    belt.scale.set(1, 1, p.torsoDepthScale * 1.03);
    belt.position.y = p.torsoHeight * 0.22;

    const badge = createStarMesh(specialItem.secondaryColor, 0.085);
    badge.position.set(0, p.torsoHeight * 0.62, (p.torsoTopRadius + 0.04) * p.torsoDepthScale);

    // Epaulettes
    const epGeo = new THREE.BoxGeometry(0.14, 0.04, 0.14);
    const epL = new THREE.Mesh(epGeo, trimMat);
    epL.position.set(-p.shoulderWidth * 0.92, p.torsoHeight * 0.88, 0);
    const epR = epL.clone();
    epR.position.x = p.shoulderWidth * 0.92;

    // Fitted sleeves
    const sleeveGeo = new THREE.CylinderGeometry(p.armRadius + 0.03, p.armRadius + 0.025, p.armLength * 0.66, 16);
    const sL = new THREE.Mesh(sleeveGeo, tunicMat);
    sL.position.set(-0.02, -p.armLength * 0.28, 0);
    sL.rotation.z = 0.14;
    const sR = new THREE.Mesh(sleeveGeo, tunicMat);
    sR.position.set(0.02, -p.armLength * 0.28, 0);
    sR.rotation.z = -0.14;

    torso.add(track(tunic), track(belt), track(badge), track(epL), track(epR));
    leftShoulder.add(track(sL));
    rightShoulder.add(track(sR));
  } else if (isFullDress && dressItem) {
    const dressMat = makeToonOrStandardMaterial(dressItem.primaryColor, { roughness: 0.56 });
    const trimMat = makeToonOrStandardMaterial(dressItem.secondaryColor, { roughness: 0.45 });

    const bodiceGeo = new THREE.CylinderGeometry(
      p.torsoTopRadius + 0.034,
      p.torsoBottomRadius + 0.03,
      p.torsoHeight * 0.66,
      24
    );
    const bodice = new THREE.Mesh(bodiceGeo, dressMat);
    bodice.scale.set(1, 1, p.torsoDepthScale * 1.02);
    bodice.position.y = p.torsoHeight * 0.56;

    const skirtGeo = new THREE.CylinderGeometry(
      p.torsoBottomRadius + 0.03,
      p.torsoBottomRadius + 0.22,
      p.torsoHeight * 0.62,
      26
    );
    const skirt = new THREE.Mesh(skirtGeo, dressMat);
    skirt.scale.set(1, 1, p.torsoDepthScale * 1.04);
    skirt.position.y = p.torsoHeight * 0.08;

    const sashGeo = new THREE.CylinderGeometry(
      p.torsoBottomRadius + 0.042,
      p.torsoBottomRadius + 0.042,
      0.07,
      24
    );
    const sash = new THREE.Mesh(sashGeo, trimMat);
    sash.scale.set(1, 1, p.torsoDepthScale * 1.04);
    sash.position.y = p.torsoHeight * 0.34;

    const motif = createStarMesh(dressItem.secondaryColor, 0.075);
    motif.position.set(0, p.torsoHeight * 0.62, (p.torsoTopRadius + 0.04) * p.torsoDepthScale);

    // Puff sleeves
    const puffGeo = new THREE.SphereGeometry(p.armRadius + 0.042, 16, 14);
    const puffL = new THREE.Mesh(puffGeo, dressMat);
    puffL.position.set(-0.02, -0.05, 0);
    const puffR = new THREE.Mesh(puffGeo, dressMat);
    puffR.position.set(0.02, -0.05, 0);

    torso.add(track(bodice), track(skirt), track(sash), track(motif));
    leftShoulder.add(track(puffL));
    rightShoulder.add(track(puffR));
  } else {
    // Shirt layer
    if (shirtItem) {
      const shirtMat = makeToonOrStandardMaterial(shirtItem.primaryColor, { roughness: 0.6 });
      const accentMat = makeToonOrStandardMaterial(shirtItem.secondaryColor, { roughness: 0.5 });

      const shirtGeo = new THREE.CylinderGeometry(
        p.torsoTopRadius + 0.032,
        p.torsoBottomRadius + 0.028,
        p.torsoHeight * 0.78,
        24
      );
      const shirtMesh = new THREE.Mesh(shirtGeo, shirtMat);
      shirtMesh.scale.set(1, 1, p.torsoDepthScale * 1.02);
      shirtMesh.position.y = p.torsoHeight * 0.52;
      torso.add(track(shirtMesh));

      // Collar
      const collarGeo = new THREE.TorusGeometry(p.torsoTopRadius * 0.72, 0.028, 10, 22);
      const collar = new THREE.Mesh(collarGeo, accentMat);
      collar.rotation.x = Math.PI / 2;
      collar.scale.set(1, p.torsoDepthScale, 1);
      collar.position.y = p.torsoHeight * 0.91;
      torso.add(track(collar));

      // Chest motif (stripe or star)
      if (shirtItem.motif === 'stripe') {
        const stripeGeo = new THREE.CylinderGeometry(
          p.torsoTopRadius + 0.036,
          p.torsoTopRadius + 0.038,
          0.08,
          24
        );
        const stripe = new THREE.Mesh(stripeGeo, accentMat);
        stripe.scale.set(1, 1, p.torsoDepthScale * 1.03);
        stripe.position.y = p.torsoHeight * 0.55;
        torso.add(track(stripe));
      } else {
        const badge = createStarMesh(shirtItem.secondaryColor, 0.072);
        badge.position.set(
          shirtItem.motif === 'crest' ? 0.1 : 0,
          p.torsoHeight * 0.62,
          (p.torsoTopRadius + 0.038) * p.torsoDepthScale
        );
        torso.add(track(badge));
      }

      // Fitted short sleeves on arms (only if no jacket covers them)
      if (!jacketItem) {
        const sleeveGeo = new THREE.CylinderGeometry(
          p.armRadius + 0.028,
          p.armRadius + 0.034,
          p.armLength * 0.38,
          16
        );
        const slL = new THREE.Mesh(sleeveGeo, shirtMat);
        slL.position.set(-0.015, -p.armLength * 0.14, 0);
        slL.rotation.z = 0.14;
        const slR = new THREE.Mesh(sleeveGeo, shirtMat);
        slR.position.set(0.015, -p.armLength * 0.14, 0);
        slR.rotation.z = -0.14;
        leftShoulder.add(track(slL));
        rightShoulder.add(track(slR));
      }
    }

    // Jacket layer (overlays shirt cleanly)
    if (jacketItem) {
      const jacketMat = makeToonOrStandardMaterial(jacketItem.primaryColor, { roughness: 0.52 });
      const secMat = makeToonOrStandardMaterial(jacketItem.secondaryColor, { roughness: 0.48 });

      const jGeo = new THREE.CylinderGeometry(
        p.torsoTopRadius + 0.048,
        p.torsoBottomRadius + 0.044,
        p.torsoHeight * 0.8,
        24,
        1,
        false,
        0.28,
        Math.PI * 2 - 0.56
      );
      const jMesh = new THREE.Mesh(jGeo, jacketMat);
      jMesh.scale.set(1, 1, p.torsoDepthScale * 1.03);
      jMesh.position.y = p.torsoHeight * 0.52;
      jMesh.rotation.y = Math.PI; // Open front faces +Z

      const hemGeo = new THREE.TorusGeometry(p.torsoBottomRadius + 0.042, 0.024, 8, 24);
      const hem = new THREE.Mesh(hemGeo, secMat);
      hem.rotation.x = Math.PI / 2;
      hem.scale.set(1, p.torsoDepthScale * 1.03, 1);
      hem.position.y = p.torsoHeight * 0.14;

      const sleeveMat = jacketItem.garmentShape === 'varsity' ? secMat : jacketMat;
      const sleeveGeo = new THREE.CylinderGeometry(
        p.armRadius + 0.036,
        p.armRadius + 0.03,
        p.armLength * 0.68,
        16
      );
      const slL = new THREE.Mesh(sleeveGeo, sleeveMat);
      slL.position.set(-0.02, -p.armLength * 0.3, 0);
      slL.rotation.z = 0.14;
      const slR = new THREE.Mesh(sleeveGeo, sleeveMat);
      slR.position.set(0.02, -p.armLength * 0.3, 0);
      slR.rotation.z = -0.14;

      torso.add(track(jMesh), track(hem));
      leftShoulder.add(track(slL));
      rightShoulder.add(track(slR));
    }
  }

  // 2. Lower Wear: Skirt-only OR Shorts/Trousers/Overalls
  if (isSkirtOnly && dressItem) {
    const skirtMat = makeToonOrStandardMaterial(dressItem.primaryColor, { roughness: 0.56 });
    const bandMat = makeToonOrStandardMaterial(dressItem.secondaryColor, { roughness: 0.45 });

    const bandGeo = new THREE.CylinderGeometry(
      p.torsoBottomRadius + 0.038,
      p.torsoBottomRadius + 0.042,
      0.07,
      24
    );
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.scale.set(1, 1, p.torsoDepthScale * 1.04);
    band.position.y = p.torsoHeight * 0.15;

    const skirtGeo = new THREE.CylinderGeometry(
      p.torsoBottomRadius + 0.04,
      p.torsoBottomRadius + 0.21,
      p.torsoHeight * 0.46,
      26
    );
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    skirt.scale.set(1, 1, p.torsoDepthScale * 1.05);
    skirt.position.y = p.torsoHeight * 0.01;
    torso.add(track(band), track(skirt));
  } else if (!isFullDress && pantsItem) {
    const pantsMat = makeToonOrStandardMaterial(pantsItem.primaryColor, { roughness: 0.64 });
    const trimMat = makeToonOrStandardMaterial(pantsItem.secondaryColor, { roughness: 0.55 });
    const isShorts = pantsItem.garmentShape === 'shorts';
    const isOveralls = pantsItem.garmentShape === 'overalls';

    // Hip waistband
    const waistGeo = new THREE.CylinderGeometry(
      p.torsoBottomRadius + 0.032,
      p.torsoBottomRadius + 0.034,
      p.torsoHeight * 0.26,
      24
    );
    const waist = new THREE.Mesh(waistGeo, pantsMat);
    waist.scale.set(1, 1, p.torsoDepthScale * 1.03);
    waist.position.y = p.torsoHeight * 0.12;
    torso.add(track(waist));

    if (isOveralls) {
      const bibGeo = new THREE.BoxGeometry(p.torsoTopRadius * 1.05, p.torsoHeight * 0.34, 0.06);
      const bib = new THREE.Mesh(bibGeo, pantsMat);
      bib.position.set(0, p.torsoHeight * 0.42, p.torsoBottomRadius * p.torsoDepthScale * 0.85);
      torso.add(track(bib));
    }

    // Individual leg sleeves inside Hip pivots so legs animate naturally
    const legCoverLen = isShorts ? p.legLength * 0.46 : p.legLength * 0.86;
    const legCoverGeo = new THREE.CylinderGeometry(
      p.legRadius + 0.032,
      p.legRadius + (isShorts ? 0.038 : 0.024),
      legCoverLen,
      16
    );
    const legL = new THREE.Mesh(legCoverGeo, pantsMat);
    legL.position.y = -legCoverLen * 0.5;
    const legR = new THREE.Mesh(legCoverGeo, pantsMat);
    legR.position.y = -legCoverLen * 0.5;

    // Trim cuff
    const cuffGeo = new THREE.TorusGeometry(p.legRadius + 0.03, 0.014, 8, 16);
    const cuffL = new THREE.Mesh(cuffGeo, trimMat);
    cuffL.rotation.x = Math.PI / 2;
    cuffL.position.y = -legCoverLen + 0.02;
    const cuffR = cuffL.clone();

    leftHip.add(track(legL), track(cuffL));
    rightHip.add(track(legR), track(cuffR));
  }

  // 3. Shoes / Boots fitted to each character's footLength & legRadius
  if (shoesItem) {
    const shoeMat = makeToonOrStandardMaterial(shoesItem.primaryColor, { roughness: 0.48 });
    const soleMat = makeToonOrStandardMaterial(shoesItem.secondaryColor, { roughness: 0.65 });
    const isBoots = shoesItem.garmentShape === 'boots';

    const buildShoe = () => {
      const g = new THREE.Group();
      const upperGeo = new THREE.SphereGeometry(p.legRadius * 1.32, 16, 12);
      const upper = new THREE.Mesh(upperGeo, shoeMat);
      upper.scale.set(1.02, isBoots ? 0.85 : 0.66, (p.footLength + 0.03) / (p.legRadius * 1.25));
      upper.position.set(0, -p.legLength - 0.01, p.footLength * 0.3);
      g.add(upper);

      const soleGeo = new THREE.CylinderGeometry(p.legRadius * 1.28, p.legRadius * 1.34, 0.045, 16);
      const sole = new THREE.Mesh(soleGeo, soleMat);
      sole.scale.set(1.02, 1, (p.footLength + 0.04) / (p.legRadius * 2.1));
      sole.position.set(0, -p.legLength - 0.055, p.footLength * 0.3);
      g.add(sole);

      if (isBoots) {
        const shaftGeo = new THREE.CylinderGeometry(p.legRadius + 0.036, p.legRadius + 0.032, 0.16, 16);
        const shaft = new THREE.Mesh(shaftGeo, shoeMat);
        shaft.position.set(0, -p.legLength + 0.06, 0);
        g.add(shaft);
      }
      return track(g);
    };

    leftHip.add(buildShoe());
    rightHip.add(buildShoe());
  }

  // 4. Hats fitted to headRadius & species ear placement
  if (hatItem) {
    const hatMat = makeToonOrStandardMaterial(hatItem.primaryColor, { roughness: 0.52 });
    const trimMat = makeToonOrStandardMaterial(hatItem.secondaryColor, { roughness: 0.45 });
    const hatGroup = new THREE.Group();
    const shape = hatItem.garmentShape;

    if (shape === 'visor') {
      const bandGeo = new THREE.TorusGeometry(p.headRadius * 0.92, 0.04, 10, 24);
      const band = new THREE.Mesh(bandGeo, hatMat);
      band.rotation.x = Math.PI / 2;
      band.scale.set(1, p.headDepthScale, 1);
      band.position.y = p.headRadius * 0.48;
      const brimGeo = new THREE.CylinderGeometry(p.headRadius * 1.15, p.headRadius * 1.15, 0.035, 24, 1, false, -0.7, 1.4);
      const brim = new THREE.Mesh(brimGeo, trimMat);
      brim.position.set(0, p.headRadius * 0.46, p.headRadius * 0.25);
      hatGroup.add(band, brim);
    } else if (shape === 'beret') {
      const domeGeo = new THREE.SphereGeometry(p.headRadius * 0.85, 22, 14);
      const dome = new THREE.Mesh(domeGeo, hatMat);
      dome.scale.set(1.08, 0.42, 1.06);
      dome.position.set(0.06, p.headRadius * 0.92, -0.02);
      dome.rotation.z = -0.18;
      const stemGeo = new THREE.CylinderGeometry(0.02, 0.025, 0.08, 10);
      const stem = new THREE.Mesh(stemGeo, trimMat);
      stem.position.set(0.08, p.headRadius * 1.18, -0.02);
      hatGroup.add(dome, stem);
    } else if (shape === 'safari') {
      const brimGeo = new THREE.CylinderGeometry(p.headRadius * 1.38, p.headRadius * 1.44, 0.045, 26);
      const brim = new THREE.Mesh(brimGeo, hatMat);
      brim.position.y = p.headRadius * 0.78;
      const crownGeo = new THREE.CylinderGeometry(p.headRadius * 0.62, p.headRadius * 0.78, 0.26, 22);
      const crown = new THREE.Mesh(crownGeo, hatMat);
      crown.position.y = p.headRadius * 0.95;
      const bandGeo = new THREE.CylinderGeometry(p.headRadius * 0.79, p.headRadius * 0.8, 0.06, 22);
      const band = new THREE.Mesh(bandGeo, trimMat);
      band.position.y = p.headRadius * 0.85;
      hatGroup.add(brim, crown, band);
    } else {
      // Classic adventure cap
      const crownGeo = new THREE.SphereGeometry(p.headRadius * 0.82, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.54);
      const crown = new THREE.Mesh(crownGeo, hatMat);
      crown.scale.set(1, 0.85, p.headDepthScale);
      crown.position.y = p.headRadius * 0.66;
      const frontGeo = new THREE.SphereGeometry(p.headRadius * 0.4, 14, 12);
      const front = new THREE.Mesh(frontGeo, trimMat);
      front.scale.set(1.1, 0.7, 0.3);
      front.position.set(0, p.headRadius * 0.95, p.headRadius * 0.56);
      const billGeo = new THREE.CylinderGeometry(p.headRadius * 1.15, p.headRadius * 1.15, 0.035, 24, 1, false, -0.8, 1.6);
      const bill = new THREE.Mesh(billGeo, hatMat);
      bill.position.set(0, p.headRadius * 0.68, p.headRadius * 0.28);
      hatGroup.add(crown, front, bill);
    }

    // Lift slightly for bunny/lion mane clearance
    if (p.hasMane) hatGroup.position.y += 0.07;
    if (p.earStyle === 'bunny_tall') hatGroup.position.z += 0.03;
    head.add(track(hatGroup));
  }

  // 5. Glasses anchored to exact eyeSpread and headDepthScale
  if (glassesItem) {
    const frameMat = makeToonOrStandardMaterial(glassesItem.primaryColor, {
      roughness: 0.35,
      metalness: 0.2,
    });
    const lensMat = makeToonOrStandardMaterial(glassesItem.secondaryColor, {
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: glassesItem.garmentShape === 'shades' ? 0.85 : 0.38,
    });

    const gGroup = new THREE.Group();
    const gZ = p.headRadius * p.headDepthScale + 0.035;
    const gY = eyeY;

    const rimGeo = new THREE.TorusGeometry(0.1, 0.018, 10, 22);
    const lensGeo = new THREE.CircleGeometry(0.092, 20);

    const rimL = new THREE.Mesh(rimGeo, frameMat);
    rimL.position.set(-p.eyeSpread, gY, gZ);
    const lensL = new THREE.Mesh(lensGeo, lensMat);
    lensL.position.set(-p.eyeSpread, gY, gZ);

    const rimR = rimL.clone();
    rimR.position.x = p.eyeSpread;
    const lensR = lensL.clone();
    lensR.position.x = p.eyeSpread;

    const bridgeGeo = new THREE.CylinderGeometry(0.014, 0.014, p.eyeSpread * 0.8, 8);
    const bridge = new THREE.Mesh(bridgeGeo, frameMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, gY + 0.01, gZ);

    gGroup.add(rimL, rimR, lensL, lensR, bridge);
    head.add(track(gGroup));
  }

  // 6. Neck Accessories (Bowtie / Scarf)
  if (accItem) {
    const accMat = makeToonOrStandardMaterial(accItem.primaryColor, { roughness: 0.55 });
    const secMat = makeToonOrStandardMaterial(accItem.secondaryColor, { roughness: 0.5 });

    if (accItem.garmentShape === 'scarf') {
      const ringGeo = new THREE.TorusGeometry(p.torsoTopRadius * 0.86, 0.055, 12, 24);
      const ring = new THREE.Mesh(ringGeo, accMat);
      ring.rotation.x = Math.PI / 2;
      ring.scale.set(1, p.torsoDepthScale * 1.04, 1);
      ring.position.y = p.torsoHeight * 0.94;
      const tailGeo = new THREE.BoxGeometry(0.11, 0.28, 0.045);
      const tailScarf = new THREE.Mesh(tailGeo, secMat);
      tailScarf.position.set(0.12, p.torsoHeight * 0.72, p.torsoTopRadius * p.torsoDepthScale * 0.92);
      tailScarf.rotation.z = -0.18;
      torso.add(track(ring), track(tailScarf));
    } else {
      const bowGroup = new THREE.Group();
      const wingGeo = new THREE.ConeGeometry(0.065, 0.12, 12);
      const wL = new THREE.Mesh(wingGeo, accMat);
      wL.rotation.z = -Math.PI / 2;
      wL.position.x = -0.055;
      const wR = new THREE.Mesh(wingGeo, accMat);
      wR.rotation.z = Math.PI / 2;
      wR.position.x = 0.055;
      const knotGeo = new THREE.SphereGeometry(0.036, 12, 10);
      const knot = new THREE.Mesh(knotGeo, secMat);
      bowGroup.add(wL, wR, knot);
      bowGroup.position.set(0, p.torsoHeight * 0.88, p.torsoTopRadius * p.torsoDepthScale * 0.96);
      torso.add(track(bowGroup));
    }
  }

  // 7. Bags (Backpack / Satchel) fitted to back depth
  if (bagItem) {
    const bagMat = makeToonOrStandardMaterial(bagItem.primaryColor, { roughness: 0.55 });
    const secMat = makeToonOrStandardMaterial(bagItem.secondaryColor, { roughness: 0.45 });

    if (bagItem.garmentShape === 'satchel') {
      const pouchGeo = new THREE.BoxGeometry(0.16, 0.22, 0.24);
      const pouch = new THREE.Mesh(pouchGeo, bagMat);
      pouch.position.set(p.torsoBottomRadius + 0.08, p.torsoHeight * 0.26, 0);
      const buckleGeo = new THREE.SphereGeometry(0.045, 12, 10);
      const buckle = new THREE.Mesh(buckleGeo, secMat);
      buckle.position.set(p.torsoBottomRadius + 0.16, p.torsoHeight * 0.26, 0.02);
      torso.add(track(pouch), track(buckle));
    } else {
      const packGeo = new THREE.BoxGeometry(p.torsoTopRadius * 1.25, p.torsoHeight * 0.62, 0.22);
      const pack = new THREE.Mesh(packGeo, bagMat);
      const backZ = -(p.torsoBottomRadius * p.torsoDepthScale + 0.1);
      pack.position.set(0, p.torsoHeight * 0.52, backZ);

      const pocketGeo = new THREE.BoxGeometry(p.torsoTopRadius * 0.85, p.torsoHeight * 0.28, 0.08);
      const pocket = new THREE.Mesh(pocketGeo, secMat);
      pocket.position.set(0, p.torsoHeight * 0.36, backZ - 0.12);

      // Shoulder straps
      const strapGeo = new THREE.TorusGeometry(p.torsoTopRadius * 0.52, 0.022, 8, 16, Math.PI);
      const stL = new THREE.Mesh(strapGeo, secMat);
      stL.rotation.y = Math.PI / 2;
      stL.position.set(-p.shoulderWidth * 0.52, p.torsoHeight * 0.72, 0);
      const stR = stL.clone();
      stR.position.x = p.shoulderWidth * 0.52;

      torso.add(track(pack), track(pocket), track(stL), track(stR));
    }
  }

  // 8. Grand Adventure Cape (Special Cape)
  if (specialItem && specialItem.garmentShape === 'cape') {
    const capeMat = makeToonOrStandardMaterial(specialItem.primaryColor, {
      roughness: 0.5,
      side: THREE.DoubleSide,
    });
    const trimMat = makeToonOrStandardMaterial(specialItem.secondaryColor, {
      roughness: 0.35,
      metalness: 0.25,
    });
    const capeGeo = new THREE.CylinderGeometry(
      p.torsoTopRadius * 0.78,
      p.torsoBottomRadius * 1.42,
      p.torsoHeight * 1.15,
      18,
      1,
      true,
      Math.PI * 0.68,
      Math.PI * 0.64
    );
    const cape = new THREE.Mesh(capeGeo, capeMat);
    cape.position.set(0, p.torsoHeight * 0.38, -0.08);
    const clasp = createStarMesh(specialItem.secondaryColor, 0.065);
    clasp.position.set(0, p.torsoHeight * 0.86, p.torsoTopRadius * p.torsoDepthScale * 0.98);
    const collarGeo = new THREE.TorusGeometry(p.torsoTopRadius * 0.88, 0.035, 10, 22);
    const collar = new THREE.Mesh(collarGeo, trimMat);
    collar.rotation.x = Math.PI / 2;
    collar.scale.set(1, p.torsoDepthScale, 1);
    collar.position.y = p.torsoHeight * 0.9;
    torso.add(track(cape), track(clasp), track(collar));
  }

  // Orbiting Celebration Stars (only visible in celebrate_part / celebrate_level)
  const celebrationStars = new THREE.Group();
  celebrationStars.visible = false;
  const starColors = ['#FACC15', '#EF4444', '#38BDF8', '#22C55E', '#F97316'];
  for (let i = 0; i < 5; i += 1) {
    const st = createStarMesh(starColors[i], 0.1, 0.025);
    const angle = (i / 5) * Math.PI * 2;
    st.position.set(Math.cos(angle) * 0.95, 1.2 + (i % 2) * 0.35, Math.sin(angle) * 0.95);
    celebrationStars.add(track(st));
  }
  root.add(celebrationStars);

  return {
    root,
    pelvis,
    torso,
    head,
    leftShoulder,
    rightShoulder,
    leftHip,
    rightHip,
    tail,
    leftEyelid,
    rightEyelid,
    leftEar,
    rightEar,
    celebrationStars,
    stateTime: 0,
    blinkTimer: 1.8,
    currentState: 'idle',
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export function updateRigAnimation(
  rig: CharacterRigHandles,
  targetState: CharacterAnimationState,
  deltaSeconds: number,
  baseHipY: number
): void {
  const dt = Math.min(deltaSeconds, 0.05);
  if (rig.currentState !== targetState) {
    rig.currentState = targetState;
    rig.stateTime = 0;
  }
  rig.stateTime += dt;
  const t = rig.stateTime;

  // Natural blinking
  rig.blinkTimer -= dt;
  let blinkScaleY = 0.01;
  if (rig.blinkTimer <= 0) {
    const blinkProgress = -rig.blinkTimer;
    if (blinkProgress < 0.16) {
      blinkScaleY = Math.sin((blinkProgress / 0.16) * Math.PI) * 1.15;
    } else {
      rig.blinkTimer = 2.2 + Math.random() * 2.4;
    }
  }
  rig.leftEyelid.scale.y = Math.max(0.01, blinkScaleY);
  rig.rightEyelid.scale.y = Math.max(0.01, blinkScaleY);

  const smooth = 1 - Math.exp(-dt * 9);

  let targetPelvisY = baseHipY;
  let targetPelvisRotY = 0;
  let targetTorsoRotX = 0;
  let targetTorsoRotZ = 0;
  let targetHeadRotX = 0;
  let targetHeadRotY = 0;
  let targetHeadRotZ = 0;
  let targetLeftArmZ = -0.18;
  let targetLeftArmX = 0;
  let targetRightArmZ = 0.18;
  let targetRightArmX = 0;
  let targetLeftLegX = 0;
  let targetRightLegX = 0;
  let targetTailRotY = Math.sin(t * 4) * 0.22;

  rig.celebrationStars.visible =
    targetState === 'celebrate_part' || targetState === 'celebrate_level';

  if (targetState === 'idle') {
    targetPelvisY = baseHipY + Math.sin(t * 2.4) * 0.02;
    targetLeftArmZ = -0.16 + Math.sin(t * 2.4) * 0.04;
    targetRightArmZ = 0.16 - Math.sin(t * 2.4) * 0.04;
    targetHeadRotZ = Math.sin(t * 1.2) * 0.04;
    targetHeadRotY = Math.sin(t * 0.8) * 0.06;
  } else if (targetState === 'wave') {
    targetPelvisY = baseHipY + Math.abs(Math.sin(t * 4.5)) * 0.04;
    targetRightArmZ = 2.35 + Math.sin(t * 8.5) * 0.38;
    targetRightArmX = -0.2;
    targetLeftArmZ = -0.25;
    targetHeadRotZ = -0.12 + Math.sin(t * 4) * 0.05;
    targetTailRotY = Math.sin(t * 8) * 0.35;
  } else if (targetState === 'walk') {
    const stride = Math.sin(t * 7.5);
    targetPelvisY = baseHipY + Math.abs(Math.sin(t * 7.5)) * 0.055;
    targetTorsoRotX = 0.08;
    targetTorsoRotZ = stride * 0.04;
    targetLeftLegX = stride * 0.58;
    targetRightLegX = -stride * 0.58;
    targetLeftArmX = -stride * 0.5;
    targetRightArmX = stride * 0.5;
    targetLeftArmZ = -0.15;
    targetRightArmZ = 0.15;
    targetTailRotY = stride * 0.3;
  } else if (targetState === 'happy') {
    const bounce = Math.abs(Math.sin(t * 6));
    targetPelvisY = baseHipY + bounce * 0.18;
    targetLeftArmZ = -2.2 - bounce * 0.2;
    targetRightArmZ = 2.2 + bounce * 0.2;
    targetHeadRotX = -0.12;
    targetHeadRotZ = Math.sin(t * 6) * 0.1;
    targetTailRotY = Math.sin(t * 10) * 0.45;
  } else if (targetState === 'encourage') {
    targetPelvisY = baseHipY + Math.sin(t * 3) * 0.025;
    targetTorsoRotX = 0.1;
    targetHeadRotX = 0.08 + Math.sin(t * 4.5) * 0.08;
    targetRightArmX = -0.85;
    targetRightArmZ = 0.55 + Math.sin(t * 4) * 0.15;
    targetLeftArmX = -0.4;
    targetLeftArmZ = -0.35;
  } else if (targetState === 'celebrate_part') {
    const hop = Math.abs(Math.sin(t * 6.5));
    targetPelvisY = baseHipY + hop * 0.24;
    targetPelvisRotY = Math.sin(t * 3.2) * 0.35;
    targetLeftArmZ = -2.45 + Math.sin(t * 10) * 0.25;
    targetRightArmZ = 2.45 - Math.sin(t * 10) * 0.25;
    targetLeftLegX = -hop * 0.25;
    targetRightLegX = hop * 0.25;
    targetHeadRotZ = Math.sin(t * 5) * 0.12;
    rig.celebrationStars.rotation.y = t * 2.2;
  } else if (targetState === 'celebrate_level') {
    const hop = Math.abs(Math.sin(t * 7.2));
    targetPelvisY = baseHipY + hop * 0.28;
    targetPelvisRotY = t * 2.1;
    targetLeftArmZ = -2.55 + Math.sin(t * 11) * 0.3;
    targetRightArmZ = 2.55 - Math.sin(t * 11) * 0.3;
    targetLeftLegX = Math.sin(t * 7.2) * 0.35;
    targetRightLegX = -Math.sin(t * 7.2) * 0.35;
    rig.celebrationStars.rotation.y = -t * 3.0;
    rig.celebrationStars.position.y = Math.sin(t * 4) * 0.12;
  }

  rig.pelvis.position.y = THREE.MathUtils.lerp(rig.pelvis.position.y, targetPelvisY, smooth);
  rig.pelvis.rotation.y = THREE.MathUtils.lerp(rig.pelvis.rotation.y, targetPelvisRotY, smooth);
  rig.torso.rotation.x = THREE.MathUtils.lerp(rig.torso.rotation.x, targetTorsoRotX, smooth);
  rig.torso.rotation.z = THREE.MathUtils.lerp(rig.torso.rotation.z, targetTorsoRotZ, smooth);
  rig.head.rotation.x = THREE.MathUtils.lerp(rig.head.rotation.x, targetHeadRotX, smooth);
  rig.head.rotation.y = THREE.MathUtils.lerp(rig.head.rotation.y, targetHeadRotY, smooth);
  rig.head.rotation.z = THREE.MathUtils.lerp(rig.head.rotation.z, targetHeadRotZ, smooth);
  rig.leftShoulder.rotation.z = THREE.MathUtils.lerp(rig.leftShoulder.rotation.z, targetLeftArmZ, smooth);
  rig.leftShoulder.rotation.x = THREE.MathUtils.lerp(rig.leftShoulder.rotation.x, targetLeftArmX, smooth);
  rig.rightShoulder.rotation.z = THREE.MathUtils.lerp(rig.rightShoulder.rotation.z, targetRightArmZ, smooth);
  rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(rig.rightShoulder.rotation.x, targetRightArmX, smooth);
  rig.leftHip.rotation.x = THREE.MathUtils.lerp(rig.leftHip.rotation.x, targetLeftLegX, smooth);
  rig.rightHip.rotation.x = THREE.MathUtils.lerp(rig.rightHip.rotation.x, targetRightLegX, smooth);
  rig.tail.rotation.y = THREE.MathUtils.lerp(rig.tail.rotation.y, targetTailRotY, smooth);

  if (rig.leftEar && rig.rightEar) {
    const earWiggle =
      targetState === 'happy' || targetState === 'celebrate_part' || targetState === 'celebrate_level'
        ? Math.sin(t * 9) * 0.08
        : Math.sin(t * 2.4) * 0.025;
    rig.leftEar.rotation.x = earWiggle;
    rig.rightEar.rotation.x = -earWiggle;
  }
}
