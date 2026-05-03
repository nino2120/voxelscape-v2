import * as THREE from 'three';
import { CONFIG, halfSize } from './config.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Interaction } from './interaction.js';

// --- シーン構築 ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.colorSky);
scene.fog = new THREE.Fog(CONFIG.colorSky, CONFIG.fogNear, CONFIG.fogFar);

const camera = new THREE.PerspectiveCamera(CONFIG.fovNormal, window.innerWidth / window.innerHeight, 0.1, 1000);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);
const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(50, 100, 50);
scene.add(directionalLight);

// --- インスタンス初期化 ---
const world = new World(scene);
world.generate();
world.buildMeshes();

const player = new Player(camera, scene, document.body, world);
const interaction = new Interaction(camera, player, world);

// --- スポーン位置計算 ---
let spawnX = 0, spawnZ = 0, spawnY = world.getHighestBlockY(0, 0);
let foundLand = false;

for (let r = 0; r < halfSize; r++) {
    for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
            if (Math.abs(dx) === r || Math.abs(dz) === r) {
                const y = world.getHighestBlockY(dx, dz);
                const topIdx = world.getBlockIndex(dx, y + 1, dz);
                if (topIdx !== -1 && world.worldArray[topIdx] !== 8) {
                    spawnX = dx;
                    spawnZ = dz;
                    spawnY = y;
                    foundLand = true;
                    break;
                }
            }
        }
        if (foundLand) break;
    }
    if (foundLand) break;
}

camera.position.set(spawnX, spawnY + CONFIG.playerEyeLevel, spawnZ);
player.controls.getObject().position.set(spawnX, spawnY + CONFIG.playerEyeLevel, spawnZ);

// --- UI制御 ---
const instructions = document.getElementById('instructions');
instructions.addEventListener('click', () => player.controls.lock());
player.controls.addEventListener('lock', () => instructions.style.display = 'none');
player.controls.addEventListener('unlock', () => instructions.style.display = 'flex');

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- メインループ ---
let prevTime = performance.now();

function animate() {
    requestAnimationFrame(animate);
    const time = performance.now();
    const delta = (time - prevTime) / 1000;

    player.update(delta);

    prevTime = time;
    renderer.render(scene, camera);
}

animate();
