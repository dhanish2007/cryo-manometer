export const CONFIG = {
  TITLE: 'Frost-Pressure Arena',

  // Logical coordinate system used for simulation & rendering
  LOGICAL_WIDTH: 1280,
  LOGICAL_HEIGHT: 720,

  // Maximum delta time (in seconds) per frame to prevent physics tunneling
  MAX_DT: 0.05,

  // Visual theme palette (cartoon-industrial cryo vault)
  COLORS: {
    backgroundInner: '#13283d',
    backgroundOuter: '#091420',
    outline: '#09121b',
    steelDark: '#1c2c3c',
    steelMid: '#2a3f54',
    steelLight: '#415c76',
    steelHighlight: '#6b8ba8',
    iceDeep: '#3a90c4',
    iceMid: '#7ad7f5',
    iceLight: '#d8f6ff',
    hazardYellow: '#f2b830',
    hazardDark: '#1b222a',
    valveRed: '#e05344',
    valveRedLight: '#ff7d6b',
    valveRedDark: '#9e2e24',
    tankGlow: '#4ef0ff',
    gridLine: 'rgba(123, 224, 255, 0.06)',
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
