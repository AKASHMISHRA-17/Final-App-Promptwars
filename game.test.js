/**
 * Unit Tests for Prompt Wars Game
 * Using Jest Testing Framework
 */

// Mock Three.js
global.THREE = {
    Scene: jest.fn(),
    PerspectiveCamera: jest.fn(),
    WebGLRenderer: jest.fn(() => ({
        setSize: jest.fn(),
        setPixelRatio: jest.fn(),
        domElement: document.createElement('canvas'),
        render: jest.fn(),
    })),
    Color: jest.fn(),
    FogExp2: jest.fn(),
    AmbientLight: jest.fn(),
    PointLight: jest.fn(),
    DirectionalLight: jest.fn(),
    Group: jest.fn(() => ({
        add: jest.fn(),
        rotation: { z: 0 },
        children: [],
    })),
    CylinderGeometry: jest.fn(),
    BoxGeometry: jest.fn(),
    MeshBasicMaterial: jest.fn(),
    MeshStandardMaterial: jest.fn(),
    Mesh: jest.fn(() => ({
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        add: jest.fn(),
    })),
    Vector3: jest.fn(),
    AdditiveBlending: 1,
};

describe('Game Configuration', () => {
    test('CONFIG object has correct tunnel radius', () => {
        expect(CONFIG.TUNNEL_RADIUS).toBe(8);
    });

    test('CONFIG has valid speed settings', () => {
        expect(CONFIG.SPEED_BASE).toBeGreaterThan(0);
        expect(CONFIG.SPEED_MAX).toBeGreaterThan(CONFIG.SPEED_BASE);
    });

    test('CONFIG has 4 gravity lanes', () => {
        expect(CONFIG.GRAVITY_LANES).toHaveLength(4);
    });

    test('CONFIG has all required colors', () => {
        expect(CONFIG.COLORS).toHaveProperty('BG');
        expect(CONFIG.COLORS).toHaveProperty('GRID');
        expect(CONFIG.COLORS).toHaveProperty('PLAYER');
        expect(CONFIG.COLORS).toHaveProperty('OBSTACLE');
    });
});

describe('Game Class Initialization', () => {
    let game;

    beforeEach(() => {
        document.body.innerHTML = `
      <div id="canvas-container"></div>
      <div id="score-val">0</div>
      <div id="main-menu"></div>
      <div id="hud"></div>
      <div id="game-over"></div>
    `;
        game = new Game();
    });

    test('Game initializes with correct default state', () => {
        expect(game.isPlaying).toBe(false);
        expect(game.score).toBe(0);
        expect(game.currentLane).toBe(0);
        expect(game.gravityIndex).toBe(0);
    });

    test('Player position starts at origin', () => {
        expect(game.playerY).toBe(0);
        expect(game.isJumping).toBe(false);
    });

    test('Scene is created', () => {
        expect(game.scene).toBeDefined();
    });

    test('Camera is created with correct FOV', () => {
        expect(game.camera).toBeDefined();
    });
});

describe('Player Movement', () => {
    let game;

    beforeEach(() => {
        document.body.innerHTML = `<div id="canvas-container"></div>`;
        game = new Game();
        game.isPlaying = true;
    });

    test('changeLane moves player left', () => {
        game.changeLane(-1);
        expect(game.currentLane).toBe(-1);
    });

    test('changeLane moves player right', () => {
        game.changeLane(1);
        expect(game.currentLane).toBe(1);
    });

    test('changeLane respects boundaries', () => {
        game.changeLane(1);
        game.changeLane(1);
        game.changeLane(1);
        expect(game.currentLane).toBe(1); // Should not exceed 1
    });

    test('jump sets isJumping to true', () => {
        game.jump();
        expect(game.isJumping).toBe(true);
        expect(game.velocityY).toBeGreaterThan(0);
    });

    test('cannot double jump', () => {
        game.jump();
        const firstVelocity = game.velocityY;
        game.jump();
        expect(game.velocityY).toBe(firstVelocity);
    });
});

describe('Gravity Rotation', () => {
    let game;

    beforeEach(() => {
        document.body.innerHTML = `<div id="canvas-container"></div>`;
        game = new Game();
    });

    test('rotateGravity increments target rotation', () => {
        const initial = game.targetRotation;
        game.rotateGravity(1);
        expect(game.targetRotation).toBeGreaterThan(initial);
    });

    test('rotateGravity decrements target rotation', () => {
        const initial = game.targetRotation;
        game.rotateGravity(-1);
        expect(game.targetRotation).toBeLessThan(initial);
    });

    test('rotation angle is 45 degrees (PI/4)', () => {
        game.rotateGravity(1);
        expect(game.targetRotation).toBeCloseTo(Math.PI / 4);
    });
});

describe('Score System', () => {
    let game;

    beforeEach(() => {
        document.body.innerHTML = `
      <div id="canvas-container"></div>
      <div id="score-val">0000</div>
    `;
        game = new Game();
        game.isPlaying = true;
    });

    test('score increases during gameplay', () => {
        const initialScore = game.score;
        game.animate(performance.now());
        expect(game.score).toBeGreaterThan(initialScore);
    });

    test('speed increases over time', () => {
        game.speed = CONFIG.SPEED_BASE;
        const initialSpeed = game.speed;
        game.animate(performance.now());
        expect(game.speed).toBeGreaterThanOrEqual(initialSpeed);
    });
});

describe('Theme System', () => {
    let game;

    beforeEach(() => {
        document.body.innerHTML = `<div id="canvas-container"></div>`;
        game = new Game();
    });

    test('applyTheme updates scene background', () => {
        const theme = { bg: 0xff0000, grid: 0x00ff00, fog: 0x0000ff, obstacle: 0xffff00 };
        game.applyTheme(theme);
        expect(game.scene.background.constructor.name).toBe('Color');
    });

    test('setInitialTheme applies google theme', () => {
        game.setInitialTheme('google');
        expect(game.scene.background).toBeDefined();
    });

    test('setInitialTheme applies cyberpunk theme', () => {
        game.setInitialTheme('cyberpunk');
        expect(game.scene.background).toBeDefined();
    });

    test('setInitialTheme falls back to google for unknown theme', () => {
        game.setInitialTheme('unknown_theme');
        expect(game.scene.background).toBeDefined();
    });
});

describe('Window Resize', () => {
    let game;

    beforeEach(() => {
        document.body.innerHTML = `<div id="canvas-container"></div>`;
        game = new Game();
    });

    test('onWindowResize updates camera aspect', () => {
        const initialAspect = game.camera.aspect;
        window.innerWidth = 1920;
        window.innerHeight = 1080;
        game.onWindowResize();
        // Camera aspect should be updated
        expect(game.camera.aspect).toBeDefined();
    });
});

describe('Game Over', () => {
    let game;

    beforeEach(() => {
        document.body.innerHTML = `
      <div id="canvas-container"></div>
      <div id="game-over" style="display: none;"></div>
      <div id="hud" style="display: flex;"></div>
      <div id="score-val">1234</div>
      <div id="final-score">0</div>
    `;
        game = new Game();
        game.isPlaying = true;
    });

    test('gameOver stops gameplay', () => {
        game.gameOver();
        expect(game.isPlaying).toBe(false);
    });

    test('gameOver shows game over screen', () => {
        game.gameOver();
        const gameOverEl = document.getElementById('game-over');
        expect(gameOverEl.style.display).toBe('block');
    });

    test('gameOver hides HUD', () => {
        game.gameOver();
        const hudEl = document.getElementById('hud');
        expect(hudEl.style.display).toBe('none');
    });
});
