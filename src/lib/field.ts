/** Shared state between scroll animation (writer) and the 3D scene (reader).
 *  Kept outside React so scrolling never triggers a re-render. */
export const field = {
  /** 0 = loose cloud, hidden; 1 = neural network */
  formation: 0,
  /** How present the particles are in the engineering areas, 0 to 1 */
  areas: 0,
  /** The shape they take there: 0 network, 1 waves, 2 cube, 3 layers, 4 process, 5 light bulb, 6 gears */
  shape: 0,
  /** The process shape: 0 = a tangled thread, 1 = clear steps */
  order: 0,
  /** 0 = portrait at rest; 1 = the camera is inside it, and it is all code */
  dive: 0,
  /** True once the biography hides the portrait completely */
  covered: false,
};
