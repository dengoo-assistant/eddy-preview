import type { CameraPose, Vec3 } from './vortex/types.js';

interface PointerProbe { cursor: [number, number]; reaction: [number, number]; offset: number }

interface LegacyDiagnostics {
  __MD: number[];
  __VP: Float32Array | number[];
  __cam: CameraPose;
  __boost: number;
  __hw: { state: string; p: number; src: string; boost: number; dots: number };
  __cpu: number;
  __fps: number;
  __grab: (steps?: number) => number;
  __halt: () => void;
  __lgAt: number;
  __lgTicks: number;
  __onVXLost: () => void;
  __ptr: PointerProbe;
  __ptrOn: number;
  __ptrW: Vec3;
  __vcur: { x: number; y: number; on: boolean; link: boolean; native: boolean; mode: string } | false;
  __vx: { _dbg: { copy: (mode: number) => number } } | null;
  __vxErr: string;
  __vxFreeze: (value?: boolean) => void;
  __vxPath: '2d' | '3d' | 'video';
  __vxState: { introT: number; introDone: boolean; fps: number; sec: number };
  __vxWhy: string;
  __wmT0: number;
  __wptr: PointerProbe | null;
}

// Compatibility bridge for the original console diagnostics and frame grabber.
// Animation state stays module-local. This introduces no new window properties.
export const diagnostics = window as unknown as Partial<LegacyDiagnostics>;
