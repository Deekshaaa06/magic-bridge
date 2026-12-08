(function (global) {
  'use strict';

  const MB = (global.MagicBridge = global.MagicBridge || {});

  MB.CONSTANTS = {
    WORLD_WIDTH: 960,
    WORLD_HEIGHT: 540,
    PLAYER_WIDTH: 28,
    PLAYER_HEIGHT: 42,
    GRAVITY: 1150,
    MOVE_SPEED: 240,
    JUMP_VELOCITY: -485,
    BRIDGE_COST: 25,
    BRIDGE_WIDTH: 100,
    BRIDGE_HEIGHT: 14,
    CAST_COOLDOWN: 0.26,
    COYOTE_TIME: 0.095,
    JUMP_BUFFER: 0.11
  };

  MB.LEVELS = [
    {
      id: 1,
      name: 'Whispering Chasm',
      difficulty: 'Beginner',
      maxEnergy: 100,
      timeLimit: 90,
      tip: 'Stand near a ledge facing a chasm and press E to conjure a Magic Bridge.',
      spawn: { x: 65, y: 358 },
      portal: { x: 845, y: 274, w: 46, h: 76 },
      platforms: [
        { x: 35, y: 400, w: 175, h: 140, style: 'pillar' },
        { x: 420, y: 380, w: 125, h: 160, style: 'pillar' },
        { x: 750, y: 350, w: 155, h: 190, style: 'pillar' }
      ],
      hazards: [],
      gems: [
        { x: 280, y: 355 },
        { x: 482, y: 340 },
        { x: 655, y: 310 }
      ],
      hints: [
        { x: 125, y: 312, text: 'Move: A / D or ← / →  •  Jump: Space' },
        { x: 315, y: 268, text: 'Face the gap & press E to create a Magic Bridge!' },
        { x: 790, y: 235, text: 'Save unused Spell Energy for bonus points!' }
      ]
    },
    {
      id: 2,
      name: 'Shifting Astral Isles',
      difficulty: 'Easy',
      maxEnergy: 75,
      timeLimit: 65,
      tip: 'Ride drifting arcane platforms and conserve limited Spell Energy across wide gaps.',
      spawn: { x: 42, y: 393 },
      portal: { x: 872, y: 244, w: 46, h: 76 },
      platforms: [
        { x: 20, y: 435, w: 86, h: 105, style: 'pillar' },
        { x: 305, y: 410, w: 68, h: 130, style: 'pillar' },
        {
          x: 420,
          y: 380,
          w: 68,
          h: 20,
          type: 'moving',
          moveType: 'horizontal',
          ampX: 35,
          speed: 1.4,
          style: 'moving'
        },
        { x: 565, y: 345, w: 68, h: 24, style: 'floating' },
        { x: 845, y: 320, w: 90, h: 220, style: 'pillar' }
      ],
      hazards: [],
      gems: [
        { x: 195, y: 380 },
        { x: 454, y: 335 },
        { x: 745, y: 290 }
      ],
      hints: [
        { x: 220, y: 300, text: 'Wide Gap: Bridge first, then hop to the Moving Isle!' }
      ]
    },
    {
      id: 3,
      name: 'Chronoshift Citadel',
      difficulty: 'Intermediate',
      maxEnergy: 50,
      timeLimit: 75,
      tip: 'Only 2 bridges! Time the flickering Phase Platforms and turn left on the upper tier.',
      spawn: { x: 40, y: 398 },
      portal: { x: 362, y: 114, w: 46, h: 76 },
      platforms: [
        { x: 18, y: 440, w: 90, h: 100, style: 'pillar' },
        {
          x: 185,
          y: 395,
          w: 72,
          h: 20,
          type: 'phase',
          period: 5.4,
          duty: 0.68,
          phaseOffset: 0,
          style: 'phase'
        },
        { x: 305, y: 365, w: 66, h: 175, style: 'pillar' },
        {
          x: 595,
          y: 340,
          w: 68,
          h: 20,
          type: 'moving',
          moveType: 'horizontal',
          ampX: 35,
          speed: 1.45,
          style: 'moving'
        },
        {
          x: 750,
          y: 285,
          w: 72,
          h: 20,
          type: 'phase',
          period: 5.4,
          duty: 0.68,
          phaseOffset: 0.45,
          style: 'phase'
        },
        { x: 660, y: 222, w: 66, h: 24, style: 'floating' },
        { x: 340, y: 190, w: 112, h: 26, style: 'floating' }
      ],
      hazards: [],
      gems: [
        { x: 221, y: 355 },
        { x: 595, y: 295 },
        { x: 545, y: 175 }
      ],
      hints: [
        { x: 221, y: 318, text: 'Phase Platforms flicker before fading!' },
        { x: 565, y: 142, text: 'Face LEFT from the upper perch to cast your final bridge!' }
      ]
    },
    {
      id: 4,
      name: 'Shattered Sanctum',
      difficulty: 'Final Challenge',
      maxEnergy: 75,
      timeLimit: 65,
      tip: 'Cross the Void Thorns, ride the Astral Lift up, and cast 2 leftward bridges to victory!',
      spawn: { x: 36, y: 403 },
      portal: { x: 70, y: 74, w: 46, h: 76 },
      platforms: [
        { x: 18, y: 445, w: 84, h: 95, style: 'pillar' },
        { x: 305, y: 420, w: 112, h: 120, style: 'pillar' },
        {
          x: 472,
          y: 390,
          w: 68,
          h: 20,
          type: 'moving',
          moveType: 'horizontal',
          ampX: 35,
          speed: 1.5,
          style: 'moving'
        },
        {
          x: 615,
          y: 340,
          w: 70,
          h: 20,
          type: 'phase',
          period: 5.2,
          duty: 0.68,
          phaseOffset: 0.2,
          style: 'phase'
        },
        { x: 728, y: 300, w: 68, h: 240, style: 'pillar' },
        {
          x: 842,
          y: 235,
          w: 68,
          h: 20,
          type: 'moving',
          moveType: 'vertical',
          ampY: 55,
          speed: 1.55,
          style: 'moving'
        },
        { x: 725, y: 175, w: 66, h: 22, style: 'floating' },
        { x: 440, y: 165, w: 70, h: 22, style: 'floating' },
        { x: 42, y: 150, w: 180, h: 28, style: 'floating' }
      ],
      hazards: [
        { x: 353, y: 407, w: 22, h: 13 }
      ],
      gems: [
        { x: 205, y: 385 },
        { x: 650, y: 298 },
        { x: 615, y: 130 },
        { x: 345, y: 118 }
      ],
      hints: [
        { x: 364, y: 365, text: 'Jump over Void Thorns!' },
        { x: 865, y: 108, text: 'Ascend & head LEFT!' }
      ]
    }
  ];
})(window);
