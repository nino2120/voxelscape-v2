import * as THREE from 'three';
import { CONFIG } from './config.js';

export class Mob {
    constructor(scene, world, x, z) {
        this.scene = scene; this.world = world; this.group = new THREE.Group();
        const bG = new THREE.BoxGeometry(0.8,0.7,1.2), bM = new THREE.MeshLambertMaterial({ color:0xffffff, emissive:0x222222 }); this.body = new THREE.Mesh(bG, bM); this.body.position.y = 0.75; this.group.add(this.body);
        const hG = new THREE.BoxGeometry(0.5,0.5,0.5), hM = new THREE.MeshLambertMaterial({ color:0xfffaf0 }); this.head = new THREE.Mesh(hG, hM); this.head.position.set(0,0.85,0.75); this.group.add(this.head);
        const eG = new THREE.BoxGeometry(0.1,0.1,0.05), eM = new THREE.MeshBasicMaterial({ color:0x000000 }); [0.15,-0.15].forEach(ox => { const e = new THREE.Mesh(eG,eM); e.position.set(ox,0.05,0.25); this.head.add(e); });
        this.legs = []; const lG = new THREE.BoxGeometry(0.18,0.4,0.18), lM = new THREE.MeshLambertMaterial({ color:0xddddcc });
        for(let i=0; i<4; i++){ const l = new THREE.Mesh(lG,lM); l.geometry = lG.clone().translate(0,-0.2,0); l.position.set(i<2?0.22:-0.22, 0.4, i%2===0?0.4:-0.4); this.group.add(l); this.legs.push(l); }
        this.group.position.set(x, world.getRealHeight(x,z), z); scene.add(this.group); this.velocity = new THREE.Vector3(); this.rotation = Math.random()*Math.PI*2; this.wanderTimer = 0; this.walkTime = 0;
        this.hp = CONFIG.mobs.hp; this.dead = false; this.hitFlashTimer = 0; this.attackTimer = 0;
    }
    update(delta, dayTime) {
        const c = CONFIG.mobs;
        this.wanderTimer -= delta;
        if (this.wanderTimer <= 0) { this.rotation = Math.random() * Math.PI * 2; this.wanderTimer = 2 + Math.random() * 3; }
        const prevX = this.group.position.x, prevZ = this.group.position.z;
        this.group.position.x += Math.sin(this.rotation) * c.speed * delta + this.velocity.x * delta;
        this.group.position.z += Math.cos(this.rotation) * c.speed * delta + this.velocity.z * delta;
        this.velocity.multiplyScalar(0.9);
        const gy = this.world.getRealHeight(this.group.position.x, this.group.position.z);
        if (gy > this.group.position.y + 1.2 || gy <= CONFIG.world.waterLevel) {
            this.group.position.x = prevX; this.group.position.z = prevZ; this.rotation += Math.PI;
        } else { this.group.position.y = gy + 0.2; }
        this.group.rotation.y = this.rotation;
        this.body.position.y = 0.75; this.head.position.y = 0.85; this.head.rotation.x = 0;
        if (Math.abs(this.velocity.x) > 0.1 || c.speed > 0) {
            this.walkTime += delta * 12;
            this.legs.forEach((l, i) => l.rotation.x = Math.sin(this.walkTime) * 0.6 * ((i === 0 || i === 3) ? 1 : -1));
            const bob = Math.abs(Math.sin(this.walkTime)) * 0.08;
            this.body.position.y = 0.75 + bob; this.head.position.y = 0.85 + bob;
        }
    }
    applyKnockback(pos) { const d = new THREE.Vector3().subVectors(this.group.position, pos).normalize(); this.velocity.add(d.multiplyScalar(CONFIG.mobs.knockbackForce)); this.velocity.y = 5.0; }
    takeDamage(amount) {
        this.hp -= amount;
        const red = new THREE.Color(0xff0000);
        [this.body, this.head, ...this.legs].forEach(m => { m.material.color.copy(red); m.material.emissive.set(0xff0000); });
        this.hitFlashTimer = CONFIG.mobs.hitFlashTime;
        if (this.hp <= 0) { this.dead = true; }
    }
    updateCombat(delta, playerPos) {
        if (this.hitFlashTimer > 0) {
            this.hitFlashTimer -= delta;
            if (this.hitFlashTimer <= 0) {
                this.body.material.color.set(0xffffff); this.body.material.emissive.set(0x222222);
                this.head.material.color.set(0xfffaf0); this.head.material.emissive.set(0x000000);
                this.legs.forEach(l => { l.material.color.set(0xddddcc); l.material.emissive.set(0x000000); });
            }
        }
        this.attackTimer = (this.attackTimer || 0) - delta;
        const dist = this.group.position.distanceTo(playerPos);
        if (dist < CONFIG.mobs.attackRange && this.attackTimer <= 0) { this.attackTimer = CONFIG.mobs.attackCooldown; return true; }
        return false;
    }
}

export class ParticleSystem {
    constructor(scene) { this.scene = scene; this.particles = []; this.geom = new THREE.BoxGeometry(CONFIG.effects.particleSize, CONFIG.effects.particleSize, CONFIG.effects.particleSize); }
    emit(pos, color) { for(let i=0; i<CONFIG.effects.particleCount; i++){ const m = new THREE.Mesh(this.geom, new THREE.MeshLambertMaterial({ color })); m.position.copy(pos); this.particles.push({ mesh:m, velocity:new THREE.Vector3((Math.random()-0.5)*5, Math.random()*5+2, (Math.random()-0.5)*5), life:CONFIG.effects.particleLife }); this.scene.add(m); } }
    update(delta) { for(let i=this.particles.length-1; i>=0; i--){ const p = this.particles[i]; p.life -= delta; if(p.life<=0){ this.scene.remove(p.mesh); this.particles.splice(i,1); continue; } p.velocity.y -= CONFIG.player.gravity*delta*2; p.mesh.position.addScaledVector(p.velocity, delta); p.mesh.scale.setScalar(p.life/CONFIG.effects.particleLife); } }
}
