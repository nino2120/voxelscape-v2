import * as THREE from 'three';
import { CONFIG } from './config.js';
import { noise, fbm } from './noise.js';
import { materials } from './textures.js';

export class World {
    constructor(scene) {
        this.scene = scene; this.mapSize = CONFIG.world.mapSize; this.worldData = new Map(); this.placedBlocks = []; this.offsets = [[1,0,0], [-1,0,0], [0,1,0], [0,-1,0], [0,0,1], [0,0,-1]];
        this.dummy = new THREE.Object3D(); this.blockGeom = new THREE.BoxGeometry( 1, 1, 1 );
        this.initInstancedMeshes(); this.generateTerrain(); this.generateMagma(); this.cullAndBuildMeshes(); this.buildWaterMesh();
    }
    initInstancedMeshes() {
        this.iMeshes = {}; const types = ['grass', 'dark_grass', 'dirt', 'rough_dirt', 'stone', 'bedrock', 'sand', 'snow', 'wood', 'leaf', 'glass', 'tall_grass', 'water', 'cactus', 'magma'];
        types.forEach(type => {
            const mat = materials[type];
            const count = type === 'water' ? this.mapSize * this.mapSize * 5 : this.mapSize * this.mapSize * 25;
            const iMesh = new THREE.InstancedMesh(this.blockGeom, Array.isArray(mat) ? mat : [mat, mat, mat, mat, mat, mat], count); 
            iMesh.count = 0; this.scene.add(iMesh); this.iMeshes[type] = iMesh;
        });
    }
    getBlockKey(x, y, z) { return `${Math.round(x)},${Math.round(y)},${Math.round(z)}`; }
    getGroundHeight(x, z) {
        const cT = CONFIG.terrain; const gs = CONFIG.world.seed;
        const tnx = (x * cT.biomeScale * 0.4) + gs * 0.01;
        const tnz = (z * cT.biomeScale * 0.4) + gs * 0.02;
        let terrainVal = (fbm(tnx, 0, tnz, 2) + 1) / 2; 
        const bnx = (x * 0.004) + gs * 0.09;
        const bnz = (z * 0.004) + gs * 0.10;
        const biomeVal = (fbm(bnx, 0, bnz, 2) + 1) / 2; 
        const ph = fbm(x * cT.plainsNoiseScale, gs * 0.2, z * cT.plainsNoiseScale, 2);
        const plainsHeight = cT.plainsHeightBase + (ph + 1) * 0.5 * cT.plainsHeightAmp;
        const rnx = (x * 0.02) + gs * 0.05;
        const rnz = (z * 0.02) + gs * 0.06;
        const ruggedness = (noise(rnx, 0, rnz) + 1) / 2;
        const mh = fbm(x * cT.mountainNoiseScale, gs * 0.1, z * cT.mountainNoiseScale, 4);
        const mountainHeight = cT.mountainHeightBase + (mh + 1) * 0.5 * cT.mountainHeightAmp + (mh > 0 ? mh * (ruggedness * 25) : 0);
        let finalHeight = plainsHeight;
        if (terrainVal > cT.mountainBiomeThreshold) {
            const t = Math.max(0, Math.min(1, (terrainVal - cT.mountainBiomeThreshold) / cT.mountainBiomeTransition));
            const smoothT = t * t * (3 - 2 * t);
            finalHeight = plainsHeight + (mountainHeight - plainsHeight) * smoothT;
        } else if (terrainVal < cT.lakeBiomeThreshold) {
            const t = Math.max(0, Math.min(1, (cT.lakeBiomeThreshold - terrainVal) / cT.lakeBiomeTransition));
            const smoothT = t * t * (3 - 2 * t);
            finalHeight = plainsHeight - (smoothT * 10); 
        }
        return { h: Math.floor(finalHeight), biome: biomeVal };
    }
    getRealHeight(x, z) {
        const rx = Math.round(x), rz = Math.round(z);
        for (let y = 60; y >= -20; y--) {
            const b = this.worldData.get(this.getBlockKey(rx, y, rz));
            if (b && !b.isWater && b.type !== 'tall_grass') return y;
        }
        return this.getGroundHeight(rx, rz).h;
    }
    generateTerrain() {
        const half = this.mapSize / 2;
        const waterL = CONFIG.world.waterLevel;
        const gs = CONFIG.world.seed;
        for (let x = -half; x < half; x++) {
            for (let z = -half; z < half; z++) {
                const info = this.getGroundHeight(x, z);
                const gy = info.h;
                const bVal = info.biome;
                const isDesert = bVal < 0.3;
                const isPlains = bVal >= 0.3 && bVal <= 0.7;
                const isWasteland = bVal > 0.7;
                const patchNoise = (noise(x * 0.3 + gs, 0, z * 0.3 + gs) + 1) / 2;
                for (let y = CONFIG.world.bedrockLevel; y <= Math.max(gy, waterL); y++) {
                    let type = null;
                    if (y <= gy) {
                        if (y === gy) {
                            if (gy > 25) type = 'snow';
                            else if (gy > 18) type = 'stone';
                            else if (gy <= waterL + 1 && gy > waterL) type = 'sand';
                            else if (isDesert) type = 'sand';
                            else if (isWasteland) type = patchNoise > 0.5 ? 'stone' : 'rough_dirt';
                            else type = patchNoise > 0.9 ? 'rough_dirt' : 'grass';
                        } else if (y > gy - 4) {
                            type = isDesert ? 'sand' : 'dirt';
                        } else {
                            type = 'stone';
                        }
                        if (y === CONFIG.world.bedrockLevel) type = 'bedrock';
                    } else if (y <= waterL) {
                        type = 'water';
                    }
                    if (type) {
                        this.worldData.set(this.getBlockKey(x, y, z), { x, y, z, type, active: true, isVisible: false, isWater: type === 'water' });
                    }
                }
                if (gy > waterL) {
                    const f = CONFIG.flora;
                    const nv = noise(x * f.noiseScale, 0, z * f.noiseScale);
                    const currentType = this.worldData.get(this.getBlockKey(x, gy, z))?.type;
                    if (isDesert && currentType === 'sand') {
                        if (Math.random() > 0.995) this.generateCactus(x, gy + 1, z);
                    } else if (isPlains && currentType === 'grass') {
                        if (nv > f.grassDensity && Math.random() > 0.6) {
                            this.worldData.set(this.getBlockKey(x, gy + 1, z), { x, y: gy + 1, z, type: 'tall_grass', active: true, isVisible: true });
                        }
                        if (nv < f.treeThreshold && Math.random() > 0.998) {
                            this.generateTree(x, gy + 1, z);
                        }
                    }
                }
            }
        }
    }
    generateMagma() {
        const half2 = this.mapSize / 2;
        const gs2 = CONFIG.world.seed;
        for (let mx = -half2; mx < half2; mx++) {
            for (let mz = -half2; mz < half2; mz++) {
                const bedrockY = CONFIG.world.bedrockLevel;
                const mgNoise = noise(mx * 0.08 + gs2 * 0.3, 0, mz * 0.08 + gs2 * 0.4);
                if (mgNoise > 0.55) {
                    const clusterH = 1 + Math.floor((mgNoise - 0.55) / 0.45 * 4);
                    for (let dy = 1; dy <= clusterH; dy++) {
                        const mkey = this.getBlockKey(mx, bedrockY + dy, mz);
                        const existing = this.worldData.get(mkey);
                        if (existing && existing.type === 'stone') {
                            this.worldData.set(mkey, { x: mx, y: bedrockY + dy, z: mz, type: 'magma', active: true, isVisible: false });
                        }
                    }
                }
            }
        }
    }
    generateCactus(tx, ty, tz) {
        const h = 2 + Math.floor(Math.random() * 2); 
        for (let y = 0; y < h; y++) {
            this.worldData.set(this.getBlockKey(tx, ty + y, tz), { x: tx, y: ty + y, z: tz, type: 'cactus', active: true, isVisible: true });
        }
    }
    generateTree(tx, ty, tz) {
        const h = 3 + Math.floor(Math.random() * 3);
        for (let y = 0; y < h; y++) { 
            this.worldData.set(this.getBlockKey(tx, ty + y, tz), { x: tx, y: ty + y, z: tz, type: 'wood', active: true, isVisible: true }); 
        }
        const leafRadius = 1.5 + Math.random() * 1.0;
        const leafBaseY = h - 1;
        for (let ox = -2; ox <= 2; ox++) {
            for (let oy = -1; oy <= 3; oy++) {
                for (let oz = -2; oz <= 2; oz++) {
                    const noiseVal = (Math.sin(ox * 2) + Math.cos(oz * 2) + Math.sin(oy)) * 0.2;
                    const dist = Math.sqrt(ox*ox + (oy*1.2)*(oy*1.2) + oz*oz);
                    if (dist < leafRadius + noiseVal && Math.random() > 0.15) {
                        const k = this.getBlockKey(tx + ox, ty + leafBaseY + oy, tz + oz);
                        if (!this.worldData.get(k)) {
                            this.worldData.set(k, { x: tx + ox, y: ty + leafBaseY + oy, z: tz + oz, type: 'leaf', active: true, isVisible: true });
                        }
                    }
                }
            }
        }
    }
    cullAndBuildMeshes() {
        for (const [key, block] of this.worldData) {
            if (block.type === 'tall_grass' || block.mesh) continue;
            let exposed = false;
            for (const offset of this.offsets) {
                const nx = block.x + offset[0], ny = block.y + offset[1], nz = block.z + offset[2];
                const neighbor = this.worldData.get(this.getBlockKey(nx, ny, nz));
                if (!neighbor) { exposed = true; break; }
                if (block.type === 'water') {
                    if (neighbor.type !== 'water') { exposed = true; break; }
                } else {
                    if (neighbor.type === 'tall_grass' || neighbor.type === 'water' || neighbor.type === 'glass') {
                        exposed = true; break;
                    }
                }
            }
            if (exposed) {
                block.isVisible = true;
                const iMesh = this.iMeshes[block.type];
                if (!iMesh) continue;
                this.dummy.position.set(block.x, block.y, block.z);
                this.dummy.scale.set(1, 1, 1);
                this.dummy.updateMatrix();
                iMesh.setMatrixAt(iMesh.count++, this.dummy.matrix);
                block.iMesh = iMesh;
                block.instanceId = iMesh.count - 1;
            }
        }
        for (const [key, block] of this.worldData) {
            if (block.type === 'tall_grass') {
                const iMesh = this.iMeshes.tall_grass;
                this.dummy.position.set(block.x, block.y, block.z);
                this.dummy.updateMatrix();
                iMesh.setMatrixAt(iMesh.count++, this.dummy.matrix);
                block.iMesh = iMesh;
                block.instanceId = iMesh.count - 1;
            }
        }
        Object.values(this.iMeshes).forEach(m => m.instanceMatrix.needsUpdate = true);
    }
    buildWaterMesh() {}
    removeBlock(key, isPlacedMesh) {
        const blockData = this.worldData.get(key); if (!blockData) return;
        blockData.active = false; this.worldData.delete(key);
        if (isPlacedMesh) { this.scene.remove(blockData.mesh); const index = this.placedBlocks.indexOf(blockData.mesh); if (index > -1) this.placedBlocks.splice(index, 1); }
        else { this.dummy.scale.set(0, 0, 0); this.dummy.position.set(0, -1000, 0); this.dummy.updateMatrix(); blockData.iMesh.setMatrixAt(blockData.instanceId, this.dummy.matrix); blockData.iMesh.instanceMatrix.needsUpdate = true; }
        if (blockData.type !== 'tall_grass') {
            for (const offset of this.offsets) {
                const nx = blockData.x + offset[0], ny = blockData.y + offset[1], nz = blockData.z + offset[2];
                const neighbor = this.worldData.get(this.getBlockKey(nx, ny, nz));
                if (neighbor && !neighbor.isVisible && neighbor.active && !neighbor.isWater && neighbor.type !== 'tall_grass') {
                    neighbor.isVisible = true; 
                    const mat = materials[neighbor.type];
                    const mesh = new THREE.Mesh(this.blockGeom, mat); mesh.position.set(nx, ny, nz); this.scene.add(mesh); neighbor.mesh = mesh; this.placedBlocks.push(mesh);
                }
            }
        }
    }
    placeNewBlock(x, y, z, type) {
        const key = this.getBlockKey(x, y, z); 
        const mat = materials[type];
        const mesh = new THREE.Mesh(this.blockGeom, mat); mesh.position.set(x, y, z); this.scene.add(mesh);
        this.worldData.set(key, { x, y, z, type, active: true, isVisible: true, mesh: mesh }); this.placedBlocks.push(mesh);
    }
    getIntersectTargets() { return [...Object.values(this.iMeshes), ...this.placedBlocks]; }
}
