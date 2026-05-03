export const CONFIG = {
    mapSize: 160,              
    bedrockLevel: -20,         
    ySize: 81,                 
    seaLevel: -6,
    terrainElevationScale: 35,
    
    playerEyeLevel: 1.7,
    playerSpeedWalk: 40.0,
    playerSpeedWater: 10.0,
    playerJumpForce: 10.0,
    playerJumpWater: 15.0,
    gravity: 9.8,
    gravityWaterScale: 0.1,
    friction: 10.0,
    frictionWater: 8.0,
    
    colorSky: 0x87ceeb,        
    colorUnderwater: 0x6dbfec, 
    fovNormal: 75,
    fovSprint: 80,
    fogNear: 20,               
    fogFar: 100,               
    fogNearWater: 0.1,         
    fogFarWater: 15,           
    
    interactionDistance: 7,    
    
    maxInstances: {
        grass: 80000,
        dirt: 80000,
        stone: 150000,
        bedrock: 30000,
        sand: 60000,
        wood: 40000,
        leaf: 120000,
        water: 200000,
        tall_grass: 100000     
    }
};

export const halfSize = CONFIG.mapSize / 2;
export const blockTypes = ['air', 'bedrock', 'stone', 'dirt', 'grass', 'sand', 'wood', 'leaf', 'water', 'tall_grass'];
export const typeToId = { bedrock:1, stone:2, dirt:3, grass:4, sand:5, wood:6, leaf:7, water:8, tall_grass:9 };
export const selectableBlocks = ['dirt', 'grass', 'stone', 'sand', 'wood', 'leaf'];
