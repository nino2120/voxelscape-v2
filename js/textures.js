import * as THREE from 'three';
import { CONFIG } from './config.js';

export const blockIcons = {};

export function createTexture(type) {
    const canvas = document.createElement('canvas');
    canvas.width = 16; canvas.height = 16;
    const ctx = canvas.getContext('2d');
    if (type === 'water') {
        ctx.fillStyle = 'rgba(60, 150, 255, 0.5)'; ctx.fillRect(0, 0, 16, 16);
    } else if (type === 'tall_grass') {
        ctx.clearRect(0, 0, 16, 16); ctx.fillStyle = '#44aa44'; ctx.fillRect(7, 2, 2, 14); ctx.fillRect(5, 5, 2, 11); ctx.fillRect(9, 6, 2, 10); ctx.fillRect(3, 8, 2, 8); ctx.fillRect(11, 10, 2, 6);
        ctx.fillStyle = '#66cc66'; ctx.fillRect(6, 4, 1, 12); ctx.fillRect(8, 3, 1, 13);
    } else {
        if (type === 'grass_top') {
            ctx.fillStyle = '#55aa55'; ctx.fillRect(0, 0, 16, 16);
            for(let i=0; i<40; i++) ctx.fillStyle = Math.random() > 0.5 ? '#449944' : '#66bb66', ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1);
        } else if (type === 'dirt') {
            ctx.fillStyle = '#8b5a2b'; ctx.fillRect(0, 0, 16, 16);
            for(let i=0; i<40; i++) ctx.fillStyle = Math.random() > 0.5 ? '#7a491a' : '#9c6b3c', ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1);
        } else if (type === 'grass_side') {
            ctx.fillStyle = '#55aa55'; ctx.fillRect(0, 0, 16, 4); ctx.fillStyle = '#8b5a2b'; ctx.fillRect(0, 4, 16, 12); 
            for(let i=0; i<16; i++) if (Math.random() > 0.4) ctx.fillStyle = '#55aa55', ctx.fillRect(i, 4, 1, Math.floor(Math.random()*4));
            for(let i=0; i<30; i++) ctx.fillStyle = Math.random() > 0.5 ? '#7a491a' : '#9c6b3c', ctx.fillRect(Math.floor(Math.random()*16), 6+Math.floor(Math.random()*10), 1, 1);
        } else if (type === 'stone') {
            ctx.fillStyle = '#888888'; ctx.fillRect(0, 0, 16, 16);
            for(let i=0; i<40; i++) ctx.fillStyle = Math.random() > 0.5 ? '#777777' : '#999999', ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1);
        } else if (type === 'bedrock') {
            ctx.fillStyle = '#222222'; ctx.fillRect(0, 0, 16, 16);
            for(let i=0; i<40; i++) ctx.fillStyle = Math.random() > 0.5 ? '#111111' : '#333333', ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1);
        } else if (type === 'sand') {
            ctx.fillStyle = '#e3cd82'; ctx.fillRect(0, 0, 16, 16);
            for(let i=0; i<40; i++) ctx.fillStyle = Math.random() > 0.5 ? '#d2bc71' : '#f4de93', ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1);
        } else if (type === 'wood') {
            ctx.fillStyle = '#6b4e31'; ctx.fillRect(0, 0, 16, 16);
            for(let i=0; i<40; i++) ctx.fillStyle = Math.random() > 0.5 ? '#5a3d20' : '#7c5f42', ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1);
        } else if (type === 'leaf') {
            ctx.fillStyle = '#2d6622'; ctx.fillRect(0, 0, 16, 16);
            for(let i=0; i<40; i++) ctx.fillStyle = Math.random() > 0.5 ? '#1c5511' : '#3e7733', ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1);
        } else if (type === 'glass') {
            ctx.clearRect(0, 0, 16, 16); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.strokeRect(0, 0, 16, 16);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'; ctx.fillRect(1, 1, 14, 14);
        } else if (type === 'snow') {
            ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 16, 16);
            for(let i=0; i<30; i++) ctx.fillStyle = '#f0f0f0', ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1);
        } else if (type === 'dark_grass_top') {
            ctx.fillStyle = '#2d4c1e'; ctx.fillRect(0, 0, 16, 16);
            for(let i=0; i<40; i++) ctx.fillStyle = Math.random() > 0.5 ? '#1e3c0e' : '#3d5c2e', ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1);
        } else if (type === 'dark_grass_side') {
            ctx.fillStyle = '#2d4c1e'; ctx.fillRect(0, 0, 16, 4); ctx.fillStyle = '#8b5a2b'; ctx.fillRect(0, 4, 16, 12); 
            for(let i=0; i<16; i++) if (Math.random() > 0.4) ctx.fillStyle = '#2d4c1e', ctx.fillRect(i, 4, 1, Math.floor(Math.random()*4));
        } else if (type === 'rough_dirt') {
            ctx.fillStyle = '#6b4e31'; ctx.fillRect(0, 0, 16, 16);
            for(let i=0; i<40; i++) ctx.fillStyle = Math.random() > 0.5 ? '#5a3d20' : '#4a2d10', ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1);
        } else if (type === 'cactus') {
            ctx.fillStyle = '#447744'; ctx.fillRect(0, 0, 16, 16);
            ctx.fillStyle = '#000000'; for(let i=0; i<10; i++) ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1);
        } else if (type === 'magma') {
            ctx.fillStyle = '#b03000'; ctx.fillRect(0, 0, 16, 16);
            for(let i=0; i<30; i++) ctx.fillStyle = Math.random()>0.5?'#ff6600':'#cc3300', ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1+Math.floor(Math.random()*2), 1);
            for(let i=0; i<8; i++) ctx.fillStyle='#ffaa00', ctx.fillRect(Math.floor(Math.random()*14)+1, Math.floor(Math.random()*14)+1, 1, 1);
        }
        ctx.fillStyle = `rgba(0, 0, 0, ${CONFIG.system.blockOutlineOpacity})`; ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1); ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
    }
    if (type === 'grass_top') blockIcons['grass'] = canvas.toDataURL();
    else blockIcons[type] = canvas.toDataURL();
    const tex = new THREE.CanvasTexture(canvas); tex.magFilter = tex.minFilter = THREE.NearestFilter; return tex;
}

export const materials = {
    grass: [createTexture('grass_side'), createTexture('grass_side'), createTexture('grass_top'), createTexture('dirt'), createTexture('grass_side'), createTexture('grass_side')].map(m => new THREE.MeshLambertMaterial({ map: m })),
    dark_grass: [createTexture('dark_grass_side'), createTexture('dark_grass_side'), createTexture('dark_grass_top'), createTexture('dirt'), createTexture('dark_grass_side'), createTexture('dark_grass_side')].map(m => new THREE.MeshLambertMaterial({ map: m })),
    dirt: new THREE.MeshLambertMaterial({ map: createTexture('dirt') }),
    rough_dirt: new THREE.MeshLambertMaterial({ map: createTexture('rough_dirt') }),
    stone: new THREE.MeshLambertMaterial({ map: createTexture('stone') }),
    bedrock: new THREE.MeshLambertMaterial({ map: createTexture('bedrock') }),
    sand: new THREE.MeshLambertMaterial({ map: createTexture('sand') }),
    snow: new THREE.MeshLambertMaterial({ map: createTexture('snow') }),
    wood: new THREE.MeshLambertMaterial({ map: createTexture('wood') }),
    leaf: new THREE.MeshLambertMaterial({ map: createTexture('leaf') }),
    glass: new THREE.MeshLambertMaterial({ map: createTexture('glass'), transparent: true, opacity: 0.6 }),
    water: new THREE.MeshLambertMaterial({ map: createTexture('water'), transparent: true, opacity: CONFIG.world.waterOpacity, depthWrite: false, side: THREE.DoubleSide }),
    tall_grass: new THREE.MeshLambertMaterial({ map: createTexture('tall_grass'), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
    cactus: new THREE.MeshLambertMaterial({ map: createTexture('cactus') }),
    magma: new THREE.MeshStandardMaterial({ map: createTexture('magma'), emissive: new THREE.Color(0xff2200), emissiveIntensity: 0.6 })
};
