// A single front photograph supplies the silhouette and the glaze or petals.
// These reliefs stay in the same world coordinates as the hand-built stems.
(() => {
  'use strict';
  const T = window.THREE;
  const entries = new WeakMap(), masks = new WeakMap(), textures = new WeakMap();
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function mask(image) {
    if (masks.has(image)) return masks.get(image);
    const canvas = document.createElement('canvas');
    const size = canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;
    const alpha = (x,y) => data[4*(clamp(Math.floor(x*size),0,size-1)+
      size*clamp(Math.floor(y*size),0,size-1))+3] / 255;
    masks.set(image, alpha);
    return alpha;
  }

  // Repeated stems share their original texture. Dyeing one must leave the
  // other stems intact, even when the color picker changes every frame.
  function texture(image) {
    let entry = textures.get(image);
    if (!entry) {
      const map = new T.Texture(image);
      map.colorSpace = T.SRGBColorSpace;
      map.needsUpdate = true;
      entry = {map, uses:0};
      textures.set(image, entry);
    }
    entry.uses++;
    return entry.map;
  }
  function drop(map) {
    if (--textures.get(map.image).uses === 0) {
      textures.delete(map.image);
      map.dispose();
    }
  }

  function bloom(group, item, material) {
    const alpha = mask(item.image);
    const n = 44, r = item.r;
    // Front and back meet along the cutout's outline. A soft radial curve
    // adds volume around the stem socket, which remains at the origin.
    for (const side of [1,-1]) {
      const geometry = new T.PlaneGeometry(2*r, 2*r, n, n);
      const pos = geometry.attributes.position;
      for (let i=0; i<pos.count; i++) {
        const x = pos.getX(i)/r, y = pos.getY(i)/r;
        const u = (x+1)/2, v = (1-y)/2;
        let cover = 0;
        for (let j=-1; j<=1; j++) for (let k=-1; k<=1; k++) cover += alpha(u+j/n,v+k/n);
        const center = Math.max(0, 1-x*x-y*y);
        // Close the two sides a grid cell before the alpha cut. Otherwise
        // a 90-degree view sees through the gap between the two surfaces.
        const depth = (.045 + .18*center) * clamp((cover-6.7)/2.3,0,1);
        const curve = .11*center + .045*Math.sin(7*x)*Math.cos(6*y);
        pos.setZ(i, r*(curve + side*depth));
      }
      geometry.computeVertexNormals();
      const mesh = new T.Mesh(geometry, material);
      // Three's default raycast hits a whole quad, including clear corners.
      mesh.raycast = function(ray, hits) {
        const local = [];
        T.Mesh.prototype.raycast.call(this, ray, local);
        for (const hit of local) if (alpha(hit.uv.x,1-hit.uv.y)>=material.alphaTest) hits.push(hit);
      };
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
  }

  function vase(group, item, material) {
    const [width, rim] = item.photo, h = item.mouthY, alpha = mask(item.image);
    const rows = [], segments = 96;
    // Sample the body below the opening. Normalize each row to its own
    // center so that an off-center neck still meets the stem bundle.
    for (let i=0; i<=96; i++) {
      const t = i/96, y = rim + (1-rim)*Math.min(.985,t);
      let l = 0, r = 255;
      while (l<r && alpha(l/256,y)<.28) l++;
      while (r>l && alpha(r/256,y)<.28) r--;
      const span = r-l+1;
      rows.push(span<3 ? rows[i-1] || {radius:item.rx, center:.5, half:.05, y} :
        {radius:width*span/512, center:(l+r+1)/512, half:(span-2)/512, y});
    }
    const points = [], samples = [];
    function ring(radius, y, row, shade=1) {
      points.push(new T.Vector2(radius, y));
      samples.push({row,shade});
    }
    const foot = rows.at(-1);
    ring(0, 0, foot, .5);
    // A three-row filter removes stair steps without flattening the neck.
    for (let i=96; i>=0; i--) {
      const row = rows[i];
      const radius = (rows[Math.max(0,i-1)].radius + row.radius*2 + rows[Math.min(96,i+1)].radius)/4;
      ring(radius, h*(1-i/96), row, i===96 ? .79 : 1);
    }
    const lip = points.at(-1).x;
    const opening = clamp(item.rx, lip*.56, lip*.94);
    const inside = rows[clamp(Math.ceil(rim*96), 2, 12)];
    ring(opening, h, inside, .91);
    ring(opening*.97, h*.976, inside, .37);
    ring(opening*.89, h*.88, inside, .085);
    ring(0, h*.86, inside, .045);
    const geometry = new T.LatheGeometry(points, segments);
    const uv = geometry.attributes.uv, colors = [];
    // Mirror the front across the rear. Mixing in the angular coordinate
    // softens stretching along the two sides of the photograph.
    for (let i=0; i<=segments; i++) {
      const sine = Math.sin(i/segments*2*Math.PI);
      const x = .65*sine + .35*Math.asin(sine)*2/Math.PI;
      for (let j=0; j<samples.length; j++) {
        const {row,shade} = samples[j];
        uv.setXY(i*samples.length+j, row.center + x*row.half, 1-row.y);
        colors.push(shade,shade,shade);
      }
    }
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors,3));
    const mesh = new T.Mesh(geometry, material);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  function build(item) {
    const group = new T.Group(), vessel = item.kind === '花器';
    group.name = item.id;
    group.userData.imported = true;
    const material = new T.MeshStandardMaterial({
      map:texture(item.image), side:T.DoubleSide, roughness:vessel ? .42 : .85,
      vertexColors:vessel, alphaTest:vessel ? .12 : .32,
    });
    if (vessel) vase(group, item, material);
    else bloom(group, item, material);
    entries.set(group, {item,material});
    return group;
  }

  function dye(group, hex) {
    const entry = entries.get(group);
    if (!entry || entry.hex === hex) return;
    const {item,material} = entry;
    const image = item.kind === '花器' ? flowerDye.vesselImage(item.image,hex) : flowerDye.tint(item.image,hex);
    if (material.map.image !== image) {
      drop(material.map);
      material.map = texture(image);
    }
    entry.hex = hex;
  }

  function release(group) {
    const entry = entries.get(group);
    if (!entry) return;
    entries.delete(group);
    for (const mesh of group.children) mesh.geometry.dispose();
    drop(entry.material.map);
    entry.material.dispose();
  }
  window.importMesh = {build,dye,release};
})();
