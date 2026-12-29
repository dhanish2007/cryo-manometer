export const CONFIG = {
  TITLE: 'Frost-Pressure Arena',

  // Logical coordinate system used for simulation & rendering
  LOGICAL_WIDTH: 1280,
  LOGICAL_HEIGHT: 720,

  // Maximum delta time (in seconds) per frame to prevent physics tunneling
  MAX_DT: 0.05,

  // Visual theme palette
  COLORS: {
    backgroundInner: '#0f2030',
    backgroundOuter: '#070e17',
    gridLine: 'rgba(123, 224, 255, 0.07)',
    ringGlow: 'rgba(123, 224, 255, 0.22)',
    ringCore: 'rgba(166, 236, 255, 0.55)',
    particle: 'rgba(190, 242, 255, 0.5)',
    textDim: 'rgba(166, 210, 230, 0.7)',
  },

  ARENA: {
    gridSize: 48,
    particleCount: 45,
  },
};
