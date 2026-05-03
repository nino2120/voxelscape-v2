import * as THREE from 'three';

export function createTexture(type) {
    const canvas = document.createElement('canvas');
    canvas.width = 16; canvas.height = 16;
    const ctx = canvas.getContext('2d');

    if (type === 'grass_top') {
        ctx.fillStyle = '#55aa55'; ctx.fillRect(0, 0, 16, 16);
        for(let i=0; i<30; i++) { ctx.fillStyle = Math.random() > 0.5 ? '#4a944a' : '#62b362'; ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1); }
    } else if (type === 'dirt') {
        ctx.fillStyle = '#8b5a2b'; ctx.fillRect(0, 0, 16, 16);
        for(let i=0; i<30; i++) { ctx.fillStyle = Math.random() > 0.5 ? '#7a4a1b' : '#9b6a3b'; ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1); }
    } else if (type === 'grass_side') {
        ctx.fillStyle = '#55aa55'; ctx.fillRect(0, 0, 16, 4);
        ctx.fillStyle = '#8b5a2b'; ctx.fillRect(0, 4, 16, 12);
        for(let i=0; i<10; i++) { ctx.fillStyle = '#4a944a'; ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*4), 1, 1); }
        for(let i=0; i<20; i++) { ctx.fillStyle = '#7a4a1b'; ctx.fillRect(Math.floor(Math.random()*16), 4 + Math.floor(Math.random()*12), 1, 1); }
    } else if (type === 'stone') {
        ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 16, 16);
        for(let i=0; i<30; i++) { ctx.fillStyle = Math.random() > 0.5 ? '#707070' : '#909090'; ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1); }
    } else if (type === 'bedrock') {
        ctx.fillStyle = '#222222'; ctx.fillRect(0, 0, 16, 16);
        for(let i=0; i<40; i++) { ctx.fillStyle = Math.random() > 0.5 ? '#111111' : '#333333'; ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1); }
    } else if (type === 'sand') {
        ctx.fillStyle = '#e3cd82'; ctx.fillRect(0, 0, 16, 16);
        for(let i=0; i<30; i++) { ctx.fillStyle = Math.random() > 0.5 ? '#d2b48c' : '#f5deb3'; ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1); }
    } else if (type === 'wood') {
        ctx.fillStyle = '#6b4e31'; ctx.fillRect(0, 0, 16, 16);
        for(let i=0; i<30; i++) { ctx.fillStyle = Math.random() > 0.5 ? '#503a24' : '#85613d'; ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1); }
    } else if (type === 'leaf') {
        ctx.fillStyle = '#2d6622'; ctx.fillRect(0, 0, 16, 16);
        for(let i=0; i<30; i++) { ctx.fillStyle = Math.random() > 0.5 ? '#1e4d15' : '#3a802b'; ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1); }
    } else if (type === 'water') {
        ctx.fillStyle = '#1ca3ec'; ctx.fillRect(0, 0, 16, 16);
        for(let i=0; i<20; i++) { ctx.fillStyle = '#178ac7'; ctx.fillRect(Math.floor(Math.random()*16), Math.floor(Math.random()*16), 1, 1); }
    } else if (type === 'tall_grass') {
        ctx.clearRect(0, 0, 16, 16);
        for (let i = 0; i < 15; i++) {
            ctx.fillStyle = Math.random() > 0.5 ? '#4a944a' : '#62b362';
            const gx = 1 + Math.floor(Math.random() * 14);
            const gh = 4 + Math.floor(Math.random() * 6);
            ctx.fillRect(gx, 16 - gh, 1 + Math.floor(Math.random() * 2), gh);
        }
    }

    if (type !== 'water' && type !== 'tall_grass') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.05)'; 
        ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1);
        ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    return texture;
}

export const materials = {
    grass: [
        new THREE.MeshLambertMaterial({ map: createTexture('grass_side') }),
        new THREE.MeshLambertMaterial({ map: createTexture('grass_side') }),
        new THREE.MeshLambertMaterial({ map: createTexture('grass_top') }),
        new THREE.MeshLambertMaterial({ map: createTexture('dirt') }),
        new THREE.MeshLambertMaterial({ map: createTexture('grass_side') }),
        new THREE.MeshLambertMaterial({ map: createTexture('grass_side') })
    ],
    dirt: new THREE.MeshLambertMaterial({ map: createTexture('dirt') }),
    stone: new THREE.MeshLambertMaterial({ map: createTexture('stone') }),
    bedrock: new THREE.MeshLambertMaterial({ map: createTexture('bedrock') }),
    sand: new THREE.MeshLambertMaterial({ map: createTexture('sand') }),
    wood: new THREE.MeshLambertMaterial({ map: createTexture('wood') }),
    leaf: new THREE.MeshLambertMaterial({ map: createTexture('leaf') }),
    water: new THREE.MeshLambertMaterial({ map: createTexture('water'), transparent: true, opacity: 0.4, side: THREE.DoubleSide }),
    tall_grass: new THREE.MeshLambertMaterial({ map: createTexture('tall_grass'), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })
};
