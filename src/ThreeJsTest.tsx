import {ThreeCanvas} from '@remotion/three';
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';

const FPS = 30;
const DURATION_IN_FRAMES = 1200;
const WORKERS = 20;
const FRAMES_PER_WORKER = DURATION_IN_FRAMES / WORKERS;

const COLORS = {
  cream: '#F2EBDD',
  backdrop: '#E8DCC9',
  ink: '#14213D',
  cobalt: '#2454E6',
  orange: '#FF5A36',
  mint: '#1FB89F',
} as const;

export const THREE_JS_TEST = {
  id: 'ThreeJsTest',
  width: 1920,
  height: 1080,
  fps: FPS,
  durationInFrames: DURATION_IN_FRAMES,
} as const;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const OrbitRing: React.FC<{
  radius: number;
  y: number;
  color: string;
}> = ({radius, y, color}) => {
  return (
    <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[radius, 0.012, 6, 96]} />
      <meshBasicMaterial color={color} transparent opacity={0.3} depthWrite={false} />
    </mesh>
  );
};

const Orbiters: React.FC<{frame: number}> = ({frame}) => {
  const t = frame / FPS;

  const orbiters = [
    {
      key: 'octa',
      radius: 2.85,
      speed: 0.65,
      phase: 0.4,
      baseY: 0.0,
      bob: 0.55,
      color: COLORS.orange,
      shape: 'octa' as const,
    },
    {
      key: 'box',
      radius: 3.3,
      speed: -0.48,
      phase: 2.3,
      baseY: 0.55,
      bob: 0.35,
      color: COLORS.mint,
      shape: 'box' as const,
    },
    {
      key: 'ico',
      radius: 2.25,
      speed: 0.82,
      phase: 4.5,
      baseY: 1.05,
      bob: 0.28,
      color: COLORS.ink,
      shape: 'ico' as const,
    },
  ];

  return (
    <>
      {orbiters.map((o) => {
        const angle = t * o.speed + o.phase;
        const x = Math.cos(angle) * o.radius;
        const z = Math.sin(angle) * o.radius;
        const y = o.baseY + Math.sin(t * 1.3 + o.phase) * o.bob;
        const spin = t * 1.4 + o.phase;

        return (
          <group key={o.key}>
            <OrbitRing radius={o.radius} y={o.baseY} color={o.color} />
            <mesh
              position={[x, y, z]}
              rotation={[spin * 0.7, spin, spin * 0.45]}
            >
              {o.shape === 'octa' ? (
                <octahedronGeometry args={[0.42, 0]} />
              ) : o.shape === 'box' ? (
                <boxGeometry args={[0.62, 0.62, 0.62]} />
              ) : (
                <icosahedronGeometry args={[0.36, 0]} />
              )}
              <meshStandardMaterial
                color={o.color}
                roughness={0.38}
                metalness={0.08}
                flatShading
              />
            </mesh>
          </group>
        );
      })}
    </>
  );
};

const Scene: React.FC<{frame: number}> = ({frame}) => {
  const t = frame / FPS;

  return (
    <>
      <color attach="background" args={[COLORS.cream]} />
      <ambientLight intensity={1.65} />
      <directionalLight position={[6, 9, 6]} intensity={2.7} color="#FFF7EA" />
      <directionalLight position={[-7, 3, -2]} intensity={1.25} color="#9DBBFF" />

      {/* Warm backdrop disc behind the sculpture */}
      <mesh position={[0, 0.25, -4]}>
        <circleGeometry args={[3.9, 72]} />
        <meshBasicMaterial color={COLORS.backdrop} />
      </mesh>

      {/* Stage */}
      <mesh position={[0, -1.78, 0]}>
        <cylinderGeometry args={[3.12, 3.32, 0.22, 72]} />
        <meshStandardMaterial color={COLORS.ink} roughness={0.55} metalness={0.1} />
      </mesh>
      <mesh position={[0, -1.655, 0]}>
        <cylinderGeometry args={[3.02, 3.02, 0.03, 72]} />
        <meshStandardMaterial color="#EADFCE" roughness={0.8} metalness={0} />
      </mesh>
      <mesh position={[0, -1.64, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.99, 0.028, 8, 120]} />
        <meshStandardMaterial color={COLORS.cobalt} roughness={0.35} metalness={0.15} />
      </mesh>

      <Orbiters frame={frame} />

      {/* Centerpiece: a rotating Three.js torus knot */}
      <mesh
        position={[0, 0.18 + Math.sin(t * 1.5) * 0.16, 0]}
        rotation={[
          0.35 + Math.sin(t * 0.8) * 0.18,
          frame * 0.028,
          Math.sin(t * 0.55) * 0.25,
        ]}
        scale={1 + Math.sin(t * 1.8) * 0.05}
      >
        <torusKnotGeometry args={[1.08, 0.35, 96, 12, 2, 3]} />
        <meshStandardMaterial
          color={COLORS.cobalt}
          roughness={0.27}
          metalness={0.16}
        />
      </mesh>
    </>
  );
};

const formatTimecode = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds - minutes * 60;
  return `${String(minutes).padStart(2, '0')}:${secs.toFixed(2).padStart(5, '0')}`;
};

const Overlay: React.FC<{frame: number}> = ({frame}) => {
  const chunk = Math.min(
    WORKERS - 1,
    Math.floor(frame / FRAMES_PER_WORKER),
  );
  const completedFrames = frame + 1;
  const totalSeconds = DURATION_IN_FRAMES / FPS;
  const mono = "'DejaVu Sans Mono', 'Liberation Mono', Consolas, monospace";
  const sans = "'Liberation Sans', Arial, Helvetica, sans-serif";

  return (
    <AbsoluteFill
      style={{
        color: COLORS.ink,
        fontFamily: sans,
        padding: '54px 72px 0',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
          <div
            style={{
              width: 20,
              height: 20,
              backgroundColor: COLORS.orange,
              borderRadius: 3,
            }}
          />
          <span
            style={{
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: '0.14em',
            }}
          >
            COLDFRAME
          </span>
          <span
            style={{
              fontSize: 21,
              fontWeight: 600,
              letterSpacing: '0.02em',
              color: 'rgba(20, 33, 61, 0.55)',
              marginLeft: 6,
            }}
          >
            Three.js cloud render test
          </span>
        </div>

        <div
          style={{
            fontFamily: mono,
            fontSize: 19,
            fontWeight: 700,
            letterSpacing: '0.06em',
            border: `2px solid ${COLORS.ink}`,
            borderRadius: 999,
            padding: '10px 20px',
            backgroundColor: 'rgba(242, 235, 221, 0.72)',
          }}
        >
          CHUNK {String(chunk + 1).padStart(2, '0')} / {WORKERS} · 1920×1080 · 30 FPS
        </div>
      </div>

      <div
        style={{
          margin: '0 -72px',
          padding: '20px 72px 34px',
          borderTop: '2px solid rgba(20, 33, 61, 0.14)',
          backgroundColor: COLORS.cream,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 40,
          }}
        >
          <div>
            <div
              style={{
                fontFamily: mono,
                fontSize: 19,
                fontWeight: 700,
                letterSpacing: '0.13em',
                color: COLORS.cobalt,
                marginBottom: 12,
              }}
            >
              THREE.JS × REMOTION × GITHUB ACTIONS
            </div>
            <div
              style={{
                fontSize: 70,
                lineHeight: 0.98,
                fontWeight: 800,
                letterSpacing: '-0.035em',
              }}
            >
              Rendered in the cloud.
            </div>
            <div
              style={{
                fontSize: 23,
                fontWeight: 500,
                color: 'rgba(20, 33, 61, 0.66)',
                marginTop: 14,
              }}
            >
              40 seconds · 1,200 frames · 20 parallel workers
            </div>
          </div>

          <div style={{textAlign: 'right', flexShrink: 0}}>
            <div
              style={{
                fontFamily: mono,
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: '0.12em',
                color: 'rgba(20, 33, 61, 0.58)',
                marginBottom: 2,
              }}
            >
              FRAME
            </div>
            <div
              style={{
                fontFamily: mono,
                fontSize: 78,
                lineHeight: 1,
                fontWeight: 700,
                letterSpacing: '-0.04em',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {String(frame).padStart(4, '0')}
              <span
                style={{
                  fontSize: 28,
                  fontWeight: 600,
                  color: 'rgba(20, 33, 61, 0.5)',
                  letterSpacing: 0,
                }}
              >
                {' '}
                / {DURATION_IN_FRAMES - 1}
              </span>
            </div>
            <div
              style={{
                fontFamily: mono,
                fontSize: 23,
                fontWeight: 600,
                color: 'rgba(20, 33, 61, 0.72)',
                marginTop: 8,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {formatTimecode(frame / FPS)} / {formatTimecode(totalSeconds)}
            </div>
          </div>
        </div>

        <div style={{marginTop: 26}}>
          <div style={{display: 'flex', gap: 6, height: 12}}>
            {Array.from({length: WORKERS}, (_, i) => {
              const fill = clamp(
                (completedFrames - i * FRAMES_PER_WORKER) / FRAMES_PER_WORKER,
                0,
                1,
              );
              const isActive = i === chunk && fill < 1;
              return (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(20, 33, 61, 0.13)',
                    borderRadius: 2,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${fill * 100}%`,
                      height: '100%',
                      backgroundColor: isActive ? COLORS.orange : COLORS.cobalt,
                    }}
                  />
                </div>
              );
            })}
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 10,
              fontFamily: mono,
              fontSize: 15,
              fontWeight: 600,
              letterSpacing: '0.09em',
              color: 'rgba(20, 33, 61, 0.55)',
            }}
          >
            <span>20 PARALLEL WORKERS · 60 FRAMES PER CHUNK</span>
            <span>FRAME {String(frame).padStart(4, '0')} / {DURATION_IN_FRAMES - 1}</span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const ThreeJsTest: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  return (
    <AbsoluteFill style={{backgroundColor: COLORS.cream}}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        flat
        gl={{antialias: true, alpha: false, powerPreference: 'high-performance'}}
        camera={{fov: 34, position: [0, 2.15, 10.4], near: 0.1, far: 80}}
        onCreated={({camera}) => {
          camera.lookAt(0, -0.15, 0);
        }}
      >
        <Scene frame={frame} />
      </ThreeCanvas>
      <Overlay frame={frame} />
    </AbsoluteFill>
  );
};
