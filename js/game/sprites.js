'use strict';

// Full-figure indexed cels are decoded once per costume. Match logic owns the
// animation clock, hip placement and spins, including during hitstop.
const FighterSprites = {
  assets: {},
  cache: new WeakMap(),

  queuePreload(fighter, jobs) {
    const asset = this.assets[fighter.def.id];
    for (const cel of asset.cels) jobs.push(() => this.decode(asset, cel, fighter));
  },

  decode(asset, cel, fighter) {
    let costume = this.cache.get(fighter.look);
    if (!costume) {
      const colors = asset.palette.map(hex => packHex('#' + hex));
      colors[0] = 0;
      if (fighter.palIdx) {
        const ramps = [[2, fighter.look.gi.color], [6, fighter.look.gi.trim]];
        if (asset.colorBits === 5) {
          ramps.push([16, fighter.look.belt.color]);
          if (fighter.look.wraps) ramps.push([20, fighter.look.wraps]);
        }
        for (const [start, hex] of ramps) {
          [-0.44, -0.20, 0, 0.30].forEach((tone, i) => { colors[start+i] = packHex(shade(hex, tone)); });
        }
      }
      costume = { colors, frames: new Map() };
      this.cache.set(fighter.look, costume);
    }
    let sprite = costume.frames.get(cel);
    if (sprite) return sprite;
    const data = new Uint32Array(cel.w * cel.h);
    const outline = new Uint8Array(data.length);
    let index = 0;
    const bits = asset.colorBits || 4, mask = (1 << bits) - 1;
    const runs = atob(cel.pixels);
    for (let i = 0; i < runs.length; i++) {
      const byte = runs.charCodeAt(i), color = byte & mask;
      const end = index + (byte >> bits) + 1;
      data.fill(costume.colors[color], index, end);
      if (color === 1) outline.fill(1, index, end);
      index = end;
    }
    sprite = { w: cel.w, h: cel.h, px: cel.hip[0]-cel.x, py: cel.hip[1]-cel.y, data, outline };
    costume.frames.set(cel, sprite);
    return sprite;
  },

  draw(f) {
    const asset = this.assets[f.def.id];
    if (!asset) return false;
    const clip = asset.clips[f.animName];
    const tick = Math.max(0, Math.round(f.af));
    const frame = clip.period ? tick % clip.period : Math.min(tick, clip.frames.length-1);
    const cel = asset.cels[clip.frames[frame]];
    const spr = this.decode(asset, cel, f);
    const angle = f.pose.rot % 360;
    const [x,y] = f.J.hip;
    if (Math.abs(angle) < 0.1) rasterSprite(f.buf, spr, x, y);
    else this.drawRotated(f.buf, spr, x, y, angle * DEG);
    return true;
  },

  drawRotated(buf, spr, x, y, angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const cx = x + buf.ox, cy = y + buf.oy;
    const left = -spr.px, top = -spr.py;
    const right = left + spr.w, bottom = top + spr.h;
    const xs = [], ys = [];
    for (const u of [left, right]) for (const v of [top, bottom]) {
      xs.push(cx + c*u - s*v);
      ys.push(cy + s*u + c*v);
    }
    const x0 = Math.max(0, Math.floor(Math.min(...xs))), x1 = Math.min(buf.w, Math.ceil(Math.max(...xs)));
    const y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(buf.h, Math.ceil(Math.max(...ys)));
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const dx = i + 0.5 - cx, dy = j + 0.5 - cy;
      const u = Math.floor(c*dx + s*dy - left), v = Math.floor(c*dy - s*dx - top);
      if (u < 0 || v < 0 || u >= spr.w || v >= spr.h) continue;
      const source = v*spr.w + u;
      const color = spr.data[source];
      if (color) buf.data[j*buf.w+i] = buf.override && !spr.outline[source] ? buf.override.mid : color;
    }
  },

  portrait(def, palIdx, size) {
    const asset = this.assets[def.id];
    const cel = asset.cels[asset.clips.idle.frames[0]];
    const sprite = this.decode(asset, cel, { look: def.looks[palIdx] || def.look, palIdx });
    const canvas = makeCanvas(size,size), g = canvas.getContext('2d');
    const image = g.createImageData(size,size), pixels = new Uint32Array(image.data.buffer);
    const [hx,hy] = asset.portrait;
    for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
      const sx = hx - cel.x - 13 + Math.floor(x * 27 / size);
      const sy = hy - cel.y - 11 + Math.floor(y * 27 / size);
      if (sx>=0 && sx<cel.w && sy>=0 && sy<cel.h) pixels[y*size+x] = sprite.data[sy*cel.w+sx];
    }
    g.putImageData(image,0,0);
    return canvas;
  },
};
