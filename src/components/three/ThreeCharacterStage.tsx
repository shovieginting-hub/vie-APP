import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCcw, RotateCw, RefreshCw } from 'lucide-react';
import { getGuideCharacter } from '../../data/characters';
import type {
  CharacterAnimationState,
  EquippedOutfit,
  GuideCharacterId,
} from '../../types/vie';
import { GuideCharacterAvatar } from '../GuideCharacterAvatar';
import {
  buildCharacterRig,
  updateRigAnimation,
  type CharacterRigHandles,
} from './characterRig';

interface ThreeCharacterStageProps {
  characterId: GuideCharacterId | string;
  outfit: EquippedOutfit;
  animationState?: CharacterAnimationState;
  interactiveRotate?: boolean;
  showRotateControls?: boolean;
  showAnimationControls?: boolean;
  onAnimationChange?: (state: CharacterAnimationState) => void;
  heightClassName?: string;
  backdropVariant?: 'sky' | 'boutique' | 'celebration' | 'transparent';
}

const ANIMATION_LABELS: Array<{ id: CharacterAnimationState; label: string }> = [
  { id: 'idle', label: 'Idle' },
  { id: 'wave', label: 'Wave' },
  { id: 'walk', label: 'Walk' },
  { id: 'happy', label: 'Cheer' },
];

export const ThreeCharacterStage: React.FC<ThreeCharacterStageProps> = ({
  characterId,
  outfit,
  animationState = 'idle',
  interactiveRotate = true,
  showRotateControls = false,
  showAnimationControls = false,
  onAnimationChange,
  heightClassName = 'h-[320px]',
  backdropVariant = 'sky',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<CharacterRigHandles | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const animStateRef = useRef<CharacterAnimationState>(animationState);
  const yawRef = useRef<number>(0.18);
  const targetYawRef = useRef<number>(0.18);
  const draggingRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });
  const [webglFailed, setWebglFailed] = useState(false);

  const character = getGuideCharacter(characterId);
  animStateRef.current = animationState;

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) {
        setWebglFailed(true);
        return;
      }

      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      const glRendererName = debugInfo
        ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
        : '';
      const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(glRendererName);

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1.25 : 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(container.clientWidth, 160);
    const height = Math.max(container.clientHeight, 160);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 1.32, 3.85);
    camera.lookAt(0, 0.92, 0);

    // Three-point cheerful daylight lighting
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x86efac, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    keyLight.position.set(2.8, 4.5, 3.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 512;
    keyLight.shadow.mapSize.height = 512;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.65);
    fillLight.position.set(-3, 2, 2);
    scene.add(fillLight);

    // Playful grassy adventure pedestal under character
    const pedestalGeo = new THREE.CylinderGeometry(0.76, 0.84, 0.12, 32);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.65,
      metalness: 0.05,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -0.065;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const rimGeo = new THREE.CylinderGeometry(0.84, 0.88, 0.06, 32);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.45,
      metalness: 0.15,
    });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.y = -0.14;
    scene.add(rim);

    // Initial rig
    const initialRig = buildCharacterRig(character, outfit);
    rigRef.current = initialRig;
    scene.add(initialRig.root);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 120);
      const h = Math.max(entry.contentRect.height, 120);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      frameId = window.requestAnimationFrame(tick);
      const delta = clock.getDelta();
      const rig = rigRef.current;
      if (rig) {
        const activeChar = getGuideCharacter(characterIdRef.current);
        const baseHipY = activeChar.bodyProfile.legLength + 0.1;
        updateRigAnimation(rig, animStateRef.current, delta, baseHipY);
        yawRef.current = THREE.MathUtils.lerp(yawRef.current, targetYawRef.current, 0.15);
        rig.root.rotation.y = yawRef.current;
      }
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      if (rigRef.current) {
        scene.remove(rigRef.current.root);
        rigRef.current.dispose();
        rigRef.current = null;
      }
      pedestalGeo.dispose();
      pedestalMat.dispose();
      rimGeo.dispose();
      rimMat.dispose();
      envTarget.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const characterIdRef = useRef(characterId);
  characterIdRef.current = characterId;

  // Rebuild rig cleanly whenever character or equipped outfit changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || webglFailed) return;

    if (rigRef.current) {
      scene.remove(rigRef.current.root);
      rigRef.current.dispose();
    }
    const nextRig = buildCharacterRig(character, outfit);
    nextRig.root.rotation.y = yawRef.current;
    rigRef.current = nextRig;
    scene.add(nextRig.root);
  }, [character, outfit, webglFailed]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveRotate) return;
    draggingRef.current = { active: true, lastX: e.clientX };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveRotate || !draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.lastX;
    draggingRef.current.lastX = e.clientX;
    targetYawRef.current += dx * 0.015;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current.active) return;
    draggingRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  const backdropClasses: Record<NonNullable<ThreeCharacterStageProps['backdropVariant']>, string> = {
    sky: 'bg-gradient-to-b from-sky-400 via-sky-200 to-emerald-200',
    boutique: 'bg-gradient-to-b from-sky-300 via-amber-100 to-emerald-200',
    celebration: 'bg-gradient-to-b from-yellow-300 via-sky-200 to-emerald-200',
    transparent: 'bg-transparent',
  };

  return (
    <div className="relative flex flex-col items-center w-full">
      <div
        className={`relative w-full overflow-hidden rounded-[26px] ${heightClassName} ${backdropClasses[backdropVariant]} ${
          interactiveRotate ? 'cursor-grab active:cursor-grabbing select-none' : ''
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {backdropVariant !== 'transparent' && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -left-6 top-4 h-12 w-24 rounded-full bg-white/75 blur-[1px]" />
            <div className="absolute right-4 top-6 h-10 w-20 rounded-full bg-white/70 blur-[1px]" />
            <div className="absolute inset-x-0 bottom-0 h-14 rounded-t-[50%] bg-emerald-400/50" />
          </div>
        )}

        {webglFailed ? (
          <div className="flex h-full w-full items-center justify-center p-4">
            <GuideCharacterAvatar
              characterId={character.id}
              outfit={outfit}
              size={220}
              animate
            />
          </div>
        ) : (
          <div ref={containerRef} className="relative z-10 h-full w-full touch-none" />
        )}

        {interactiveRotate && !webglFailed && (
          <span className="pointer-events-none absolute bottom-2.5 left-3 z-20 rounded-full bg-slate-900/55 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
            Drag to rotate 360°
          </span>
        )}
      </div>

      {(showRotateControls || showAnimationControls) && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {showRotateControls && (
            <div className="flex items-center gap-1.5 rounded-2xl bg-sky-100 p-1.5 shadow-sm">
              <button
                type="button"
                onClick={() => {
                  targetYawRef.current -= Math.PI / 3;
                }}
                aria-label="Rotate character left"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-sky-700 shadow-sm transition hover:bg-sky-50"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  targetYawRef.current = 0.18;
                }}
                aria-label="Reset camera angle"
                className="flex h-8 items-center gap-1 rounded-xl bg-white px-2.5 text-xs font-extrabold text-sky-800 shadow-sm transition hover:bg-sky-50"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Front
              </button>
              <button
                type="button"
                onClick={() => {
                  targetYawRef.current += Math.PI / 3;
                }}
                aria-label="Rotate character right"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-sky-700 shadow-sm transition hover:bg-sky-50"
              >
                <RotateCw className="h-4 w-4" />
              </button>
            </div>
          )}

          {showAnimationControls && onAnimationChange && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-amber-100 p-1.5 shadow-sm">
              {ANIMATION_LABELS.map((anim) => (
                <button
                  key={anim.id}
                  type="button"
                  onClick={() => onAnimationChange(anim.id)}
                  className={`rounded-xl px-2.5 py-1 text-xs font-extrabold transition ${
                    animationState === anim.id
                      ? 'bg-red-500 text-white shadow-sm'
                      : 'bg-white text-amber-900 hover:bg-amber-50'
                  }`}
                >
                  {anim.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
