// ==========================================
// MODULE: CONFIG
// ==========================================
export const CONFIG = {
    world: {
        mapSize: 160,
        waterLevel: 0,
        waterOpacity: 0.7,
        bedrockLevel: -20,
        seed: Math.random() * 10000,
        dayCycleSpeed: 300,
        dayStart: 4,
        dayEnd: 22,
        sunIntensityMax: 0.8,
        sunIntensityMin: 0.4,
        ambIntensityMax: 0.8,
        ambIntensityMin: 0.2,
        nightThreshold: 0,
        fov: 75,
        fogNear: 40,
        fogFar: 100,
        starCount: 1500,
    },
    system: {
        celestialRadius: 400,
        sunSize: 40,
        moonSize: 30,
        moonLightColor: 0x4444ff,
        starRadius: 95,
        blockOutlineOpacity: 0.06
    },
    terrain: {
        biomeScale: 0.012,
        mountainThreshold: 0.8,
        plainsThreshold: 0.4,
        lakeThreshold: 0.25,
        riverScale: 0.015,
        riverWarpScale: 0.03,
        riverWarpAmp: 30,
        riverThreshold: 0.04,
        riverDepth: -2,
        plainsNoiseScale: 0.1,
        plainsHeightBase: 2,
        plainsHeightAmp: 3,
        mountainNoiseScale: 0.03,
        mountainDetailScale: 0.1,
        mountainHeightBase: 6,
        mountainHeightAmp: 7,
        mountainDetailAmp: 6,
        stoneExposedY: 10,
        mountainBiomeThreshold: 0.2,
        mountainBiomeTransition: 0.5,
        lakeBiomeThreshold: 0.25,
        lakeBiomeTransition: 0.2
    },
    flora: {
        noiseScale: 0.04,
        grassDensity: 0.6,
        treeThreshold: 0.15,
        treeDensity: 0.4,
        treeMinY: 1,
        treeMaxY: 5,
        treeHeightMin: 3,
        treeHeightMax: 4
    },
    player: {
        walkSpeed: 40.0,
        sprintMultiplier: 1.8,
        jumpVelocity: 15,
        gravity: 35.0,
        gravityMultiplier: 1.2,
        waterResistance: 0.5,
        waterJump: 5,
        oxygenMax: 10,
        stepHeight: 0.6
    },
    spawn: {
        minHeight: 3,
        maxHeight: 15,
        flatRadius: 2,
        searchLimit: 64,
        preferredBlocks: ['grass', 'dark_grass']
    },
    clouds: {
        count: 40,
        minY: 35,
        maxY: 45,
        speed: 0.5,
        opacity: 0.8,
        sizeMin: [10, 2, 20],
        sizeMax: [20, 2, 40]
    },
    survival: {
        maxHp: 20,
        fallDamageThreshold: 4,
        fallDamageMultiplier: 1,
        oxygenMax: 10,
        drowningDamage: 2,
        magmaDamage: 4
    },
    mobs: {
        count: 8,
        speed: 0.8,
        jumpForce: 8.0,
        knockbackForce: 4.0,
        hp: 5,
        playerAttackPower: 1,
        attackDamage: 1,
        attackRange: 1.8,
        attackCooldown: 1.5,
        hitFlashTime: 0.15
    },
    inventory: {
        slots: ['grass', 'dark_grass', 'dirt', 'stone', 'wood', 'leaf', 'sand', 'snow', 'magma']
    },
    effects: {
        breakTime: 0.3,
        particleCount: 15,
        particleSize: 0.1,
        particleLife: 1.0,
        swingSpeed: 15,
        audioVolume: 0.1
    },
    bgm: {
        volume: 0.18,
        silenceMin: 4,
        silenceMax: 18,
        noteDecay: 3.5,
        chordNotes: 3,
        nightLowBoost: 1.6,
        underwaterCutoff: 600,
        reverbDecay: 5.0,
        reverbWet: 0.55
    }
};
