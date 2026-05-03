import * as THREE from 'three';
import { CONFIG } from './config.js';

export class Clouds {
    constructor(scene, mapSize) {
        this.scene = scene; this.mapSize = mapSize; this.clouds = [];
        const c = CONFIG.clouds;
        const canvas = document.createElement('canvas'); canvas.width = 2; canvas.height = 2;
        const ctx = canvas.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 2, 2);
        const texture = new THREE.CanvasTexture(canvas); texture.magFilter = texture.minFilter = THREE.NearestFilter;
        const material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: c.opacity, map: texture, fog: true });
        for (let i = 0; i < c.count; i++) {
            const w = c.sizeMin[0] + Math.random() * (c.sizeMax[0] - c.sizeMin[0]);
            const h = c.sizeMin[1] + Math.random() * (c.sizeMax[1] - c.sizeMin[1]);
            const d = c.sizeMin[2] + Math.random() * (c.sizeMax[2] - c.sizeMin[2]);
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
            mesh.position.set((Math.random() - 0.5) * this.mapSize * 4, c.minY + Math.random() * (c.maxY - c.minY), (Math.random() - 0.5) * this.mapSize * 4);
            this.scene.add(mesh); this.clouds.push(mesh);
        }
    }
    update(delta) {
        const c = CONFIG.clouds; const bound = this.mapSize * 2;
        for (const cloud of this.clouds) {
            cloud.position.z += c.speed * delta * 5;
            if (cloud.position.z > bound) { cloud.position.z = -bound; cloud.position.x = (Math.random() - 0.5) * this.mapSize * 4; }
        }
    }
}

export class EnvironmentManager {
    constructor(scene, dirLight, ambLight, starMat, starObj) {
        this.scene = scene; this.dirLight = dirLight; this.ambLight = ambLight; this.starMat = starMat; this.starObj = starObj;
        this.celestialGroup = new THREE.Group(); this.scene.add(this.celestialGroup);
        this.sunSprite = this._createSun(); this.moonSprite = this._createMoon();
        const sg = new THREE.Group(); sg.position.set(CONFIG.system.celestialRadius, 0, 0); sg.add(this.sunSprite); this.celestialGroup.add(sg);
        const mg = new THREE.Group(); mg.position.set(-CONFIG.system.celestialRadius, 0, 0); mg.add(this.moonSprite); this.celestialGroup.add(mg);
    }
    _createSun() {
        const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const ctx = cv.getContext('2d');
        const g = ctx.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,'rgba(255,255,180,1)'); g.addColorStop(0.2,'rgba(255,230,100,0.8)'); g.addColorStop(1,'rgba(255,150,0,0)');
        ctx.fillStyle = g; ctx.fillRect(0,0,128,128); return new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, fog: false }));
    }
    _createMoon() {
        const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const ctx = cv.getContext('2d');
        const g = ctx.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,'rgba(255,255,220,1)'); g.addColorStop(0.7,'rgba(255,255,220,1)'); g.addColorStop(0.75,'rgba(180,200,255,0.4)'); g.addColorStop(1,'rgba(180,200,255,0)');
        ctx.fillStyle = g; ctx.fillRect(0,0,128,128); return new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, transparent: true, opacity: 0.8, fog: false }));
    }
    update(absoluteTime, playerPos) {
        const dayTime = absoluteTime % 1, dayCount = Math.floor(absoluteTime) + 1;
        const ds = CONFIG.world.dayStart, de = CONFIG.world.dayEnd, dayLen = de - ds, nightLen = 24 - dayLen, dayRatio = dayLen / 24;
        const sunAngle = dayTime < dayRatio ? (dayTime / dayRatio) * Math.PI : Math.PI + ((dayTime - dayRatio) / (1 - dayRatio)) * Math.PI;
        let h, m; if (dayTime < dayRatio) { const tm = ds*60 + (dayTime/dayRatio)*(dayLen*60); h = Math.floor(tm/60); m = Math.floor(tm%60); } else { const tm = de*60 + ((dayTime-dayRatio)/(1-dayRatio))*(nightLen*60); h = Math.floor(tm/60)%24; m = Math.floor(tm%60); }
        document.getElementById('time-info').innerText = `Day ${dayCount}, ${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}`;
        this.celestialGroup.rotation.z = sunAngle; this.celestialGroup.position.copy(playerPos); this.starObj.position.copy(playerPos);
        const sunY = Math.sin(sunAngle); this._updateSunVisuals(sunY);
        const cW = CONFIG.world, dC = new THREE.Color(0x87ceeb), sC = new THREE.Color(0xcc7755), nC = new THREE.Color(0x000011), dwC = new THREE.Color(0x2c3e50);
        let fC = new THREE.Color(), aI, dI, sO, lC;
        if (sunY > 0.4) { fC.copy(dC); aI = cW.ambIntensityMax; dI = cW.sunIntensityMax; lC = new THREE.Color(0xffffff); sO = 0; }
        else if (sunY > 0) { const f = sunY/0.4; fC.copy(sC).lerp(dC, f); aI = cW.ambIntensityMin + (cW.ambIntensityMax-cW.ambIntensityMin)*(0.5+f*0.5); dI = cW.sunIntensityMin + (cW.sunIntensityMax-cW.sunIntensityMin)*f; lC = new THREE.Color(0xffffff).lerp(new THREE.Color(0xffeedd), 1-f); sO = (1-f)*0.4; }
        else if (sunY > -0.2) { const f = (sunY+0.2)/0.2; fC.copy(dwC).lerp(sC, f); aI = cW.ambIntensityMin; dI = cW.sunIntensityMin*0.5; lC = new THREE.Color(CONFIG.system.moonLightColor).lerp(new THREE.Color(0xff5500), f); sO = 1-(f*0.6); }
        else { fC.copy(nC); aI = cW.ambIntensityMin; dI = 0.2; lC = new THREE.Color(CONFIG.system.moonLightColor); sO = 1; }
        this.scene.background = this.scene.fog.color = fC; this.ambLight.intensity = aI; this.dirLight.intensity = dI; this.dirLight.color.copy(lC); this.dirLight.position.set(Math.cos(sunAngle)*50, Math.sin(sunAngle)*50, 20); this.starMat.opacity = sO;
    }
    _updateSunVisuals(sunY) {
        const sunLimit = -0.15;
        if (sunY > sunLimit) {
            const f = Math.max(0, Math.min(1, (sunY + 0.15) / 0.65)); 
            this.sunSprite.material.color.set(0xfff0cc).lerp(new THREE.Color(0xff2200), 1 - f);
            this.sunSprite.material.needsUpdate = true;
            const scaleMult = 2.0 + (1 - f) * 1.5; 
            this.sunSprite.scale.set(CONFIG.system.sunSize * scaleMult, CONFIG.system.sunSize * scaleMult, 1);
            this.sunSprite.visible = true;
        } else { this.sunSprite.visible = false; }
    }
}
