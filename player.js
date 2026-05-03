import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { CONFIG, selectableBlocks } from './config.js';
import { materials } from './textures.js';

export class Player {
    constructor(camera, scene, domElement, world) {
        this.camera = camera;
        this.scene = scene;
        this.world = world;
        
        this.controls = new PointerLockControls(camera, domElement);
        this.velocity = new THREE.Vector3();
        this.direction = new THREE.Vector3();
        
        this.moveForward = false;
        this.moveBackward = false;
        this.moveLeft = false;
        this.moveRight = false;
        this.isJumping = false; 
        this.canJump = false; 
        this.isSprinting = false; 
        
        this.bobbingTimer = 0;
        this.selectedBlockIndex = 0;

        // ビューモデル
        const boxGeo = new THREE.BoxGeometry(1, 1, 1);
        this.handMesh = new THREE.Mesh(boxGeo, materials.dirt);
        this.handMesh.position.set(0.7, -0.7, -1.4); 
        this.handMesh.rotation.set(0.1, -0.6, 0.1);
        this.handMesh.scale.set(0.3, 0.3, 0.3);      
        this.camera.add(this.handMesh);
        
        this.initInputs();
        this.updateToolbar();
    }

    initInputs() {
        document.addEventListener('keydown', (event) => {
            switch (event.code) {
                case 'KeyW': this.moveForward = true; break;
                case 'KeyA': this.moveLeft = true; break;
                case 'KeyS': this.moveBackward = true; break;
                case 'KeyD': this.moveRight = true; break;
                case 'Space': this.isJumping = true; break; 
                case 'ShiftLeft': this.isSprinting = true; break;
            }
            if (event.key >= '1' && event.key <= '6') {
                this.selectedBlockIndex = parseInt(event.key) - 1;
                this.updateToolbar();
            }
        });

        document.addEventListener('keyup', (event) => {
            switch (event.code) {
                case 'KeyW': this.moveForward = false; break;
                case 'KeyA': this.moveLeft = false; break;
                case 'KeyS': this.moveBackward = false; break;
                case 'KeyD': this.moveRight = false; break;
                case 'Space': this.isJumping = false; break;
                case 'ShiftLeft': this.isSprinting = false; break;
            }
        });
    }

    updateToolbar() {
        for (let i = 1; i <= 6; i++) {
            const el = document.getElementById('slot_' + i);
            if (el) el.classList.remove('active');
        }
        const activeEl = document.getElementById('slot_' + (this.selectedBlockIndex + 1));
        if (activeEl) activeEl.classList.add('active');
        this.handMesh.material = materials[selectableBlocks[this.selectedBlockIndex]];
    }

    update(delta) {
        if (!this.controls.isLocked) return;

        const px = Math.round(this.controls.getObject().position.x);
        const pz = Math.round(this.controls.getObject().position.z);
        const pyHead = Math.round(this.controls.getObject().position.y);
        const pyFoot = Math.round(this.controls.getObject().position.y - CONFIG.playerEyeLevel);
        
        const headIdx = this.world.getBlockIndex(px, pyHead, pz);
        const footIdx = this.world.getBlockIndex(px, pyFoot, pz);
        const inWater = (headIdx !== -1 && this.world.worldArray[headIdx] === 8) || (footIdx !== -1 && this.world.worldArray[footIdx] === 8);

        this.velocity.x -= this.velocity.x * (inWater ? CONFIG.frictionWater : CONFIG.friction) * delta;
        this.velocity.z -= this.velocity.z * (inWater ? CONFIG.frictionWater : CONFIG.friction) * delta;
        
        if (inWater) {
            this.scene.fog.color.setHex(CONFIG.colorUnderwater);
            this.scene.fog.near = CONFIG.fogNearWater;
            this.scene.fog.far = CONFIG.fogFarWater;
            this.scene.background.setHex(CONFIG.colorUnderwater);
            
            this.velocity.y -= CONFIG.gravity * CONFIG.gravityWaterScale * delta; 
            if (this.isJumping) {
                this.velocity.y += CONFIG.playerJumpWater * delta;
                if (this.velocity.y > 3.0) this.velocity.y = 3.0;
            }
        } else {
            this.scene.fog.color.setHex(CONFIG.colorSky);
            this.scene.fog.near = CONFIG.fogNear;
            this.scene.fog.far = CONFIG.fogFar;
            this.scene.background.setHex(CONFIG.colorSky);
            
            this.velocity.y -= CONFIG.gravity * 3.0 * delta; 
            if (this.isJumping && this.canJump) {
                this.velocity.y = CONFIG.playerJumpForce;
                this.canJump = false;
            }
        }

        this.direction.z = Number(this.moveForward) - Number(this.moveBackward);
        this.direction.x = Number(this.moveRight) - Number(this.moveLeft);
        this.direction.normalize();

        const baseSpeed = inWater ? CONFIG.playerSpeedWater : CONFIG.playerSpeedWalk;
        const currentSpeed = this.isSprinting && !inWater ? baseSpeed * 1.5 : baseSpeed;

        if (this.moveForward || this.moveBackward) this.velocity.z -= this.direction.z * currentSpeed * delta;
        if (this.moveLeft || this.moveRight) this.velocity.x -= this.direction.x * currentSpeed * delta;

        const isMoving = (this.moveForward || this.moveBackward || this.moveLeft || this.moveRight);
        if (isMoving && this.canJump && !inWater) {
            this.bobbingTimer += delta * (this.isSprinting ? 15 : 10);
        } else {
            this.bobbingTimer += (0 - this.bobbingTimer) * 10 * delta;
            if (Math.abs(this.bobbingTimer) < 0.01) this.bobbingTimer = 0;
        }
        
        this.handMesh.position.y = -0.7 + Math.sin(this.bobbingTimer) * 0.05;
        this.handMesh.position.x = 0.7 + Math.cos(this.bobbingTimer * 0.5) * 0.05;

        const targetFov = this.isSprinting && isMoving && !inWater ? CONFIG.fovSprint : CONFIG.fovNormal;
        if (Math.abs(this.camera.fov - targetFov) > 0.1) {
            this.camera.fov += (targetFov - this.camera.fov) * 0.1;
            this.camera.updateProjectionMatrix();
        }

        const oldX = this.controls.getObject().position.x;
        const oldZ = this.controls.getObject().position.z;
        const currentFootY = this.controls.getObject().position.y - CONFIG.playerEyeLevel;

        this.controls.moveRight(-this.velocity.x * delta);
        this.controls.moveForward(-this.velocity.z * delta);

        const actualMoveX = this.controls.getObject().position.x - oldX;
        const actualMoveZ = this.controls.getObject().position.z - oldZ;
        let moveDirX = 0, moveDirZ = 0;
        const len = Math.sqrt(actualMoveX * actualMoveX + actualMoveZ * actualMoveZ);
        if (len > 0.001) {
            moveDirX = actualMoveX / len;
            moveDirZ = actualMoveZ / len;
        }

        const checkPx = Math.round(this.controls.getObject().position.x + moveDirX * 0.3);
        const checkPz = Math.round(this.controls.getObject().position.z + moveDirZ * 0.3);
        const targetGroundY = this.world.getHighestBlockY(checkPx, checkPz);

        if (targetGroundY > currentFootY + 1.2) {
            this.controls.getObject().position.x = oldX;
            this.controls.getObject().position.z = oldZ;
            this.velocity.x = 0;
            this.velocity.z = 0;
        }

        this.controls.getObject().position.y += (this.velocity.y * delta);

        const finalPx = Math.round(this.controls.getObject().position.x + moveDirX * 0.3);
        const finalPz = Math.round(this.controls.getObject().position.z + moveDirZ * 0.3);
        const finalGroundY = this.world.getHighestBlockY(finalPx, finalPz);

        const minHeight = finalGroundY + CONFIG.playerEyeLevel;

        if (this.controls.getObject().position.y < minHeight) {
            const diff = minHeight - this.controls.getObject().position.y;
            if (diff > 0.01 && diff <= 1.2) {
                this.controls.getObject().position.y += diff * 0.3;
            } else {
                this.controls.getObject().position.y = minHeight;
            }
            this.velocity.y = 0;
            this.canJump = true;
        } else {
            this.canJump = false;
        }
    }
}
