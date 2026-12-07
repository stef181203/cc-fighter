'use strict';
// ---------------------------------------------------------------------------
// Faces & portraits.
//
// Photo faces: put a data-URL image in FACE_IMAGES (see faces/faces.js and
// tools/add_face.js) and reference it from a character: look.face = { id }.
// The photo is cropped, downsampled and posterized into pixel art:
//   - a tiny texture mapped onto the fighter's head in-game
//   - larger portraits for the HUD, select screen and ultimate cut-in
// Characters without a photo get portraits rendered from their procedural face.
// ---------------------------------------------------------------------------
const FaceLib = {
  entries: new Map(),
  src(face) {
    const lib = (typeof window !== 'undefined' && window.FACE_IMAGES) || {};
    return face.image || (face.id && lib[face.id]) || null;
  },
  entry(face) {
    const src = this.src(face);
    if (!src || typeof Image === 'undefined') return null;
    let e = this.entries.get(src);
    if (!e) {
      e = { ready: false, img: new Image(), tex: null, portraits: new Map(), face };
      e.img.onload = () => { e.ready = true; e.tex = this.pixelize(e.img, face, 14, 18, 6, true); };
      e.img.src = src;
      this.entries.set(src, e);
    }
    return e;
  },
  texture(face) { const e = this.entry(face); return e && e.ready ? e.tex : null; },
  portrait(face, size) {
    const e = this.entry(face);
    if (!e || !e.ready) return null;
    let p = e.portraits.get(size);
    if (!p) { p = this.pixelize(e.img, face, size, size, size >= 40 ? 12 : 9, false).canvas; e.portraits.set(size, p); }
    return p;
  },
  // crop -> downsample -> posterize -> oval mask -> dark rim
  pixelize(img, face, w, h, levels, oval) {
    const crop = face.crop || (() => {
      const s = Math.min(img.width, img.height);
      return [(img.width - s) / 2, (img.height - s) / 2 * 0.6, s, s];
    })();
    // downsample in steps for a cleaner result
    let src = img, sx = crop[0], sy = crop[1], sw = crop[2], sh = crop[3];
    while (sw > w * 4) {
      const c = makeCanvas(Math.ceil(sw / 2), Math.ceil(sh / 2));
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
      src = c; sx = 0; sy = 0; sw = c.width; sh = c.height;
    }
    const cv = makeCanvas(w, h);
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);
    const id = g.getImageData(0, 0, w, h);
    const d = id.data;
    const q = v => Math.round(clamp((v - 128) * 1.15 + 128, 0, 255) / 255 * (levels - 1)) / (levels - 1) * 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const nx = (x + 0.5 - w / 2) / (w / 2), ny = (y + 0.5 - h / 2) / (h / 2);
      const r2 = oval ? nx * nx + ny * ny : Math.max(Math.abs(nx), Math.abs(ny)) ** 2;
      if (r2 > 1) { d[i + 3] = 0; continue; }
      d[i] = q(d[i]); d[i + 1] = q(d[i + 1]); d[i + 2] = q(d[i + 2]); d[i + 3] = 255;
      if (oval && r2 > 0.8) { d[i] *= 0.7; d[i + 1] *= 0.7; d[i + 2] *= 0.7; }
    }
    g.putImageData(id, 0, 0);
    return { w, h, data: new Uint32Array(d.buffer.slice(0)), canvas: cv };
  },
};

// Portrait canvases for any character (photo if available, else procedural render)
const Portraits = {
  cache: new Map(),
  get(def, palIdx = 0, size = 32, expr = 'neutral') {
    const look = def.looks[palIdx] || def.look;
    // photo portrait of the real person (Options > Portraits: PHOTO)
    if (def.photo && Settings.data.portraits !== 'pixel') {
      const p = FaceLib.portrait(def.photo, size);
      if (p) return p;
    }
    if (look.face) {
      const p = FaceLib.portrait(look.face, size);
      if (p) return p;
    }
    const key = def.id + '|' + palIdx + '|' + size + '|' + expr;
    let c = this.cache.get(key);
    if (c) return c;
    if (FighterSprites.assets[def.id]) {
      c = FighterSprites.portrait(def, palIdx, size);
      this.cache.set(key, c);
      return c;
    }
    if (def.head) { c = this.fromPainted(def, palIdx, look, size, expr); this.cache.set(key, c); return c; }
    const buf = new SpriteBuffer(size, size, 0, 0);
    const scale = (size * 0.3) / def.rig.headR;
    const rig = { ...def.rig, k: scale };
    const pose = poseMerge(def.stance, { lean: 4, head: 2, rot: 0 });
    const J = solvePose(rig, pose);
    // center the head in the frame
    buf.ox = size * 0.52 - J.head[0];
    buf.oy = size * 0.46 - J.head[1];
    const P = buildLookPalette(look);
    const chains = Body.chainSpecs(look, rig).map(spec => {
      const hp = (a, b) => headPoint(J, a * J.R, b * J.R);
      const at = (p, a, b) => [p[0] + a, p[1] + b];
      const a0 = spec.anchor(J, hp, at);
      const pts = [];
      for (let i = 0; i < spec.n; i++) pts.push([a0[0] - i * spec.seg * 0.55, a0[1] + i * spec.seg * 0.8]);
      return { spec, pts };
    });
    Body.draw(buf, J, look, P, null, { portrait: true, expr, chains });
    buf.commit();
    c = buf.canvas;
    this.cache.set(key, c);
    return c;
  },
  // painted head, upscaled with pixel-art filters, framed head-and-neck
  fromPainted(def, palIdx, look, size, expr) {
    let spr, sc = 1;
    if (def.head3d) {
      const S = Math.round(size * 0.82);
      spr = Head3D.render(def.head3d, look, expr, S, { ss: size > 40 ? 3 : 4 });
      sc = S / 8;
    } else spr = HeadArt.build(def.head, look, def.head.patches && def.head.patches[expr] ? expr : 'neutral');
    if (def.head3d) {}
    else if (size >= 80) { spr = { ...scale3x(spr), px: spr.px * 3, py: spr.py * 3 }; sc = 3; }
    else if (size >= 34) { spr = { ...scale2x(spr), px: spr.px * 2, py: spr.py * 2 }; sc = 2; }
    const cv = makeCanvas(size, size);
    const g = cv.getContext('2d');
    const img = g.createImageData(size, size);
    const out = new Uint32Array(img.data.buffer);
    // place the face slightly right of center, head top near the frame top
    // center on the face (a few pixels in front of the skull center)
    const S3 = def.head3d ? Math.round(size * 0.82) : 0;
    const ox = def.head3d ? Math.round(size * 0.5 - spr.px - 0.14 * S3) : Math.round(size * 0.5 - spr.px - 2.5 * sc);
    const oy = def.head3d ? Math.round(size * 0.5 - spr.py + 0.1 * S3) : Math.round(size * 0.5 - spr.py - 1 * sc);
    for (let y = 0; y < spr.h; y++) for (let x = 0; x < spr.w; x++) {
      const c = spr.data[y * spr.w + x];
      const tx = x + ox, ty = y + oy;
      if (c && tx >= 0 && ty >= 0 && tx < size && ty < size) out[ty * size + tx] = c;
    }
    g.putImageData(img, 0, 0);
    return cv;
  },
  // framed portrait drawn into a UI context
  draw(ctx, def, palIdx, x, y, size, opts = {}) {
    const img = this.get(def, palIdx, size, opts.expr || 'neutral');
    ctx.fillStyle = THEME.ink;
    ctx.fillRect(x - 2, y - 2, size + 4, size + 4);
    ctx.fillStyle = opts.bg || THEME.panel;
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = opts.border || THEME.line;
    ctx.fillRect(x - 1, y - 1, size + 2, 1); ctx.fillRect(x - 1, y + size, size + 2, 1);
    ctx.fillRect(x - 1, y - 1, 1, size + 2); ctx.fillRect(x + size, y - 1, 1, size + 2);
    if (opts.flip) {
      ctx.save(); ctx.translate(x + size, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0); ctx.restore();
    } else ctx.drawImage(img, x, y);
  },
};
