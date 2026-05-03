import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { CONFIG } from './config.js';
import { materials, blockIcons } from './textures.js';

export class Player {
    constructor(camera, scene, domElement, world) {
        this.camera = camera; this.scene = scene; this.world = world; this.controls = new PointerLockControls(camera, domElement); this.scene.add(this.controls.getObject());
        this.velocity = new THREE.Vector3(); this.direction = new THREE.Vector3(); this.moveForward = false; this.moveBackward = false; this.moveLeft = false; this.moveRight = false; this.canJump = false; this.isSprinting = false; this.inWater = false;
        const s = CONFIG.survival; this.hp = s.maxHp; this.oxygen = s.oxygenMax; this.isDead = false; this.maxFallY = 0; this.drownTimer = 0; this.selectedSlot = 0; this.inventory = CONFIG.inventory.slots;
        this.bobbingTime = 0; this.swingTime = 0; this.isSwinging = false;
        this.shakeTime = 0; this.shakeIntensity = 0; this.shakeDuration = 0; 
        this.setupViewModel(); this.setupInputs(); this.updateUI(); this.updateInventoryUI();
    }
    swing() { if (this.isSwinging) return; this.isSwinging = true; this.swingTime = 0; }
    startScreenShake(intensity, duration) { this.shakeIntensity = intensity; this.shakeDuration = duration; this.shakeTime = duration; }
    updateInventoryUI() {
        const slots = document.querySelectorAll('.slot');
        slots.forEach((slot, index) => {
            slot.classList.toggle('active', index === this.selectedSlot); const type = this.inventory[index];
            if (slot.dataset.type !== type) { slot.dataset.type = type; if (blockIcons[type]) slot.innerHTML = `<img src="${blockIcons[type]}" class="slot-icon">`; else slot.innerHTML = `<span style="font-size:10px; color:#fff;">${type}</span>`; }
        });
    }
    updateViewModelMaterial() { const type = this.inventory[this.selectedSlot]; this.viewModel.material = materials[type]; }
    updateUI() {
        const heartsContainer = document.getElementById('hearts'); if (!heartsContainer) return; heartsContainer.innerHTML = '';
        for (let i = 0; i < 10; i++) { const heart = document.createElement('div'); heart.className = 'heart'; if (i * 2 >= this.hp) heart.classList.add('empty'); heartsContainer.appendChild(heart); }
    }
    takeDamage(amount) { if (this.isDead) return; this.hp = Math.max(0, this.hp - amount); this.updateUI(); if (this.hp <= 0) this.die(); }
    die() {
        this.isDead = true; document.getElementById('death-screen').style.display = 'flex'; let timeLeft = 3; const timerEl = document.getElementById('respawn-timer');
        const interval = setInterval(() => { timeLeft--; timerEl.innerText = timeLeft; if (timeLeft <= 0) { clearInterval(interval); this.respawn(); } }, 1000);
    }
    respawn() { this.isDead = false; this.hp = CONFIG.survival.maxHp; this.oxygen = CONFIG.survival.oxygenMax; document.getElementById('death-screen').style.display = 'none'; this.setSpawnPosition(); this.updateUI(); this.velocity.set(0, 0, 0); }
    setupViewModel() { const geom = new THREE.BoxGeometry(0.3, 0.3, 0.3); this.viewModel = new THREE.Mesh(geom, materials.dirt); this.viewModel.position.set(0.4, -0.3, -0.6); this.viewModel.rotation.set(Math.PI / 8, -Math.PI / 6, 0); this.camera.add(this.viewModel); }
    setupInputs() {
        const kd = (e) => { switch(e.code){ case 'KeyW': this.moveForward = true; break; case 'KeyA': this.moveLeft = true; break; case 'KeyS': this.moveBackward = true; break; case 'KeyD': this.moveRight = true; break; case 'Space': if(this.inWater) this.velocity.y = CONFIG.player.waterJump; else if(this.canJump){ this.velocity.y += CONFIG.player.jumpVelocity; this.canJump = false; } break; case 'ShiftLeft': this.isSprinting = true; break; } };
        const ku = (e) => { switch(e.code){ case 'KeyW': this.moveForward = false; break; case 'KeyA': this.moveLeft = false; break; case 'KeyS': this.moveBackward = false; break; case 'KeyD': this.moveRight = false; break; case 'ShiftLeft': this.isSprinting = false; break; } };
        const wh = (e) => { if(!this.controls.isLocked) return; if(e.deltaY > 0) this.selectedSlot = (this.selectedSlot + 1) % 9; else this.selectedSlot = (this.selectedSlot + 8) % 9; this.updateInventoryUI(); this.updateViewModelMaterial(); };
        const kdn = (e) => { if(!this.controls.isLocked) return; if(e.code.startsWith('Digit')){ const num = parseInt(e.code.replace('Digit', '')) - 1; if(num >= 0 && num < 9){ this.selectedSlot = num; this.updateInventoryUI(); this.updateViewModelMaterial(); } } };
        document.addEventListener('keydown', kd); document.addEventListener('keyup', ku); document.addEventListener('wheel', wh); document.addEventListener('keydown', kdn);
    }
    setSpawnPosition() {
        let found = false; const cS = CONFIG.spawn; const waterL = CONFIG.world.waterLevel;
        for (let r = 0; r < cS.searchLimit; r++) { 
            for (let dx = -r; dx <= r; dx++) { 
                for (let dz = -r; dz <= r; dz++) {
                    if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue; 
                    const info = this.world.getGroundHeight(dx, dz);
                    const gy = info.h;
                    if (gy <= waterL + 1 || gy < cS.minHeight || gy > cS.maxHeight) continue;
                    const b = this.world.worldData.get(this.world.getBlockKey(dx, Math.floor(gy), dz)); 
                    if (b && cS.preferredBlocks.includes(b.type)) {
                        let flat = true; 
                        for (let ox = -cS.flatRadius; ox <= cS.flatRadius; ox++) {
                            for (let oz = -cS.flatRadius; oz <= cS.flatRadius; oz++) {
                                if (this.world.getGroundHeight(dx+ox, dz+oz).h !== gy) { flat = false; break; }
                            }
                            if (!flat) break;
                        }
                        if (flat) { this.controls.getObject().position.set(dx, gy + 2, dz); found = true; break; }
                    }
                } if (found) break; 
            } if (found) break; 
        }
        if (!found) { const info0 = this.world.getGroundHeight(0,0); this.controls.getObject().position.set(0, Math.max(waterL + 2, info0.h + 2), 0); }
    }
    update(delta) {
        if (!this.controls.isLocked) return;
        const obj = this.controls.getObject();
        document.getElementById('debug-info').innerText = `X: ${Math.floor(obj.position.x)}, Y: ${Math.floor(obj.position.y)}, Z: ${Math.floor(obj.position.z)}`;
        if (this.isDead) return;
        const playerKey = this.world.getBlockKey(Math.round(obj.position.x), Math.floor(obj.position.y - 0.5), Math.round(obj.position.z));
        const pb = this.world.worldData.get(playerKey);
        this.inWater = pb && pb.isWater;
        if (this.inWater && obj.position.y < CONFIG.world.waterLevel + 0.5) {
            this.oxygen -= delta;
            if (this.scene.fog) { this.scene.fog.color.setHex(0x001133); this.scene.fog.near = 0; this.scene.fog.far = 15; }
            if (this.oxygen <= 0) {
                this.drownTimer += delta;
                if (this.drownTimer >= 1.0) { this.takeDamage(CONFIG.survival.drowningDamage); this.drownTimer = 0; }
            }
        } else { this.oxygen = CONFIG.survival.oxygenMax; this.drownTimer = 0; }
        const feetY = Math.floor(obj.position.y - 1.0);
        const magmaKey = this.world.getBlockKey(Math.round(obj.position.x), feetY, Math.round(obj.position.z));
        const magmaBlock = this.world.worldData.get(magmaKey);
        this.onMagma = magmaBlock && magmaBlock.type === 'magma';
        if (this.onMagma) {
            this.magmaTimer = (this.magmaTimer || 0) + delta;
            if (this.magmaTimer >= 0.5) { this.takeDamage(CONFIG.survival.magmaDamage); this.magmaTimer = 0; }
            if (this.scene.fog) { this.scene.fog.color.setHex(0x330000); this.scene.fog.near = 0; this.scene.fog.far = 12; }
        } else { this.magmaTimer = 0; }
        const p = CONFIG.player;
        if (this.inWater) {
            this.velocity.x -= this.velocity.x * 5.0 * delta;
            this.velocity.z -= this.velocity.z * 5.0 * delta;
            this.velocity.y -= CONFIG.player.gravity * 0.2 * delta;
        } else {
            this.velocity.x -= this.velocity.x * 10.0 * delta;
            this.velocity.z -= this.velocity.z * 10.0 * delta;
            this.velocity.y -= CONFIG.player.gravity * p.gravityMultiplier * delta;
        }
        this.direction.z = Number(this.moveForward) - Number(this.moveBackward);
        this.direction.x = Number(this.moveRight) - Number(this.moveLeft);
        this.direction.normalize();
        let sm = this.isSprinting ? p.sprintMultiplier : 1.0;
        if (this.inWater) sm *= p.waterResistance;
        if (this.moveForward || this.moveBackward) this.velocity.z -= this.direction.z * p.walkSpeed * sm * delta;
        if (this.moveLeft || this.moveRight) this.velocity.x -= this.direction.x * p.walkSpeed * sm * delta;
        if (this.isSwinging) {
            this.swingTime += delta * CONFIG.effects.swingSpeed;
            const sa = Math.sin(this.swingTime) * 0.5;
            this.viewModel.rotation.x = Math.PI / 8 + sa;
            this.viewModel.position.z = -0.6 - Math.abs(sa) * 0.2;
            if (this.swingTime > Math.PI) { this.isSwinging = false; this.viewModel.rotation.x = Math.PI / 8; this.viewModel.position.z = -0.6; }
        } else {
            if ((this.moveForward || this.moveBackward || this.moveLeft || this.moveRight) && (this.canJump || this.inWater)) {
                this.bobbingTime += delta * 12 * sm;
                this.viewModel.position.y = -0.3 + Math.sin(this.bobbingTime) * 0.04;
                this.viewModel.position.x = 0.4 + Math.cos(this.bobbingTime * 0.5) * 0.02;
            } else {
                this.viewModel.position.y += (-0.3 - this.viewModel.position.y) * 10 * delta;
                this.viewModel.position.x += (0.4 - this.viewModel.position.x) * 10 * delta;
            }
        }
        const tf = this.isSprinting ? 85 : CONFIG.world.fov;
        if (this.camera.fov !== tf) { this.camera.fov += (tf - this.camera.fov) * 10 * delta; this.camera.updateProjectionMatrix(); }
        const prevX = obj.position.x, prevZ = obj.position.z;
        this.controls.moveRight(-this.velocity.x * delta);
        this.controls.moveForward(-this.velocity.z * delta);
        const footX = obj.position.x;
        const footZ = obj.position.z;
        const currentGroundY = this.world.getRealHeight(footX, footZ);
        if (currentGroundY > obj.position.y - 2 + 1.2) { obj.position.x = prevX; obj.position.z = prevZ; this.velocity.x = 0; this.velocity.z = 0; }
        obj.position.y += (this.velocity.y * delta);
        const minCameraY = currentGroundY + 2;
        if (obj.position.y <= minCameraY) {
            const fd = this.maxFallY - obj.position.y;
            if (fd > CONFIG.survival.fallDamageThreshold) {
                this.takeDamage(Math.floor((fd - CONFIG.survival.fallDamageThreshold) / CONFIG.survival.fallDamageThreshold) + 1);
            }
            this.maxFallY = obj.position.y; this.velocity.y = 0; obj.position.y = minCameraY; this.canJump = true;
        } else { this.canJump = false; if (obj.position.y > this.maxFallY) this.maxFallY = obj.position.y; }
    }
}
