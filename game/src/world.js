const THREE = window.THREE;

const tmpColor = new THREE.Color();

/** Build a coherent island archipelago: water, beaches, hills, pine ridges and a runway. */
export function createWorld(scene) {
  const world = new THREE.Group();
  scene.add(world);

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(12000, 12000),
    new THREE.MeshStandardMaterial({ color: 0x1f6698, roughness: 0.55, metalness: 0.05 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.45;
  world.add(water);

  function island(cx, cz, sx, sz, height, seed) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);
    const segments = 22;
    const geo = new THREE.PlaneGeometry(sx, sz, segments, segments);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i); const z = pos.getZ(i);
      const nx = x / (sx / 2); const nz = z / (sz / 2);
      const d = Math.min(1, Math.sqrt(nx * nx + nz * nz));
      const ridge = Math.sin(nx * 5.3 + seed) * Math.cos(nz * 4.1 - seed * 0.7) * 0.18;
      const h = (1 - d * d) * height * (0.75 + ridge) - 0.25;
      pos.setY(i, Math.max(-0.35, h));
    }
    geo.computeVertexNormals();
    const colors = [];
    for (let i = 0; i < pos.count; i += 1) {
      const y = pos.getY(i);
      if (y < 0.15) tmpColor.setHex(0xbfae74);
      else if (y < height * 0.45) tmpColor.setHex(0x4d8942);
      else if (y < height * 0.8) tmpColor.setHex(0x74716c);
      else tmpColor.setHex(0xe9eef3);
      colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }));
    group.add(mesh);

    // Pine cones on the middle slopes: cheap, readable silhouettes.
    const pineGeo = new THREE.ConeGeometry(6, 22, 6);
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x255a35, roughness: 1, flatShading: true });
    const trunkGeo = new THREE.CylinderGeometry(1.2, 1.4, 6, 5);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a3d2a, roughness: 1 });
    const count = 18 + Math.floor(height / 8);
    for (let i = 0; i < count; i += 1) {
      const a = (i * 2.399) + seed;
      const r = sx * (0.12 + 0.28 * ((i % 7) / 7));
      const px = Math.cos(a) * r;
      const pz = Math.sin(a) * r * (sz / sx);
      const hill = Math.max(0, height * (0.35 + 0.25 * Math.sin(a * 2)));
      const pine = new THREE.Mesh(pineGeo, pineMat);
      pine.position.set(px, hill + 11, pz);
      group.add(pine);
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.set(px, hill + 3, pz);
      group.add(trunk);
    }
    world.add(group);
    return group;
  }

  island(0, -900, 2200, 2200, 150, 0.4);
  island(-1700, -2600, 1400, 1700, 210, 1.7);
  island(1650, -3200, 1500, 1900, 260, 2.9);
  island(-2600, -5200, 1700, 1500, 190, 4.1);
  island(2100, -6100, 1800, 2000, 300, 5.5);

  // Home runway: dark strip, centre dashes, threshold and side lights.
  const runway = new THREE.Group();
  runway.position.set(0, 2.35, -40);
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 420),
    new THREE.MeshStandardMaterial({ color: 0x292e35, roughness: 0.85 })
  );
  strip.rotation.x = -Math.PI / 2;
  runway.add(strip);
  for (let z = -190; z <= 190; z += 30) {
    const dash = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 12),
      new THREE.MeshBasicMaterial({ color: 0xe9eef3 })
    );
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.05, z);
    runway.add(dash);
  }
  for (let i = -6; i <= 6; i += 1) {
    const light = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 8, 8),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffd06b : 0x7df3c0 })
    );
    light.position.set(i % 2 === 0 ? -19 : 19, 1.2, -200 + (i + 6) * 33);
    runway.add(light);
  }
  world.add(runway);

  // Distant clouds the player can fly under: flat translucent discs.
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
  for (let i = 0; i < 26; i += 1) {
    const cloud = new THREE.Mesh(new THREE.CircleGeometry(30 + (i % 4) * 12, 10), cloudMat);
    cloud.rotation.x = -Math.PI / 2;
    cloud.position.set(((i * 971) % 4000) - 2000, 210 + ((i * 37) % 90), -((i * 643) % 7000));
    world.add(cloud);
  }

  return { group: world, runway, water };
}
