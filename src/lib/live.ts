/** Where each scene is in the scroll journey. Work writes it, the live 3D reads it. */
export type Stage = {
  /** 0 to 1 while the scene opens */
  open: number;
  /** 0 to 1 while the next scene opens through it */
  next: number;
  /** 1 while the scene has the screen to itself, easing to 0 before the next one opens */
  free: number;
};
export const stages = new Map<string, Stage>();
