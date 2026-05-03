import * as THREE from 'three';
import { CONFIG } from './config.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Clouds, EnvironmentManager } from './environment.js';
import { Mob, ParticleSystem } from './entities.js';
import { AmbientBGM } from './audio.js';
import { Interaction } from './interaction.js';

const scene = new THREE.Scene(); scene.background = new THREE.Color(0x87ceeb); scene.fog = new THREE.Fog(0x87ceeb, CONFIG.world.fogNear, CONFIG.world.fogFar);
const camera = new THREE.PerspectiveCamera(CONFIG.world.fov, window.innerWidth/window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: false }); renderer.setPixelRatio(window.devicePixelRatio); renderer.setSize(window.innerWidth, window.innerHeight); document.body.appendChild(renderer.domElement);
const ambientLight = new THREE.AmbientLight(0x888888); scene.add(ambientLight);
const dirLight = new THREE.DirectionalLight(0xffffff, 0.8); dirLight.position.set(20,50,20); scene.add(dirLight);
const starGeom = new THREE.BufferGeometry(); const starPos = new Float32Array(CONFIG.world.starCount*3); for(let i=0; i<CONFIG.world.starCount; i++){ const r=CONFIG.system.starRadius, t=Math.random()*Math.PI*2, p=Math.acos(2*Math.random()-1); starPos[i*3]=r*Math.sin(p)*Math.cos(t); starPos[i*3+1]=r*Math.sin(p)*Math.sin(t); starPos[i*3+2]=r*Math.cos(p); }
starGeom.setAttribute('position', new THREE.BufferAttribute(starPos, 3)); const starMat = new THREE.PointsMaterial({ color:0xffffff, size:0.15, transparent:true, opacity:0 }); const stars = new THREE.Points(starGeom, starMat); scene.add(stars);

let world, player, envManager, clouds, interaction, particles, mobs = [], isPaused = true, absoluteTime = 0.25, prevTime = performance.now();
const bgm = new AmbientBGM();
const magmaLight = new THREE.PointLight(0xff4400, 2.0, 15); magmaLight.position.set(0, CONFIG.world.bedrockLevel + 3, 0);

const blocker = document.getElementById('blocker'), playText = document.getElementById('play-text');

setTimeout(() => {
    world = new World(scene); player = new Player(camera, scene, document.body, world); player.setSpawnPosition();
    envManager = new EnvironmentManager(scene, dirLight, ambientLight, starMat, stars); clouds = new Clouds(scene, CONFIG.world.mapSize); particles = new ParticleSystem(scene);
    for(let i=0; i<CONFIG.mobs.count; i++) mobs.push(new Mob(scene, world, (Math.random()-0.5)*world.mapSize, (Math.random()-0.5)*world.mapSize));
    interaction = new Interaction(camera, scene, world, player, mobs, particles);
    scene.add(magmaLight);
    playText.innerText = "クリックしてプレイ"; blocker.style.pointerEvents = "auto"; blocker.style.opacity = "1.0";
    document.getElementById('instructions').addEventListener('click', () => player.controls.lock());
    player.controls.addEventListener('lock', () => { isPaused = false; blocker.style.display = 'none'; bgm.start(); });
    player.controls.addEventListener('unlock', () => { isPaused = true; blocker.style.display = 'flex'; });
    window.addEventListener('resize', () => { camera.aspect = window.innerWidth/window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
    animate();
}, 100);

function animate() {
    requestAnimationFrame(animate); const time = performance.now(), delta = (time-prevTime)/1000;
    if(!isPaused && player){
        absoluteTime += delta/CONFIG.world.dayCycleSpeed; envManager.update(absoluteTime, player.controls.getObject().position); player.update(delta); clouds.update(delta);
        const playerPos = player.controls.getObject().position;
        for (let i = mobs.length - 1; i >= 0; i--) {
            const mob = mobs[i]; mob.update(delta, absoluteTime%1);
            const attacked = mob.updateCombat(delta, playerPos);
            if (attacked) { player.takeDamage(CONFIG.mobs.attackDamage); player.startScreenShake(0.12, 0.2); }
            if (mob.dead) { mob.scene.remove(mob.group); mobs.splice(i, 1); }
        }
        interaction.update(delta); particles.update(delta); bgm.update(absoluteTime%1, player.inWater);
        if (player.shakeTime > 0) {
            player.shakeTime -= delta; const s = player.shakeIntensity * (player.shakeTime / player.shakeDuration);
            camera.position.x += (Math.random()-0.5)*s; camera.position.y += (Math.random()-0.5)*s;
        }
        const searchR = 8; let nearestMagma = null, nearestDist = Infinity;
        const px = Math.round(playerPos.x), py = Math.round(playerPos.y), pz = Math.round(playerPos.z);
        for (let dy = -searchR; dy <= 0; dy++) {
            for (let dx = -searchR; dx <= searchR; dx++) {
                for (let dz = -searchR; dz <= searchR; dz++) {
                    const b = world.worldData.get(world.getBlockKey(px+dx, py+dy, pz+dz));
                    if (b && b.type === 'magma') {
                        const d = playerPos.distanceTo(new THREE.Vector3(b.x, b.y, b.z));
                        if (d < nearestDist) { nearestDist = d; nearestMagma = b; }
                    }
                }
            }
        }
        if (nearestMagma && nearestDist < searchR) { magmaLight.position.set(nearestMagma.x, nearestMagma.y + 0.5, nearestMagma.z); magmaLight.intensity = Math.max(0, 3.0 * (1 - nearestDist / searchR)); }
        else { magmaLight.intensity = 0; }
    }
    prevTime = time; renderer.render(scene, camera);
}
