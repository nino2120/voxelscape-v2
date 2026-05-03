import * as THREE from 'three';
import { CONFIG, selectableBlocks, typeToId } from './config.js';

export class Interaction {
    constructor(camera, player, world) {
        this.camera = camera;
        this.player = player;
        this.world = world;
        
        this.raycaster = new THREE.Raycaster();
        this.center = new THREE.Vector2(0, 0);

        document.addEventListener('mousedown', this.onMouseDown.bind(this));
    }

    onMouseDown(event) {
        if (!this.player.controls.isLocked) return;

        this.raycaster.setFromCamera(this.center, this.camera);
        
        const targetMeshes = Object.values(this.world.instancedMeshes).filter(m => 
            m !== this.world.instancedMeshes.water && 
            m !== this.world.instancedMeshes.tall_grass
        );
        const intersects = this.raycaster.intersectObjects(targetMeshes);

        if (intersects.length > 0) {
            const hit = intersects[0];
            if (hit.distance > CONFIG.interactionDistance) return; 
            
            const p = hit.point.clone().sub(hit.face.normal.clone().multiplyScalar(0.5));
            const bx = Math.round(p.x), by = Math.round(p.y), bz = Math.round(p.z);

            if (event.button === 0) {
                const idx = this.world.getBlockIndex(bx, by, bz);
                if (idx !== -1 && this.world.worldArray[idx] !== 1 && this.world.worldArray[idx] !== 8 && this.world.worldArray[idx] !== 9) {
                    if (by <= CONFIG.seaLevel) {
                        this.world.worldArray[idx] = 8; 
                    } else {
                        this.world.worldArray[idx] = 0; 
                    }
                    
                    const upIdx = this.world.getBlockIndex(bx, by + 1, bz);
                    if (upIdx !== -1 && this.world.worldArray[upIdx] === 9) {
                        this.world.worldArray[upIdx] = 0;
                    }
                    
                    this.world.buildMeshes();
                }
            } else if (event.button === 2) {
                const nx = bx + Math.round(hit.face.normal.x);
                const ny = by + Math.round(hit.face.normal.y);
                const nz = bz + Math.round(hit.face.normal.z);
                const nIdx = this.world.getBlockIndex(nx, ny, nz);
                
                if (nIdx !== -1 && (this.world.worldArray[nIdx] === 0 || this.world.worldArray[nIdx] === 8 || this.world.worldArray[nIdx] === 9)) {
                    this.world.worldArray[nIdx] = typeToId[selectableBlocks[this.player.selectedBlockIndex]];
                    this.world.buildMeshes();
                }
            }
        }
    }
}
