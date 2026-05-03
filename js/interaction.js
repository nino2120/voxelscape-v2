import * as THREE from 'three';
import { CONFIG } from './config.js';
import { audio } from './audio.js';

export class Interaction {
    constructor(camera, scene, world, player, mobs, particles) {
        this.camera = camera; this.scene = scene; this.world = world; this.player = player; this.mobs = mobs; this.particles = particles; this.raycaster = new THREE.Raycaster(); this.raycaster.far = 8;
        this.breakingBlock = null; this.breakProgress = 0; this.isMouseDown = false; this.lastButton = -1;
        this.breakOverlay = new THREE.Mesh(new THREE.BoxGeometry(1.01,1.01,1.01), new THREE.MeshBasicMaterial({ color:0, wireframe:true, transparent:true, opacity:0 })); this.scene.add(this.breakOverlay);
        document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('mousedown', e => { this.isMouseDown=true; this.lastButton=e.button; this.onMouseDown(e); });
        document.addEventListener('mouseup', () => { this.isMouseDown=false; this.breakingBlock=null; this.breakOverlay.visible=false; });
    }
    update(delta) {
        if(this.isMouseDown && this.lastButton===0 && !this.player.isDead){
            this.raycaster.setFromCamera({x:0,y:0}, this.camera); const hits = this.raycaster.intersectObjects(this.world.getIntersectTargets(), false);
            if(hits.length > 0){
                const h = hits[0]; const pos = new THREE.Vector3(); if(h.object.isInstancedMesh){ const m = new THREE.Matrix4(); h.object.getMatrixAt(h.instanceId, m); pos.setFromMatrixPosition(m); } else pos.copy(h.object.position);
                const bx = Math.round(pos.x), by = Math.round(pos.y), bz = Math.round(pos.z), key = this.world.getBlockKey(bx,by,bz), bd = this.world.worldData.get(key);
                if(bd && bd.type!=='bedrock'){
                    if(this.breakingBlock!==key){ this.breakingBlock=key; this.breakProgress=0; this.breakOverlay.visible=true; this.breakOverlay.position.set(bx,by,bz); }
                    this.breakProgress += delta; this.breakOverlay.material.opacity = (this.breakProgress/CONFIG.effects.breakTime)*0.8; this.player.swing();
                    if(this.breakProgress >= CONFIG.effects.breakTime){ this.particles.emit(new THREE.Vector3(bx,by,bz), 0x888888); this.world.removeBlock(key, !h.object.isInstancedMesh); audio.play(true); this.breakingBlock=null; this.breakOverlay.visible=false; }
                }
            } else { this.breakingBlock=null; this.breakOverlay.visible=false; }
        }
    }
    onMouseDown(e) {
        if(!this.player.controls.isLocked || this.player.isDead) return; this.raycaster.setFromCamera({x:0,y:0}, this.camera);
        if(e.button===2){
            const hits = this.raycaster.intersectObjects(this.world.getIntersectTargets(), false);
            if(hits.length > 0){
                const h = hits[0], n = h.face.normal, pos = new THREE.Vector3(); if(h.object.isInstancedMesh){ const m = new THREE.Matrix4(); h.object.getMatrixAt(h.instanceId, m); pos.setFromMatrixPosition(m); } else pos.copy(h.object.position);
                const px = Math.round(pos.x+n.x), py = Math.round(pos.y+n.y), pz = Math.round(pos.z+n.z), k = this.world.getBlockKey(px,py,pz);
                if(!this.world.worldData.has(k)){ this.world.placeNewBlock(px,py,pz, this.player.inventory[this.player.selectedSlot]); audio.play(false); this.player.swing(); }
            }
        } else if(e.button===0){
            const hits = this.raycaster.intersectObjects(this.mobs.map(m=>m.group), true);
            if(hits.length > 0){
                let o = hits[0].object; while(o && !this.mobs.find(m=>m.group===o)) o=o.parent;
                if(o){ const mob = this.mobs.find(m=>m.group===o); mob.applyKnockback(this.player.controls.getObject().position); mob.takeDamage(CONFIG.mobs.playerAttackPower); this.player.swing(); this.player.startScreenShake(0.08, 0.15); }
            } else { this.player.swing(); }
        }
    }
}
