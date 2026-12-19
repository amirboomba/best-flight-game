const THREE = window.THREE;
import { COLORS } from './config.js';

/** Build the player's stylised single-engine courier plane and its propeller. */
export function createAircraft() {
  const plane = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: COLORS.plane, roughness: 0.55, metalness: 0.12, flatShading: true });
  const accentMat = new THREE.MeshStandardMaterial({ color: COLORS.planeAccent, roughness: 0.6, flatShading: true });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x24313d, roughness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x4d9fc7, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.72 });

  const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(1.25, 7.4, 6, 10), bodyMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.z = -0.4;
  plane.add(fuselage);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.2, 10), bodyMat);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -5.6;
  plane.add(nose);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(15, 0.38, 3.2), bodyMat);
  wing.position.set(0, -0.15, -0.4);
  plane.add(wing);
  const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(15.1, 0.12, 0.55), accentMat);
  wingStripe.position.set(0, 0.08, -0.8);
  plane.add(wingStripe);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.3, 2.0), bodyMat);
  tail.position.set(0, 0.25, 3.25);
  plane.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.5, 2.4), accentMat);
  fin.position.set(0, 1.45, 3.4);
  plane.add(fin);

  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
  canopy.scale.set(1, 0.65, 2.2);
  canopy.position.set(0, 0.85, -1.1);
  plane.add(canopy);

  // Cockpit furniture: visible from the cockpit camera, a dark panel and two canopy bows.
  const dash = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.5, 1.3), darkMat);
  dash.position.set(0, 0.42, -1.9);
  plane.add(dash);
  const glare = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 0.55),
    new THREE.MeshBasicMaterial({ color: 0x111e29, side: THREE.DoubleSide })
  );
  glare.rotation.x = -0.42;
  glare.position.set(0, 0.72, -2.55);
  plane.add(glare);
  for (const x of [-1.15, 1.15]) {
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.1), darkMat);
    bow.position.set(x, 1.05, -0.8);
    plane.add(bow);
  }

  const wheelGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.32, 10);
  for (const x of [-1.6, 1.6]) {
    const wheel = new THREE.Mesh(wheelGeo, darkMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, -1.35, 0.4);
    plane.add(wheel);
  }

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.5, 8), darkMat);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = -6.5;
  plane.add(hub);
  const prop = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.6, 0.12), new THREE.MeshStandardMaterial({ color: COLORS.prop, roughness: 0.5 }));
  prop.add(blade);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 0.12), new THREE.MeshStandardMaterial({ color: COLORS.prop, roughness: 0.5 }));
  prop.add(blade2);
  prop.position.z = -6.8;
  plane.add(prop);

  // Nav lights read clearly in screenshots and at dusk.
  for (const [x, color] of [[-7.4, 0xff5a5a], [7.4, 0x6bff8c]]) {
    const nav = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), new THREE.MeshBasicMaterial({ color }));
    nav.position.set(x, 0, -0.4);
    plane.add(nav);
  }

  plane.userData.prop = prop;
  return plane;
}
