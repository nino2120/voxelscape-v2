import * as THREE from 'three';
import { CONFIG, halfSize, blockTypes } from './config.js';
import { materials } from './textures.js';

export class World {
    constructor(scene) {
        this.scene = scene;
        this.worldArray = new Uint8Array(CONFIG.mapSize * CONFIG.ySize * CONFIG.mapSize);
        
        this.boxGeo = new THREE.BoxGeometry(1, 1, 1);
        this.planeGeo = new THREE.PlaneGeometry(1, 1);
        
        this.planeOffsets = [
            { pos: [0.5, 0, 0], rot: [0, Math.PI / 2, 0] },
            { pos: [-0.5, 0, 0], rot: [0, -Math.PI / 2, 0] },
            { pos: [0, 0.5, 0], rot: [-Math.PI / 2, 0, 0] },
            { pos: [0, -0.5, 0], rot: [Math.PI / 2, 0, 0] },
            { pos: [0, 0, 0.5], rot: [0, 0, 0] },
            { pos: [0, 0, -0.5], rot: [0, Math.PI, 0] }
        ];

        this.instancedMeshes = {
            grass: new THREE.InstancedMesh(this.boxGeo, materials.grass, CONFIG.maxInstances.grass),
            dirt: new THREE.InstancedMesh(this.boxGeo, materials.dirt, CONFIG.maxInstances.dirt),
            stone: new THREE.InstancedMesh(this.boxGeo, materials.stone, CONFIG.maxInstances.stone),
            bedrock: new THREE.InstancedMesh(this.boxGeo, materials.bedrock, CONFIG.maxInstances.bedrock),
            sand: new THREE.InstancedMesh(this.boxGeo, materials.sand, CONFIG.maxInstances.sand),
            wood: new THREE.InstancedMesh(this.boxGeo, materials.wood, CONFIG.maxInstances.wood),
            leaf: new THREE.InstancedMesh(this.boxGeo, materials.leaf, CONFIG.maxInstances.leaf),
            water: new THREE.InstancedMesh(this.planeGeo, materials.water, CONFIG.maxInstances.water),
            tall_grass: new THREE.InstancedMesh(this.planeGeo, materials.tall_grass, CONFIG.maxInstances.tall_grass)
        };

        Object.values(this.instancedMeshes).forEach(m => this.scene.add(m));

        this.dummy = new THREE.Object3D();
        this.neighborOffsets = [[1,0,0], [-1,0,0], [0,1,0], [0,-1,0], [0,0,1], [0,0,-1]];
        this.fixedSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), CONFIG.mapSize);

        this.initNoise();
    }

    initNoise() {
        this.globalSeed = Math.random() * 10000;
        const permutation = [];
        for (let i = 0; i < 256; i++) permutation.push(i);
        for (let i = 255; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [permutation[i], permutation[j]] = [permutation[j], permutation[i]];
        }
        this.p = new Array(512);
        for (let i = 0; i < 256; i++) this.p[i] = this.p[i + 256] = permutation[i];
    }

    fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
    lerp(t, a, b) { return a + t * (b - a); }
    grad(hash, x, y) {
        const h = hash & 15;
        const u = h < 8 ? x : y;
        const v = h < 4 ? y : h === 12 || h === 14 ? x : 0;
        return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
    }
    noise(x, y) {
        const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
        x -= Math.floor(x); y -= Math.floor(y);
        const u = this.fade(x), v = this.fade(y);
        const A = this.p[X] + Y, B = this.p[X + 1] + Y;
        return this.lerp(v, this.lerp(u, this.grad(this.p[A], x, y), this.grad(this.p[B], x - 1, y)),
                       this.lerp(u, this.grad(this.p[A + 1], x, y - 1), this.grad(this.p[B + 1], x - 1, y - 1)));
    }

    seededRandom(x, z, offset) {
        let n = Math.sin(x * 12.9898 + z * 78.233 + offset + this.globalSeed) * 43758.5453123;
        return n - Math.floor(n);
    }

    getBlockIndex(x, y, z) {
        if (x < -halfSize || x >= halfSize || y < CONFIG.bedrockLevel || y >= CONFIG.bedrockLevel + CONFIG.ySize || z < -halfSize || z >= halfSize) return -1;
        return (x + halfSize) + (y - CONFIG.bedrockLevel) * CONFIG.mapSize + (z + halfSize) * CONFIG.mapSize * CONFIG.ySize;
    }

    getHighestBlockY(x, z) {
        for (let y = CONFIG.bedrockLevel + CONFIG.ySize - 1; y >= CONFIG.bedrockLevel; y--) {
            const idx = this.getBlockIndex(x, y, z);
            if (idx !== -1) {
                const typeId = this.worldArray[idx];
                if (typeId !== 0 && typeId !== 8 && typeId !== 9) return y;
            }
        }
        return CONFIG.bedrockLevel;
    }

    generate() {
        for (let x = -halfSize; x < halfSize; x++) {
            for (let z = -halfSize; z < halfSize; z++) {
                // 1. バイオーム決定用ノイズ（低周波の大きな周期）
                let biomeNoise = this.noise(x * 0.005, z * 0.005);
                biomeNoise = (biomeNoise + 1) / 2; // 0.0 ~ 1.0

                // 地形の起伏用ノイズ
                let terrainNoise = this.noise(x * 0.02, z * 0.02);
                terrainNoise = (terrainNoise + 1) / 2; // 0.0 ~ 1.0
                let detailNoise = this.noise(x * 0.08, z * 0.08);

                // 2. バイオームのブレンドウェイト計算
                // 0.6未満は完全に平原、0.6〜0.7でなだらかに山へ遷移、0.7以上は山岳
                let mountainWeight = 0;
                if (biomeNoise >= 0.7) {
                    mountainWeight = 1.0;
                } else if (biomeNoise > 0.6) {
                    let t = (biomeNoise - 0.6) / 0.1;
                    mountainWeight = t * t * (3 - 2 * t); // スムーズな補完 (Smoothstep)
                }

                // --- 平原エリアの高さ計算 ---
                // のどかな平地 (海面 + 1〜3程度)
                let plainElevation = CONFIG.seaLevel + 1 + terrainNoise * 2 + detailNoise * 0.5;
                
                // 平原に自然な水たまり・池を作る
                let lakeNoise = this.noise(x * 0.02, z * 0.02 + 100);
                if (lakeNoise < -0.3) {
                    plainElevation = CONFIG.seaLevel - 3 + (lakeNoise + 1) * 2; // 海面下へ下げる
                }

                // --- 山岳エリアの高さ計算 ---
                // 振幅を跳ね上げ、急峻な崖や峰を作る (海面 + 15以上)
                let mountainElevation = CONFIG.seaLevel + 5 + Math.pow(terrainNoise, 2) * 35 + detailNoise * 3;

                // 線形補間による高さの合成
                let baseElevation = plainElevation * (1 - mountainWeight) + mountainElevation * mountainWeight;
                
                // 整数グリッドに固定
                const surfaceY = Math.floor(baseElevation);

                // 3. 垂直方向のブロック塗り分け（再徹底）
                for (let y = CONFIG.bedrockLevel; y <= surfaceY; y++) {
                    let typeId = 2; // 基本は石

                    if (y === CONFIG.bedrockLevel) {
                        typeId = 1; // 岩盤
                    } else if (y === surfaceY) {
                        // 表面
                        if (surfaceY >= 12) {
                            typeId = 2; // y=12以上の頂上付近は石が露出
                        } else if (surfaceY <= CONFIG.seaLevel) {
                            typeId = 5; // 水中の底や海岸は砂
                        } else {
                            typeId = 4; // 平原の表面は必ず草
                        }
                    } else if (y >= surfaceY - 3) {
                        // 表面の下3マス
                        if (surfaceY >= 12) {
                            typeId = 2; // 頂上付近は下も石
                        } else if (surfaceY <= CONFIG.seaLevel) {
                            typeId = 5; // 水底の下は砂
                        } else {
                            typeId = 3; // 平原の下は土
                        }
                    }

                    this.worldArray[this.getBlockIndex(x, y, z)] = typeId;
                }

                // 水たまり・海の生成
                if (surfaceY < CONFIG.seaLevel) {
                    for (let y = surfaceY + 1; y <= CONFIG.seaLevel; y++) {
                        this.worldArray[this.getBlockIndex(x, y, z)] = 8; // water
                    }
                }

                // 植生（木・草）の配置
                // 頂上付近(石)や水中には生やさない
                if (surfaceY > CONFIG.seaLevel && surfaceY < 12) {
                    const blockBelowIdx = this.getBlockIndex(x, surfaceY, z);
                    if (blockBelowIdx !== -1 && this.worldArray[blockBelowIdx] === 4) { // 草ブロックの上にのみ
                        const treeRand = this.seededRandom(x, z, 0);
                        const grassRand = this.seededRandom(x, z, 1);
                        let hasTree = false;

                        if (treeRand < 0.20) {
                            hasTree = true;
                            const treeHeight = Math.floor(this.seededRandom(x, z, 2) * 2) + 4;
                            for (let ty = 1; ty <= treeHeight; ty++) {
                                this.worldArray[this.getBlockIndex(x, surfaceY + ty, z)] = 6; // wood
                            }
                            const topY = surfaceY + treeHeight;
                            for (let lx = -2; lx <= 2; lx++) {
                                for (let ly = -1; ly <= 2; ly++) {
                                    for (let lz = -2; lz <= 2; lz++) {
                                        if (Math.abs(lx) + Math.abs(ly) + Math.abs(lz) > 3) continue;
                                        const leafIdx = this.getBlockIndex(x + lx, topY + ly, z + lz);
                                        if (leafIdx !== -1 && this.worldArray[leafIdx] === 0) {
                                            this.worldArray[leafIdx] = 7; // leaf
                                        }
                                    }
                                }
                            }
                        }

                        if (!hasTree) {
                            const grassNoise = this.noise(x * 0.08, z * 0.08); 
                            if (grassNoise > 0.0 && grassRand < 0.4) {
                                const tgIdx = this.getBlockIndex(x, surfaceY + 1, z);
                                if (tgIdx !== -1 && this.worldArray[tgIdx] === 0) {
                                    this.worldArray[tgIdx] = 9; // tall_grass
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    buildMeshes() {
        Object.values(this.instancedMeshes).forEach(m => m.count = 0);

        for (let x = -halfSize; x < halfSize; x++) {
            for (let y = CONFIG.bedrockLevel; y < CONFIG.bedrockLevel + CONFIG.ySize; y++) {
                for (let z = -halfSize; z < halfSize; z++) {
                    const idx = this.getBlockIndex(x, y, z);
                    const typeId = this.worldArray[idx];
                    if (typeId === 0) continue; 

                    if (typeId === 8) { // water
                        for (let i = 0; i < 6; i++) {
                            const offset = this.neighborOffsets[i];
                            const nIdx = this.getBlockIndex(x + offset[0], y + offset[1], z + offset[2]);
                            const nTypeId = nIdx === -1 ? 0 : this.worldArray[nIdx];
                            
                            if (nTypeId === 0 || nTypeId === 9) { 
                                const pOffset = this.planeOffsets[i];
                                this.dummy.position.set(x + pOffset.pos[0], y + pOffset.pos[1], z + pOffset.pos[2]);
                                this.dummy.rotation.set(pOffset.rot[0], pOffset.rot[1], pOffset.rot[2]);
                                this.dummy.updateMatrix();
                                const iMesh = this.instancedMeshes.water;
                                if (iMesh.count < iMesh.instanceMatrix.count) iMesh.setMatrixAt(iMesh.count++, this.dummy.matrix);
                            }
                        }
                    } else if (typeId === 9) { // tall_grass
                        const iMesh = this.instancedMeshes.tall_grass;
                        this.dummy.position.set(x, y, z);
                        
                        this.dummy.rotation.set(0, Math.PI / 4, 0);
                        this.dummy.updateMatrix();
                        if (iMesh.count < iMesh.instanceMatrix.count) iMesh.setMatrixAt(iMesh.count++, this.dummy.matrix);
                        
                        this.dummy.rotation.set(0, -Math.PI / 4, 0);
                        this.dummy.updateMatrix();
                        if (iMesh.count < iMesh.instanceMatrix.count) iMesh.setMatrixAt(iMesh.count++, this.dummy.matrix);

                    } else {
                        let isExposed = false;
                        for (let i = 0; i < 6; i++) {
                            const offset = this.neighborOffsets[i];
                            const nIdx = this.getBlockIndex(x + offset[0], y + offset[1], z + offset[2]);
                            const nTypeId = nIdx === -1 ? 0 : this.worldArray[nIdx];
                            
                            if (nTypeId === 0 || nTypeId === 8 || nTypeId === 9) {
                                isExposed = true; 
                                break;
                            }
                        }

                        if (isExposed) {
                            const typeName = blockTypes[typeId];
                            const iMesh = this.instancedMeshes[typeName];
                            if (iMesh.count < iMesh.instanceMatrix.count) {
                                this.dummy.position.set(x, y, z);
                                this.dummy.rotation.set(0, 0, 0); 
                                this.dummy.updateMatrix();
                                iMesh.setMatrixAt(iMesh.count++, this.dummy.matrix);
                            }
                        }
                    }
                }
            }
        }
        Object.values(this.instancedMeshes).forEach(m => {
            m.instanceMatrix.needsUpdate = true;
            m.boundingSphere = this.fixedSphere; 
        });
    }
}
