import { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { allPuzzles, setupRoom, interactableObjects, collisionObjects, INTERACTION_DISTANCE } from '../gameLogic';
import { audioService } from '../services/audioService';

const GameCanvas = forwardRef(({ onPickup, onCarry, onMessage, onTooltip, inventory, selectedItem, carriedItem, onPuzzleSolved, onInteract, onPause, difficulty, onRemoveFromInventory, isMobile }: { 
  onPickup: (item: string) => void, 
  onCarry: (item: string | null) => void,
  onMessage: (msg: string | null) => void, 
  onTooltip: (msg: string | null) => void,
  inventory: string[],
  selectedItem: string | null,
  carriedItem: string | null,
  onPuzzleSolved: (id: string) => void,
  onInteract: (id: string, obj: any) => void,
  onPause: () => void,
  difficulty: number,
  onRemoveFromInventory: (item: string) => void,
  isMobile?: boolean
}, ref) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<PointerLockControls | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const carriedGroupRef = useRef<THREE.Group | null>(null);
  const touchRotationRef = useRef({ x: 0, y: 0 });
  const interactionHandlerRef = useRef<() => void>(() => {});
  const joystickDataRef = useRef<{ x: number, y: number } | null>(null);

  const propsRef = useRef({ onPickup, onCarry, onMessage, onTooltip, inventory, selectedItem, carriedItem, onPuzzleSolved, onInteract, onPause, difficulty, onRemoveFromInventory, isMobile });
  useEffect(() => {
    propsRef.current = { onPickup, onCarry, onMessage, onTooltip, inventory, selectedItem, carriedItem, onPuzzleSolved, onInteract, onPause, difficulty, onRemoveFromInventory, isMobile };
  }, [onPickup, onCarry, onMessage, onTooltip, inventory, selectedItem, carriedItem, onPuzzleSolved, onInteract, onPause, difficulty, onRemoveFromInventory, isMobile]);

  useImperativeHandle(ref, () => ({
    lock: () => {
      if (!isMobile) controlsRef.current?.lock();
    },
    unlock: () => {
      if (!isMobile) controlsRef.current?.unlock();
    },
    handleInteraction: () => {
      interactionHandlerRef.current();
    },
    setJoystickData: (data: { x: number, y: number } | null) => {
      joystickDataRef.current = data;
    }
  }));

  useEffect(() => {
    if (carriedGroupRef.current) {
      carriedGroupRef.current.clear();
      if (carriedItem) {
        // Determine visual based on item name
        let color = 0x00ffff;
        let geo: THREE.BufferGeometry = new THREE.BoxGeometry(0.15, 0.15, 0.15);

        if (carriedItem.includes('Llave')) {
          color = 0xDAA520;
          geo = new THREE.BoxGeometry(0.05, 0.2, 0.05);
        } else if (carriedItem === 'Tótem Octogonal') {
          color = 0x00ffff;
          geo = new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8);
        } else if (carriedItem === 'Linterna UV') {
          color = 0x8A2BE2;
          geo = new THREE.CylinderGeometry(0.03, 0.03, 0.2);
        } else if (carriedItem === 'Destornillador') {
          color = 0x708090;
          geo = new THREE.CylinderGeometry(0.01, 0.01, 0.25);
        }

        const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(0, -0.2, -0.4); // Position relative to camera - exactly at pointer center
        if (carriedItem.includes('Llave') || carriedItem === 'Destornillador' || carriedItem === 'Tótem Octogonal') {
          mesh.rotation.x = Math.PI / 2;
        }
        
        // Simple "hand" or "glove" visual
        const handGeo = new THREE.BoxGeometry(0.1, 0.05, 0.2);
        const handMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
        const hand = new THREE.Mesh(handGeo, handMat);
        hand.position.set(0.15, -0.25, -0.3);
        hand.rotation.set(0.2, -0.1, 0);
        
        carriedGroupRef.current.add(mesh);
        carriedGroupRef.current.add(hand);
      }
    }
  }, [carriedItem]);

  useEffect(() => {
    if (!mountRef.current) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x0a0a0a);

    const camera = new THREE.PerspectiveCamera(75, mountRef.current.clientWidth / mountRef.current.clientHeight, 0.1, 1000);
    cameraRef.current = camera;
    camera.position.set(0, 1.8, 4);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.shadowMap.enabled = true;
    
    mountRef.current.innerHTML = '';
    mountRef.current.appendChild(renderer.domElement);

    const controls = new PointerLockControls(camera, document.body);
    controlsRef.current = controls;
    
    controls.addEventListener('unlock', () => {
      if (camera.position.y < 0.5) {
        camera.position.y = 1.8;
        camera.rotation.set(0, 0, 0);
      }
      onPause();
    });

    // Carried Item Visual Group
    const carriedGroup = new THREE.Group();
    carriedGroupRef.current = carriedGroup;
    camera.add(carriedGroup);
    scene.add(camera);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    scene.add(ambientLight);

    const spotLight = new THREE.SpotLight(0xffffff, 1);
    spotLight.position.set(0, 3, 0);
    spotLight.angle = Math.PI / 4;
    spotLight.penumbra = 0.1;
    spotLight.decay = 2;
    spotLight.distance = 20;
    spotLight.castShadow = true;
    scene.add(spotLight);

    // Setup Room and Puzzles
    setupRoom(scene, difficulty);
    allPuzzles.forEach(puzzle => {
      puzzle.setup(scene);
    });

    // Resize handling
    const resizeObserver = new ResizeObserver(entries => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
      }
    });
    resizeObserver.observe(mountRef.current);

    // Player Movement State
    const keys = { 
      w: false, a: false, s: false, d: false,
      ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false 
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key in keys) keys[e.key as keyof typeof keys] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key in keys) keys[e.key as keyof typeof keys] = false;
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);

    const checkInteraction = () => {
      const { isMobile, selectedItem, carriedItem, onMessage, onInteract, onPuzzleSolved, onRemoveFromInventory, onCarry } = propsRef.current;
      if (!isMobile && !controls.isLocked) return;
      
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(interactableObjects);
      
      // 1. Try interaction first (even if carrying)
      if (intersects.length > 0 && intersects[0].distance < INTERACTION_DISTANCE) {
        let obj = intersects[0].object;
        let userData = obj.userData;
        
        // Traverse up to find interactable parent if needed
        while (obj.parent && !userData.interactable && obj.parent.type !== 'Scene') {
          obj = obj.parent;
          userData = obj.userData;
        }

        if (userData.interactable) {
          // If it's a puzzle/object
          const puzzleId = userData.puzzleId;
          const puzzle = allPuzzles.find(p => p.id === puzzleId);
          
          if (puzzle) {
            // If it requires an item
            if (userData.requires) {
              if (selectedItem === userData.requires) {
                puzzle.interact(obj, selectedItem);
                if (!userData.solved) {
                  userData.solved = true;
                  onPuzzleSolved(userData.puzzleId);
                  onMessage(`¡Has usado ${selectedItem} con éxito!`);
                  onRemoveFromInventory(selectedItem);
                  audioService.play('success');
                  return;
                }
              } else {
                onMessage(`Necesitas usar: ${userData.requires}`);
                audioService.play('error');
                return;
              }
            } else {
              // No item required
              puzzle.interact(obj, selectedItem);
              audioService.play('click');
              if (puzzle.checkSolution && !userData.solved) {
                onInteract(userData.puzzleId, obj);
                return;
              }
              if (userData.type !== 'item') return; 
            }
          }

          // If it's a pickable item
          if (userData.type === 'item') {
            if (carriedItem) {
              onMessage("Ya llevas un objeto. Guárdalo pulsando 'I'.");
              audioService.play('error');
              return;
            }
            onCarry(userData.itemName);
            audioService.play('pickup');
            onMessage(`Llevas: ${userData.itemName}. Pulsa 'I' para guardarlo.`);
            scene.remove(obj);
            const index = interactableObjects.indexOf(obj);
            if (index > -1) interactableObjects.splice(index, 1);
            return;
          }

          // Other interactions (Drawer, Vent, Rug, LookUnder, etc.)
          if (userData.requires && !puzzle) {
            if (selectedItem === userData.requires) {
              userData.solved = true;
              audioService.play('success');
              onRemoveFromInventory(selectedItem);
              
              if (userData.type === 'drawer') {
                obj.position.z += 0.3; // Open drawer
                onMessage("¡Has abierto el cajón del escritorio! Había algo oculto...");
                const hiddenItem = scene.getObjectByName('Destornillador');
                if (hiddenItem) {
                  hiddenItem.visible = true;
                  hiddenItem.position.set(obj.position.x, obj.position.y + 0.1, obj.position.z);
                  // Refresh bounds
                  hiddenItem.updateMatrixWorld();
                }
              } else if (userData.type === 'vent') {
                obj.visible = false; // Remove vent cover
                onMessage("Has desatornillado la rejilla de ventilación.");
                // Ensure UV light text can be seen by disabling occlusion
                scene.traverse(child => {
                  if (child.name === 'demo_uvMessage_Plane') {
                    child.position.z += 0.05; // pull slightly so it isn't completely hidden
                  }
                });
              } else if (userData.type === 'slot' || obj.name === 'totemSlot') {
                // Not standard interaction because drops handle totem slot, but we can catch click too!
              }
              return;
            } else {
              onMessage(`Pista: Se necesita ${userData.requires}`);
              audioService.play('error');
              return;
            }
          }

          if (userData.type === 'agent') {
            const hints = [
              "¡Hola! Soy tu asistente. Busca pistas en los cuadros.",
              "Esa alfombra parece sospechosa... ¿Qué habrá debajo?",
              "He oído que el escritorio tiene un cajón secreto.",
              "La luz ultravioleta revela cosas invisibles a simple vista.",
              "El código de la caja fuerte está escondido en la habitación."
            ];
            const randomHint = hints[Math.floor(Math.random() * hints.length)];
            onMessage(`Agente: "${randomHint}"`);
            audioService.play('success');
            return;
          }

          if (userData.type === 'rug') {
            if (userData.solved) return;
            userData.solved = true;
            audioService.play('click');
            obj.position.x += 2; // Move rug
            obj.rotation.z = Math.PI / 4;
            const slot = scene.getObjectByName('totemSlot');
            if (slot) {
              slot.visible = true;
              slot.userData.interactable = true;
            }
            onMessage("Has levantado la alfombra. ¡Hay una ranura debajo!");
            return;
          }

          if (userData.type === 'lookUnder') {
            controls.unlock();
            audioService.play('click');
            camera.position.set(obj.position.x, 0.3, obj.position.z);
            camera.rotation.set(Math.PI / 4, 0, 0);
            onMessage("Mirando debajo... Pulsa ESC para volver.");
            return;
          }
        }
      }

      // 2. If no interaction, try to place/drop carried item
      if (carriedItem) {
        const DIST_PLACE = INTERACTION_DISTANCE * 1.5;
        const placeRaycaster = new THREE.Raycaster();
        placeRaycaster.setFromCamera(mouse, camera);
        placeRaycaster.far = DIST_PLACE;
        
        const hits = placeRaycaster.intersectObjects(collisionObjects);
        let placed = false;

        if (hits.length > 0) {
          const hit = hits[0];
          const target = hit.object;
          
          // More lenient surface check
          if (hit.face && hit.face.normal.y > 0.5) {
            const itemNameDrop = carriedItem;

            if (target.name === 'pressurePlate' || target.name === 'totemSlot' || (target as any).parent?.name === 'totemSlot' || (target as any).parent?.userData?.type === 'slot') {
              if (itemNameDrop === 'Tótem Octogonal' || itemNameDrop === 'Cubo Cian') {
                
                // Actual target might be child mesh of slot group or slot itself
                let slotObject = target.name === 'totemSlot' ? target : (target as any).parent || target;
                if (!slotObject.userData.solved) {
                  slotObject.userData.solved = true;
                  if (slotObject.name === 'pressurePlate') slotObject.position.y -= 0.02;
                  
                  if (slotObject.material) {
                    slotObject.material = (slotObject.material as THREE.MeshStandardMaterial).clone();
                    (slotObject.material as THREE.MeshStandardMaterial).color.set(0x44aa44);
                  }
                  
                  onMessage(`¡El ${slotObject.userData.name || 'mecanismo'} se ha activado! La Llave Dorada se reveló.`);
                  onPuzzleSolved(slotObject.name || 'totemSlot');
                  
                  // Reveal item instead of creating dropping generic mesh
                  const keyItem = scene.getObjectByName('Llave Dorada');
                  if (keyItem) {
                    keyItem.visible = true;
                    // Move it near the slot
                    keyItem.position.set(slotObject.position.x, slotObject.position.y + 0.2, slotObject.position.z + 0.5);
                  }
                  
                  // Consume totem
                  onCarry(''); 
                  onRemoveFromInventory(itemNameDrop);
                  audioService.play('success');
                  
                  // Visually add the totem at the slot exactly
                  const totemMat = new THREE.MeshStandardMaterial({ color: 0x00ffff, emissive: 0x00ffff, emissiveIntensity: 0.2 });
                  const totemMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 8), totemMat);
                  totemMesh.position.copy(slotObject.position);
                  totemMesh.position.y += 0.15;
                  scene.add(totemMesh);
                  
                  placed = true;
                  return;
                }
              }
            }

            // Normal drop on floor
            onCarry(''); 
            onRemoveFromInventory(itemNameDrop);
            onMessage(`Has dejado ${itemNameDrop}`);
            audioService.play('drop');
            
            // Generate mesh based on item
            let color = 0x00ffff;
            if (itemNameDrop.includes('Llave Dorada')) color = 0xFFD700;
            else if (itemNameDrop.includes('Llave Maestra')) color = 0xFFFFFF;
            else if (itemNameDrop.includes('Llave Pequeña')) color = 0xDAA520;
            
            let meshObject: THREE.Object3D;

            if (itemNameDrop.includes('Llave')) {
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
              meshObject = group;
            } else if (itemNameDrop === 'Linterna UV') {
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
              meshObject = group;
            } else if (itemNameDrop === 'Destornillador') {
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
              meshObject = group;
            } else {
              const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.1 });
              meshObject = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 8), mat);
            }

            meshObject.position.copy(hit.point).add(new THREE.Vector3(0, 0.1, 0));
            if (itemNameDrop.includes('Llave') || itemNameDrop === 'Destornillador') {
              meshObject.rotation.y = Math.random() * Math.PI;
              meshObject.rotation.x = Math.PI / 2;
            }
            meshObject.name = itemNameDrop;
            meshObject.userData = { type: 'item', itemName: itemNameDrop, name: itemNameDrop, interactable: true };
            scene.add(meshObject);
            interactableObjects.push(meshObject);

            placed = true;
          }
        }

        if (!placed) {
          onMessage("No puedes dejar el objeto aquí.");
        }
      }
    };
    interactionHandlerRef.current = checkInteraction;

    const onClick = () => {
      checkInteraction();
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!propsRef.current.isMobile) return;
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        // Only if touching right half of screen
        if (touch.clientX > window.innerWidth / 2) {
          const movementX = touch.clientX - (touchRotationRef.current.x || touch.clientX);
          const movementY = touch.clientY - (touchRotationRef.current.y || touch.clientY);
          
          camera.rotation.y -= movementX * 0.005;
          camera.rotation.x -= movementY * 0.005;
          camera.rotation.x = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, camera.rotation.x));
          
          touchRotationRef.current = { x: touch.clientX, y: touch.clientY };
        }
      }
    };

    const onTouchEnd = () => {
      touchRotationRef.current = { x: 0, y: 0 };
    };

    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onTouchEnd);
    document.addEventListener('click', onClick);

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2(0, 0); // Center of screen

    const animate = () => {
      requestAnimationFrame(animate);

      // Movement
      const speed = 0.1;
      const moveDirection = new THREE.Vector3();
      const { isMobile, carriedItem, onTooltip, selectedItem } = propsRef.current;
      const joystickData = joystickDataRef.current;
      
      if (!isMobile) {
        moveDirection.z = (Number(keys.w) || Number(keys.ArrowUp)) - (Number(keys.s) || Number(keys.ArrowDown));
        moveDirection.x = (Number(keys.d) || Number(keys.ArrowRight)) - (Number(keys.a) || Number(keys.ArrowLeft));
      } else if (joystickData) {
        moveDirection.x = joystickData.x;
        moveDirection.z = joystickData.y;
      }
      
      moveDirection.normalize();
      
      if (moveDirection.length() > 0) {
        // Simple collision detection
        const nextPos = camera.position.clone();
        
        // Forward/Backward
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        forward.y = 0;
        forward.normalize();
        
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
        right.y = 0;
        right.normalize();

        const moveVector = new THREE.Vector3()
          .addScaledVector(forward, moveDirection.z * speed)
          .addScaledVector(right, moveDirection.x * speed);

        // Check for collisions in movement direction
        const collisionRaycaster = new THREE.Raycaster(camera.position, moveVector.clone().normalize(), 0, 0.5);
        const collisions = collisionRaycaster.intersectObjects(collisionObjects);

        if (collisions.length === 0) {
          camera.position.add(moveVector);
        }
      }

      // Interaction Check
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(interactableObjects);
      
      // Animate Agent
      const agent = scene.getObjectByName('HelperAgent');
      if (agent) {
        const time = Date.now() * 0.001;
        const offset = agent.userData.timeOffset || 0;
        agent.position.y = 1.5 + Math.sin(time * 2 + offset) * 0.1;
        // Make agent look at player
        agent.lookAt(camera.position.x, agent.position.y, camera.position.z);
      }

      if (carriedItem) {
        onTooltip(`Llevando: ${carriedItem}. Click para colocar.`);
        document.body.style.cursor = 'pointer';
      } else if (intersects.length > 0 && intersects[0].distance < INTERACTION_DISTANCE) {
        const obj = intersects[0].object;
        const data = obj.userData;
        
        let hint = data.hint || data.name || "Interactuar";
        if (data.requires && selectedItem !== data.requires) {
          hint = `Necesitas: ${data.requires}`;
        } else if (data.requires && selectedItem === data.requires) {
          hint = `Usar ${selectedItem} en ${data.name}`;
        }

        onTooltip(hint);
        document.body.style.cursor = 'pointer';
      } else {
        onTooltip(null);
        document.body.style.cursor = 'default';
      }

      // Update visuals for solved puzzles
      interactableObjects.forEach(obj => {
        if (obj.userData.solved) {
          if (obj.userData.puzzleId === 'demo_2DPuzzleTrigger') {
            // Reveal Llave Dorada
            const key = scene.getObjectByName('Llave Dorada');
            if (key && !key.visible) {
              key.visible = true;
              key.position.set(obj.position.x + 0.2, obj.position.y, obj.position.z);
            }
          } else if (obj.name === 'pressurePlate') {
            // Reveal Llave Pequeña
            const key = scene.getObjectByName('Llave Pequeña');
            if (key && !key.visible) {
              key.visible = true;
            }
          } else if (obj.userData.puzzleId === 'demo_comboLock') {
            // Reveal Llave Maestra
            const key = scene.getObjectByName('Llave Maestra');
            if (key && !key.visible) {
              key.visible = true;
              key.position.set(obj.position.x, obj.position.y, obj.position.z + 0.4);
            }
          }
        }
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('click', onClick);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', onTouchEnd);
      resizeObserver.disconnect();
      allPuzzles.forEach(puzzle => puzzle.cleanup(scene));
      renderer.dispose();
      mountRef.current?.removeChild(renderer.domElement);
    };
  }, [difficulty]); // Only recreate scene if difficulty changes

  return <div ref={mountRef} className="w-full h-full" />;
});

export default GameCanvas;
