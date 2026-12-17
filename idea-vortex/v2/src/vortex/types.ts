export type Vec3 = [number, number, number];
export type Mat4 = Float32Array;

export interface CameraPose {
  cx: number; cy: number; cz: number;
  lx: number; ly: number; lz: number;
  fov: number;
}
export interface RenderCamera extends CameraPose {
  en: number; tx: number; tz: number;
}
export interface SectionPose {
  d: number; e: number; tx: number; tz: number; en: number; lm: number;
}
export interface PointerField {
  rt: Vec3; up: Vec3; R: number;
}
