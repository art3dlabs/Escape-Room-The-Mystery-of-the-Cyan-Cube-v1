import * as THREE from 'three';

export interface Puzzle {
  id: string;
  name: string;
  description: string;
  requires?: string | string[];
  rewardType?: 'Item' | 'Clue' | 'Signal' | 'Victory';
  setup: (scene: THREE.Scene) => void;
  interact: (object: THREE.Object3D, selectedItem: string | null) => void;
  checkSolution?: (input: string) => boolean;
  cleanup: (scene: THREE.Scene) => void;
}

export const ROOM_SIZE = { width: 12, depth: 12, height: 3 };
export const PLAYER_HEIGHT = 1.8;
export const INTERACTION_DISTANCE = 3.2;

export const interactableObjects: THREE.Object3D[] = [];
export const collisionObjects: THREE.Object3D[] = [];

const canvasTextureCache: { [key: string]: THREE.CanvasTexture } = {};

function createTextTexture(text: string, width = 256, height = 128, bgColor = '#333', textColor = '#FFF', font = '20px Arial', padding = 10) {
  const cacheKey = `text_${text.substring(0, 15)}_${width}x${height}_${bgColor}_${textColor}_${font}`;
  if (canvasTextureCache[cacheKey]) {
    return canvasTextureCache[cacheKey];
  }
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  canvas.width = width;
  canvas.height = height;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);
  ctx.font = font;
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lines = text.split('\n');
  const lineHeight = parseInt(font, 10) * 1.3;
  let startY = (height - (lines.length * lineHeight)) / 2 + lineHeight / 2 - (parseInt(font, 10) * 0.2);

  lines.forEach(line => {
    let currentLine = '';
    const words = line.split(' ');
    for (let i = 0; i < words.length; i++) {
      const testLine = currentLine + words[i] + ' ';
      if (ctx.measureText(testLine).width > width - padding * 2 && i > 0) {
        ctx.fillText(currentLine.trim(), width / 2, startY);
        currentLine = words[i] + ' ';
        startY += lineHeight;
      } else {
        currentLine = testLine;
      }
    }
    ctx.fillText(currentLine.trim(), width / 2, startY);
    startY += lineHeight;
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  canvasTextureCache[cacheKey] = texture;
  return texture;
}

export const allPuzzles: Puzzle[] = [
  {
    id: 'demo_comboLock',
    name: 'Caja Fuerte',
    description: 'Introduce el código de 3 dígitos',
    setup: (scene) => {
      const safeGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
      const safeMat = new THREE.MeshStandardMaterial({ color: 0xd3d3d3, metalness: 0.7, roughness: 0.4 });
      const safeMesh = new THREE.Mesh(safeGeo, safeMat);
      safeMesh.name = "demo_comboLock_Safe";
      safeMesh.userData = { puzzleId: 'demo_comboLock', interactable: true, solved: false, correctCode: '456' };
      safeMesh.position.set(-3.0, 1.3, -5.5);
      scene.add(safeMesh);
      interactableObjects.push(safeMesh);
      collisionObjects.push(safeMesh);

      // Keypad visual
      const keypad = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.3), new THREE.MeshStandardMaterial({ color: 0x222222 }));
      keypad.position.set(0, 0, 0.31);
      safeMesh.add(keypad);
    },
    interact: (object, _selectedItem) => {
      if (object.userData.solved) return;
    },
    checkSolution: (input) => {
      return input === '456';
    },
    cleanup: (scene) => {
      const safe = scene.getObjectByName('demo_comboLock_Safe');
      if (safe) scene.remove(safe);
    }
  },
  {
    id: 'demo_passwordPanel',
    name: 'Panel de Acceso',
    description: 'Introduce la contraseña (DEMO)',
    setup: (scene) => {
      const g = new THREE.PlaneGeometry(1.2, 0.6);
      const tn = createTextTexture('PANEL BLOQUEADO\nRequiere Contraseña', 256, 128, '#401111', '#FFAAAA');
      const ts = createTextTexture('ACCESO CONCEDIDO', 256, 128, '#114011', '#AAFFAA');
      const m = new THREE.MeshStandardMaterial({ map: tn, emissive: 0x110000, emissiveIntensity: 0.8 });
      const p = new THREE.Mesh(g, m);
      p.position.set(ROOM_SIZE.width / 2 - 0.1, 1.5, -2);
      p.rotation.y = -Math.PI / 2;
      p.userData = { 
        puzzleId: 'demo_passwordPanel', 
        interactable: true, 
        solved: false, 
        correctCode: 'DEMO',
        texture_normal: tn,
        texture_solved: ts
      };
      p.name = "demo_passwordPanel_Plane";
      scene.add(p);
      interactableObjects.push(p);
    },
    interact: () => {},
    checkSolution: (input) => {
      return input.toUpperCase().trim() === 'DEMO';
    },
    cleanup: (scene) => {
      const plane = scene.getObjectByName('demo_passwordPanel_Plane');
      if (plane) scene.remove(plane);
    }
  },
  {
    id: 'demo_keyLock',
    name: 'Cofre de Madera',
    description: 'Parece necesitar una llave...',
    setup: (scene) => {
      const chestGroup = new THREE.Group();
      chestGroup.position.set(1.5, 0, 4.8);
      chestGroup.name = "demo_keyLock_ChestGroup";
      scene.add(chestGroup);

      const baseGeo = new THREE.BoxGeometry(0.9, 0.3, 0.6);
      const chestMat = new THREE.MeshStandardMaterial({ color: 0x654321, roughness: 0.75, metalness: 0.05 });
      const base = new THREE.Mesh(baseGeo, chestMat);
      base.position.y = 0.15;
      chestGroup.add(base);
      collisionObjects.push(base);

      const lidGroup = new THREE.Group();
      lidGroup.position.set(0, 0.3, -0.3);
      chestGroup.add(lidGroup);

      const lidGeo = new THREE.BoxGeometry(0.9, 0.1, 0.6);
      const lid = new THREE.Mesh(lidGeo, chestMat);
      lid.position.set(0, 0.05, 0.3);
      lidGroup.add(lid);

      chestGroup.userData = { 
        puzzleId: 'demo_keyLock', 
        interactable: true, 
        solved: false, 
        requires: 'Llave Dorada',
        lidGroup: lidGroup
      };
      interactableObjects.push(chestGroup);
    },
    interact: (obj) => {
      if (obj.userData.solved) return;
      const lidGroup = obj.userData.lidGroup;
      if (lidGroup) {
        lidGroup.rotation.x = -Math.PI / 2.5;
        // Reveal Master Key
        const scene = obj.parent as THREE.Scene;
        const key = scene.getObjectByName('Llave Maestra');
        if (key) {
          key.visible = true;
          key.position.set(obj.position.x, obj.position.y + 0.2, obj.position.z);
        }
      }
    },
    cleanup: (scene) => {
      const chest = scene.getObjectByName('demo_keyLock_ChestGroup');
      if (chest) scene.remove(chest);
    }
  },
  {
    id: 'demo_colorSequence',
    name: 'Secuencia de Botones',
    description: 'Pulsa la secuencia correcta: Rojo, Azul, Verde',
    setup: (scene) => {
      const cs: { [key: string]: number } = { red: 0xff0000, blue: 0x0000ff, green: 0x00ff00, yellow: 0xffff00 };
      const cIds = Object.keys(cs);
      const r = 0.12, sp = 0.4, y = 1.8, z = ROOM_SIZE.depth / 2 - 0.1;
      const state = { correctSequence: ['red', 'blue', 'green'], currentAttempt: [] as string[], buttons: [] as THREE.Mesh[], solved: false };
      const startX = 2.0;
      cIds.forEach((id, i) => {
        const g = new THREE.SphereGeometry(r, 16, 8);
        const m = new THREE.MeshStandardMaterial({ color: cs[id], metalness: 0.2, roughness: 0.6, emissive: cs[id], emissiveIntensity: 0.1 });
        const b = new THREE.Mesh(g, m);
        b.position.set(startX + i * sp, y, z);
        b.userData = { puzzleId: 'demo_colorSequence', interactable: true, buttonId: id, stateRef: state };
        b.name = `demo_colorButton_${id}`;
        scene.add(b);
        interactableObjects.push(b);
        state.buttons.push(b);
      });
    },
    interact: (b) => {
      const state = b.userData.stateRef;
      if (!state || state.solved) return;
      state.currentAttempt.push(b.userData.buttonId);
      
      let ok = true;
      for (let i = 0; i < state.currentAttempt.length; i++) {
        if (state.currentAttempt[i] !== state.correctSequence[i]) {
          ok = false;
          break;
        }
      }
      
      // Feedback pulse
      const originalEmissive = (b.material as THREE.MeshStandardMaterial).emissiveIntensity;
      (b.material as THREE.MeshStandardMaterial).emissiveIntensity = 1;
      setTimeout(() => {
        if (!state.solved) {
          (b.material as THREE.MeshStandardMaterial).emissiveIntensity = originalEmissive;
        }
      }, 300);

      if (!ok) {
        state.currentAttempt = [];
        // Error visual feedback
        state.buttons.forEach((btn: THREE.Mesh) => {
           (btn.material as THREE.MeshStandardMaterial).emissiveIntensity = 0;
        });
      } else if (state.currentAttempt.length === state.correctSequence.length) {
        state.solved = true;
        state.buttons.forEach((btn: THREE.Mesh) => {
          btn.userData.interactable = false;
          (btn.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6; // Light up all
        });
      }
    },
    cleanup: (scene) => {
      const buttons = scene.children.filter(o => o.name?.startsWith('demo_colorButton_'));
      buttons.forEach(b => scene.remove(b));
    }
  },
  {
    id: 'demo_riddle',
    name: 'Panel de Acertijo',
    description: '¿Qué tiene ojos pero no puede ver? (una aguja)',
    setup: (scene) => {
      const g = new THREE.PlaneGeometry(1.5, 1);
      const tn = createTextTexture('ACERTIJO:\n\nTengo ojos,\npero no puedo ver.\n\n¿Qué soy?', 512, 341, '#654321', '#FFDEAD', 'italic 28px Georgia');
      const ts = createTextTexture("¡RESUELTO!", 512, 341, '#334433', '#AAFFAA', 'bold 48px Georgia');
      const m = new THREE.MeshStandardMaterial({ map: tn });
      const p = new THREE.Mesh(g, m);
      p.position.set(2.5, 1.4, -ROOM_SIZE.depth / 2 + 0.1);
      p.userData = { 
        puzzleId: 'demo_riddle', 
        interactable: true, 
        solved: false, 
        correctCode: 'aguja',
        texture_normal: tn,
        texture_solved: ts
      };
      p.name = "demo_riddle_Panel";
      scene.add(p);
      interactableObjects.push(p);
    },
    interact: () => {},
    checkSolution: (input) => {
      return input.toLowerCase().trim() === 'aguja';
    },
    cleanup: (scene) => {
      const panel = scene.getObjectByName('demo_riddle_Panel');
      if (panel) scene.remove(panel);
    }
  },
  {
    id: 'demo_uvMessage',
    name: 'Mensaje UV',
    description: 'Usa la linterna UV para revelar el código',
    setup: (scene) => {
      const g = new THREE.PlaneGeometry(0.4, 0.2);
      const tn = createTextTexture(' ', 256, 128, '#222', '#222'); // Hidden
      const ts = createTextTexture('CÓDIGO: 456', 256, 128, '#222', '#8A2BE2', 'bold 32px Arial');
      const m = new THREE.MeshStandardMaterial({ map: tn, transparent: true, opacity: 0.8 });
      const p = new THREE.Mesh(g, m);
      // Positioned inside the vent area
      p.position.set(0, ROOM_SIZE.height - 0.3, ROOM_SIZE.depth / 2 - 0.12);
      p.userData = { 
        puzzleId: 'demo_uvMessage', 
        interactable: true, 
        requires: 'Linterna UV',
        solved: false,
        texture_normal: tn,
        texture_solved: ts,
        name: 'Pared del Conducto'
      };
      p.name = "demo_uvMessage_Plane";
      scene.add(p);
      interactableObjects.push(p);
    },
    interact: (obj, selectedItem) => {
      if (selectedItem === 'Linterna UV') {
        const mesh = obj as THREE.Mesh;
        (mesh.material as THREE.MeshStandardMaterial).map = obj.userData.texture_solved;
        (mesh.material as THREE.MeshStandardMaterial).needsUpdate = true;
      }
    },
    cleanup: (scene) => {
      const p = scene.getObjectByName('demo_uvMessage_Plane');
      if (p) scene.remove(p);
    }
  },
  {
    id: 'demo_2DPuzzleTrigger',
    name: 'Mecanismo de Colores',
    description: 'Alinea los colores correctamente',
    setup: (scene) => {
      const g = new THREE.BoxGeometry(0.4, 0.4, 0.1);
      const m = new THREE.MeshStandardMaterial({ color: 0x444444 });
      const p = new THREE.Mesh(g, m);
      p.position.set(-ROOM_SIZE.width / 2 + 0.1, 1.5, -2);
      p.rotation.y = Math.PI / 2;
      p.userData = { 
        puzzleId: 'demo_2DPuzzleTrigger', 
        interactable: true, 
        solved: false,
        name: 'Mecanismo'
      };
      p.name = "demo_2DPuzzleTrigger_Mesh";
      scene.add(p);
      interactableObjects.push(p);
    },
    interact: () => {},
    cleanup: (scene) => {
      const m = scene.getObjectByName('demo_2DPuzzleTrigger_Mesh');
      if (m) scene.remove(m);
    }
  },
  {
    id: 'demo_simpleButton',
    name: 'Botón Rojo',
    description: 'Un simple botón rojo. ¿Qué hará?',
    setup: (scene) => {
      const g = new THREE.CylinderGeometry(0.1, 0.1, 0.05);
      const m = new THREE.MeshStandardMaterial({ color: 0xff0000 });
      const b = new THREE.Mesh(g, m);
      b.position.set(-2, 1.0, -ROOM_SIZE.depth / 2 + 0.1);
      b.rotation.x = Math.PI / 2;
      b.userData = { puzzleId: 'demo_simpleButton', interactable: true, solved: false, name: 'Botón Rojo' };
      b.name = "demo_simpleButton_Mesh";
      scene.add(b);
      interactableObjects.push(b);
    },
    interact: (obj) => {
      if (obj.userData.solved) return;
      obj.userData.solved = true;
      obj.position.z -= 0.02; // Press in
      const mesh = obj as THREE.Mesh;
      (mesh.material as THREE.MeshStandardMaterial).color.set(0x00ff00);
    },
    cleanup: (scene) => {
      const b = scene.getObjectByName('demo_simpleButton_Mesh');
      if (b) scene.remove(b);
    }
  },
  {
    id: 'demo_holdableCube',
    name: 'Tótem Octogonal',
    description: 'Un objeto con forma octogonal. Parece antiguo.',
    setup: (scene) => {
      const g = new THREE.CylinderGeometry(0.15, 0.15, 0.3, 8);
      const m = new THREE.MeshStandardMaterial({ color: 0x00ffff, emissive: 0x00ffff, emissiveIntensity: 0.2 });
      const c = new THREE.Mesh(g, m);
      c.position.set(-5.5, 0.8, 5.5); // On a bookshelf
      c.userData = { puzzleId: 'demo_holdableCube', interactable: true, type: 'item', itemName: 'Tótem Octogonal', name: 'Tótem Octogonal' };
      c.name = "demo_holdableCube_Mesh";
      scene.add(c);
      interactableObjects.push(c);
    },
    interact: () => {},
    cleanup: (scene) => {
      const c = scene.getObjectByName('demo_holdableCube_Mesh');
      if (c) scene.remove(c);
    }
  },
  {
    id: 'demo_terminal2D',
    name: 'Terminal 2D',
    description: 'Sistema de override manual. Ingresa el código "1337" para activar, o un USB con la secuencia.',
    setup: (scene) => {
      const g = new THREE.BoxGeometry(0.5, 0.8, 0.1);
      const m = new THREE.MeshStandardMaterial({ color: 0x222222 });
      const t = new THREE.Mesh(g, m);
      t.position.set(-ROOM_SIZE.width / 2 + 0.1, 1.4, -2);
      t.rotation.y = Math.PI / 2;
      t.userData = { puzzleId: 'demo_terminal2D', interactable: true, solved: false, name: 'Terminal' };
      t.name = "demo_terminal2D_Mesh";
      scene.add(t);
      interactableObjects.push(t);
    },
    interact: () => {},
    checkSolution: (input) => {
      return input === '1337';
    },
    cleanup: (scene) => {
      const t = scene.getObjectByName('demo_terminal2D_Mesh');
      if (t) scene.remove(t);
    }
  },
  {
    id: 'escapeDoor',
    name: 'Puerta de Salida',
    description: 'Necesitas la llave correcta para escapar.',
    setup: (scene) => {
      const doorWidth = 1; const doorHeight = 2.1; const doorDepth = 0.1;
      const doorGeo = new THREE.BoxGeometry(doorWidth, doorHeight, doorDepth);
      const doorMat = new THREE.MeshStandardMaterial({ color: 0x6F4E37, roughness: 0.7, metalness: 0.1 });
      const exitDoor = new THREE.Mesh(doorGeo, doorMat);
      exitDoor.position.set(ROOM_SIZE.width / 2 - doorDepth / 2, doorHeight / 2, 0);
      exitDoor.rotation.y = Math.PI / 2;
      exitDoor.name = "exitDoor";
      exitDoor.userData = {
        puzzleId: 'escapeDoor',
        interactable: true,
        solved: false,
        requires: 'Llave Maestra'
      };
      scene.add(exitDoor);
      interactableObjects.push(exitDoor);
      collisionObjects.push(exitDoor);
    },
    interact: () => {},
    cleanup: (scene) => {
      const door = scene.getObjectByName('exitDoor');
      if (door) scene.remove(door);
    }
  }
];

const createWoodTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#8B5A2B'; // Base wood color
    ctx.fillRect(0, 0, 512, 512);
    // Draw planks
    ctx.strokeStyle = '#5C3A21';
    ctx.lineWidth = 4;
    for (let i = 0; i < 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      // Add some horizontal lines for plank ends
      for (let j = 0; j < 512; j += 128) {
        if (Math.random() > 0.5) {
          ctx.beginPath();
          ctx.moveTo(i, j + Math.random() * 64);
          ctx.lineTo(i + 64, j + Math.random() * 64);
          ctx.stroke();
        }
      }
    }
    // Add noise/grain
    for (let i = 0; i < 5000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 10);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  return texture;
};

const createWallTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#E8E4D9'; // Off-white/cream
    ctx.fillRect(0, 0, 512, 512);
    
    // Add subtle noise for plaster effect
    for (let i = 0; i < 20000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.02)' : 'rgba(255,255,255,0.02)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    
    // Add a baseboard at the bottom
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 480, 512, 32);
    ctx.strokeStyle = '#CCCCCC';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 480);
    ctx.lineTo(512, 480);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  return texture;
};

const createRugTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#800000'; // Maroon
    ctx.fillRect(0, 0, 512, 512);
    
    // Draw a pattern
    ctx.strokeStyle = '#FFD700'; // Gold
    ctx.lineWidth = 10;
    
    // Border
    ctx.strokeRect(20, 20, 472, 472);
    ctx.strokeRect(40, 40, 432, 432);
    
    // Center diamond
    ctx.beginPath();
    ctx.moveTo(256, 100);
    ctx.lineTo(412, 256);
    ctx.lineTo(256, 412);
    ctx.lineTo(100, 256);
    ctx.closePath();
    ctx.stroke();
    
    // Noise for fabric texture
    for (let i = 0; i < 30000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  return texture;
};

export const setupRoom = (scene: THREE.Scene, difficulty: number | string = 'Normal') => {
  interactableObjects.length = 0;
  collisionObjects.length = 0;

  // Floor
  const floorTexture = createWoodTexture();
  const floorGeo = new THREE.PlaneGeometry(ROOM_SIZE.width, ROOM_SIZE.depth);
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTexture, roughness: 0.8 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.name = "Suelo";
  scene.add(floor);
  collisionObjects.push(floor);

  // Walls
  const wallTexture = createWallTexture();
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTexture, roughness: 0.9 });
  const wallGeoNS = new THREE.BoxGeometry(ROOM_SIZE.width, ROOM_SIZE.height, 0.1);
  const wallGeoEW = new THREE.BoxGeometry(ROOM_SIZE.depth, ROOM_SIZE.height, 0.1);

  const wallBack = new THREE.Mesh(wallGeoNS, wallMat);
  wallBack.position.set(0, ROOM_SIZE.height / 2, -ROOM_SIZE.depth / 2);
  scene.add(wallBack);
  collisionObjects.push(wallBack);

  const wallLeft = new THREE.Mesh(wallGeoEW, wallMat);
  wallLeft.position.set(-ROOM_SIZE.width / 2, ROOM_SIZE.height / 2, 0);
  wallLeft.rotation.y = Math.PI / 2;
  scene.add(wallLeft);
  collisionObjects.push(wallLeft);

  const wallRight = new THREE.Mesh(wallGeoEW, wallMat);
  wallRight.position.set(ROOM_SIZE.width / 2, ROOM_SIZE.height / 2, 0);
  wallRight.rotation.y = Math.PI / 2;
  scene.add(wallRight);
  collisionObjects.push(wallRight);

  const wallFront = new THREE.Mesh(wallGeoNS, wallMat);
  wallFront.position.set(0, ROOM_SIZE.height / 2, ROOM_SIZE.depth / 2);
  scene.add(wallFront);
  collisionObjects.push(wallFront);

  // Agent (Helper Robot)
  const agentGroup = new THREE.Group();
  agentGroup.name = "HelperAgent";
  agentGroup.position.set(-2, 1.5, -2);
  
  const bodyGeo = new THREE.SphereGeometry(0.2, 16, 16);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x00aaff, metalness: 0.8, roughness: 0.2 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  agentGroup.add(body);

  const eyeGeo = new THREE.BoxGeometry(0.15, 0.05, 0.1);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x00ff00, emissive: 0x00ff00, emissiveIntensity: 0.8 });
  const eye = new THREE.Mesh(eyeGeo, eyeMat);
  eye.position.set(0, 0.05, 0.15);
  agentGroup.add(eye);

  const antennaGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.2);
  const antennaMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa });
  const antenna = new THREE.Mesh(antennaGeo, antennaMat);
  antenna.position.set(0, 0.25, 0);
  agentGroup.add(antenna);

  agentGroup.userData = {
    interactable: true,
    type: 'agent',
    name: 'Agente Ayudante',
    hint: 'Hablar con el agente',
    timeOffset: Math.random() * 100
  };
  scene.add(agentGroup);
  interactableObjects.push(agentGroup);

  // Desk with legs

  const deskGroup = new THREE.Group();
  deskGroup.position.set(4, 0, 4);
  scene.add(deskGroup);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.7 });
  const deskTopGeo = new THREE.BoxGeometry(1.5, 0.05, 0.7);
  const deskTop = new THREE.Mesh(deskTopGeo, woodMat);
  deskTop.position.y = 0.75;
  deskGroup.add(deskTop);
  collisionObjects.push(deskTop);

  const legGeo = new THREE.BoxGeometry(0.05, 0.75, 0.05);
  const legPositions = [
    [-0.7, 0.375, -0.3], [0.7, 0.375, -0.3],
    [-0.7, 0.375, 0.3], [0.7, 0.375, 0.3]
  ];
  legPositions.forEach(pos => {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(pos[0], pos[1], pos[2]);
    deskGroup.add(leg);
  });

  // Computer Monitor
  const monitorBase = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.2), new THREE.MeshStandardMaterial({ color: 0x111111 }));
  monitorBase.position.set(0, 0.78, -0.1);
  deskGroup.add(monitorBase);
  
  const monitorStand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15), new THREE.MeshStandardMaterial({ color: 0x333333 }));
  monitorStand.position.set(0, 0.85, -0.1);
  deskGroup.add(monitorStand);

  const monitorScreen = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.35, 0.02), new THREE.MeshStandardMaterial({ color: 0x050505 }));
  monitorScreen.position.set(0, 0.95, -0.08);
  deskGroup.add(monitorScreen);

  // Keyboard
  const keyboard = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.01, 0.15), new THREE.MeshStandardMaterial({ color: 0x222222 }));
  keyboard.position.set(0, 0.78, 0.15);
  deskGroup.add(keyboard);

  // Mouse
  const pcMouse = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.08), new THREE.MeshStandardMaterial({ color: 0x111111 }));
  pcMouse.position.set(0.3, 0.78, 0.15);
  deskGroup.add(pcMouse);

  // Drawer with handle
  const drawerGroup = new THREE.Group();
  drawerGroup.position.set(4, 0.6, 4);
  scene.add(drawerGroup);

  const drawerGeo = new THREE.BoxGeometry(0.6, 0.2, 0.6);
  const drawer = new THREE.Mesh(drawerGeo, new THREE.MeshStandardMaterial({ color: 0x5c3a21 }));
  drawer.name = "Cajón del Escritorio";
  drawer.userData = { 
    interactable: true, 
    requires: "Llave Pequeña", 
    solved: false,
    type: 'drawer',
    name: 'Cajón'
  };
  drawerGroup.add(drawer);
  interactableObjects.push(drawer);

  const handleGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.1);
  const handle = new THREE.Mesh(handleGeo, new THREE.MeshStandardMaterial({ color: 0xDAA520 }));
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0, 0, 0.31);
  drawer.add(handle);

  // Meeting Area (Center)
  const meetingGroup = new THREE.Group();
  meetingGroup.position.set(0, 0, 0);
  scene.add(meetingGroup);

  // Sofa (3 seater)
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.9 });
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2, 0.3, 0.8), sofaMat);
  sofaBase.position.set(0, 0.15, -1.5);
  meetingGroup.add(sofaBase);
  collisionObjects.push(sofaBase);

  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2, 0.6, 0.2), sofaMat);
  sofaBack.position.set(0, 0.6, -1.8);
  meetingGroup.add(sofaBack);
  collisionObjects.push(sofaBack);

  const armRestL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.8), sofaMat);
  armRestL.position.set(-0.9, 0.4, -1.5);
  meetingGroup.add(armRestL);

  const armRestR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.8), sofaMat);
  armRestR.position.set(0.9, 0.4, -1.5);
  meetingGroup.add(armRestR);

  // Single Seater Sofa
  const singleSofaGroup = new THREE.Group();
  singleSofaGroup.position.set(-1.5, 0, 0);
  singleSofaGroup.rotation.y = Math.PI / 2;
  meetingGroup.add(singleSofaGroup);

  const sSofaBase = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.3, 0.8), sofaMat);
  sSofaBase.position.y = 0.15;
  singleSofaGroup.add(sSofaBase);
  collisionObjects.push(sSofaBase);

  const sSofaBack = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.2), sofaMat);
  sSofaBack.position.set(0, 0.6, -0.3);
  singleSofaGroup.add(sSofaBack);
  collisionObjects.push(sSofaBack);

  const sArmRestL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.8), sofaMat);
  sArmRestL.position.set(-0.3, 0.4, 0);
  singleSofaGroup.add(sArmRestL);

  const sArmRestR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.8), sofaMat);
  sArmRestR.position.set(0.3, 0.4, 0);
  singleSofaGroup.add(sArmRestR);

  // Central Coffee Table (Glass)
  const tableGroup = new THREE.Group();
  tableGroup.position.set(0, 0, 0);
  meetingGroup.add(tableGroup);

  const glassMat = new THREE.MeshPhysicalMaterial({ 
    color: 0xffffff, transmission: 0.9, opacity: 1, transparent: true, roughness: 0.1, ior: 1.5 
  });
  const glassTop = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.8), glassMat);
  glassTop.position.set(0, 0.4, 0);
  tableGroup.add(glassTop);
  collisionObjects.push(glassTop);

  const tableLegMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.8, roughness: 0.2 });
  const tableLegGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.4);
  const tLegPositions = [
    [-0.5, 0.2, -0.3], [0.5, 0.2, -0.3],
    [-0.5, 0.2, 0.3], [0.5, 0.2, 0.3]
  ];
  tLegPositions.forEach(pos => {
    const leg = new THREE.Mesh(tableLegGeo, tableLegMat);
    leg.position.set(pos[0], pos[1], pos[2]);
    tableGroup.add(leg);
  });

  // Rug (Interactable)
  const rugTexture = createRugTexture();
  const rugGeo = new THREE.PlaneGeometry(3, 3);
  const rugMat = new THREE.MeshStandardMaterial({ map: rugTexture, roughness: 1 });
  const rug = new THREE.Mesh(rugGeo, rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.01, 0);
  rug.name = "Alfombra";
  rug.userData = { 
    interactable: true, 
    type: 'rug', 
    name: 'Alfombra', 
    hint: 'Parece que se puede levantar...',
    solved: false
  };
  scene.add(rug);
  interactableObjects.push(rug);

  // Totem Slot (Under rug)
  const slotGeo = new THREE.CircleGeometry(0.2, 8);
  const slotMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  const slot = new THREE.Mesh(slotGeo, slotMat);
  slot.rotation.x = -Math.PI / 2;
  slot.position.set(0, 0.005, 0);
  slot.name = "totemSlot";
  slot.visible = false;
  slot.userData = { 
    interactable: false, // Only interactable via dropping
    solved: false, 
    name: 'Ranura Octogonal',
    hint: 'Encaja perfectamente con el tótem.'
  };
  scene.add(slot);
  collisionObjects.push(slot);

  // Hidden Button under desk
  const buttonGroup = new THREE.Group();
  buttonGroup.position.set(4, 0.7, 4); // Under desk top
  scene.add(buttonGroup);

  const btnGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.02);
  const btnMat = new THREE.MeshStandardMaterial({ color: 0xff0000 });
  const hiddenBtn = new THREE.Mesh(btnGeo, btnMat);
  hiddenBtn.rotation.x = Math.PI; // Pointing down
  hiddenBtn.name = "hiddenButton";
  hiddenBtn.userData = { 
    interactable: true, 
    type: 'button', 
    name: 'Botón Oculto',
    puzzleId: 'demo_simpleButton', // Reuse logic or create new
    hint: 'Un botón escondido...'
  };
  buttonGroup.add(hiddenBtn);
  interactableObjects.push(hiddenBtn);

  // Desk "Look Under" trigger
  const lookTriggerGeo = new THREE.BoxGeometry(1.5, 0.1, 0.7);
  const lookTrigger = new THREE.Mesh(lookTriggerGeo, new THREE.MeshStandardMaterial({ visible: false }));
  lookTrigger.position.set(4, 0.4, 4);
  lookTrigger.userData = { 
    interactable: true, 
    type: 'lookUnder', 
    name: 'Debajo del Escritorio',
    hint: 'Mirar debajo del escritorio'
  };
  scene.add(lookTrigger);
  interactableObjects.push(lookTrigger);

  // More Bookshelves
  const createBookshelf = (x: number, z: number, rotY: number) => {
    const shelfGroup = new THREE.Group();
    shelfGroup.position.set(x, 0, z);
    shelfGroup.rotation.y = rotY;
    scene.add(shelfGroup);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x4d2a15 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.5, 0.1), frameMat);
    back.position.y = 1.25;
    shelfGroup.add(back);
    collisionObjects.push(back);

    const sidesGeo = new THREE.BoxGeometry(0.1, 2.5, 0.4);
    const leftSide = new THREE.Mesh(sidesGeo, frameMat);
    leftSide.position.set(-0.75, 1.25, 0.15);
    shelfGroup.add(leftSide);
    collisionObjects.push(leftSide);

    const rightSide = new THREE.Mesh(sidesGeo, frameMat);
    rightSide.position.set(0.75, 1.25, 0.15);
    shelfGroup.add(rightSide);
    collisionObjects.push(rightSide);

    for (let i = 0; i < 5; i++) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.35), frameMat);
      shelf.position.set(0, 0.2 + i * 0.5, 0.15);
      shelfGroup.add(shelf);
      collisionObjects.push(shelf);
    }
  };

  createBookshelf(-5.5, -5.5, Math.PI / 2);
  createBookshelf(-5.5, 5.5, Math.PI / 2);
  createBookshelf(5.5, -5.5, -Math.PI / 2);
  createBookshelf(5.5, 5.5, -Math.PI / 2);

  // Pressure Plate
  const plateGeo = new THREE.BoxGeometry(0.8, 0.02, 0.8);
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.position.set(-2, 0.01, -2);
  plate.name = "pressurePlate";
  plate.userData = { 
    interactable: true, 
    solved: false, 
    name: 'Placa de Presión',
    hint: 'Parece que necesita algo pesado encima...'
  };
  scene.add(plate);
  collisionObjects.push(plate);
  interactableObjects.push(plate);

  // Items
  const createKeyMesh = (color: number) => {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.8, roughness: 0.2 });
    
    const head = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.015, 8, 16), mat);
    head.position.set(0, 0, -0.06);
    group.add(head);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.15), mat);
    shaft.rotation.x = Math.PI / 2;
    group.add(shaft);

    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, 0.02), mat);
    tooth1.position.set(0, -0.02, 0.04);
    group.add(tooth1);
    
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.02), mat);
    tooth2.position.set(0, -0.015, 0.07);
    group.add(tooth2);

    group.scale.set(1.5, 1.5, 1.5);
    return group;
  };

  const createFlashlightMesh = () => {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.5 });
    const lensMat = new THREE.MeshStandardMaterial({ color: 0x8A2BE2, emissive: 0x8A2BE2, emissiveIntensity: 0.5 });
    
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.15), bodyMat);
    body.rotation.x = Math.PI / 2;
    group.add(body);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.05), bodyMat);
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 0, 0.1);
    group.add(head);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.01), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0, 0.125);
    group.add(lens);

    group.scale.set(1.5, 1.5, 1.5);
    return group;
  };

  const createScrewdriverMesh = () => {
    const group = new THREE.Group();
    const handleMat = new THREE.MeshStandardMaterial({ color: 0xffaa00 });
    const shaftMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.1 });
    
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.1), handleMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0, -0.05);
    group.add(handle);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.1), shaftMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, 0, 0.05);
    group.add(shaft);

    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.002, 0.02), shaftMat);
    tip.position.set(0, 0, 0.11);
    group.add(tip);

    group.scale.set(1.5, 1.5, 1.5);
    return group;
  };

  const createItem = (name: string, pos: THREE.Vector3, color: number, visible = true) => {
    let mesh: THREE.Object3D;

    if (name.includes('Llave')) {
      mesh = createKeyMesh(color);
      mesh.rotation.y = Math.random() * Math.PI;
    } else if (name === 'Linterna UV') {
      mesh = createFlashlightMesh();
      mesh.rotation.y = Math.random() * Math.PI;
    } else if (name === 'Destornillador') {
      mesh = createScrewdriverMesh();
      mesh.rotation.y = Math.random() * Math.PI;
    } else {
      const geo = new THREE.SphereGeometry(0.1, 16, 8);
      const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5 });
      mesh = new THREE.Mesh(geo, mat);
    }
    
    // Expert Mode: All items on floor
    if (difficulty === 'Experto' && visible) {
      mesh.position.set(Math.random() * 4 - 2, 0.1, Math.random() * 4 - 2);
    } else {
      mesh.position.copy(pos);
    }
    
    mesh.name = name;
    mesh.visible = visible;
    mesh.userData = { interactable: true, type: 'item', itemName: name, name: name };
    scene.add(mesh);
    interactableObjects.push(mesh);
    return mesh;
  };

  // Placing items on surfaces
  createItem('Llave Pequeña', new THREE.Vector3(4, 0.85, 4), 0xDAA520, false); 
  createItem('Linterna UV', new THREE.Vector3(0, 0.45, 0), 0x8A2BE2); 
  createItem('Llave Dorada', new THREE.Vector3(-5.5, 1.3, -3), 0xFFD700, false); 
  createItem('Destornillador', new THREE.Vector3(4, 0.65, 4), 0x708090, false); 
  createItem('Llave Maestra', new THREE.Vector3(-3.0, 1.4, -5.5), 0xFFFFFF, false); 

  // Air Vent
  const ventGeo = new THREE.PlaneGeometry(0.4, 0.3);
  const vent = new THREE.Mesh(ventGeo, new THREE.MeshStandardMaterial({ color: 0xcccccc }));
  vent.position.set(0, ROOM_SIZE.height - 0.3, ROOM_SIZE.depth / 2 - 0.1);
  vent.name = "Rejilla de Ventilación";
  vent.userData = { 
    interactable: true, 
    requires: "Destornillador", 
    solved: false,
    type: 'vent',
    name: 'Rejilla'
  };
  scene.add(vent);
  interactableObjects.push(vent);
};
