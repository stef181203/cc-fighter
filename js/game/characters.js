'use strict';
// ---------------------------------------------------------------------------
// Character registry + normalization.
// Character files (in /characters) call defineCharacter({...}) with plain data.
// Everything not specified falls back to sensible defaults, so a new fighter
// only needs to describe what makes it different. See docs/ADDING_A_CHARACTER.md
// ---------------------------------------------------------------------------
const CHARS = {};
const CHAR_LIST = [];

// Move slots the engine understands. The command system maps inputs to these.
const MOVE_SLOTS = [
  'L1', 'L2', 'L3',            // light chain (tap Light)
  '6L', '4L', '2L',            // forward / back / crouch + Light
  'H', '6H', '4H', '2H',       // heavy variants
  'runL', 'runH',              // attacks out of a run
  'jL', 'jH', 'j2H',           // air attacks (j2H = air down + Heavy, a dive)
  'proj', 'rush', 'rise',      // specials
  'ult',                       // ultimate
];

const MOVE_DEFAULTS = {
  type: 'normal', startup: 5, active: 3, recovery: 10, dmg: 30, chip: 0, stun: 15, bstun: 11, stop: 8, push: 3,
  meter: 5, level: 'mid', react: 'high', sfx: 'light', cancel: [], cancelWin: 14,
};

const PHYSICS_DEFAULTS = {
  hp: 1000, walkF: 3.4, walkB: 2.8, run: 5.6, jumpV: -9.6, jumpX: 3.8, backdash: 4.6, pushW: 12, throwRange: 46,
};

const RIG_DEFAULTS = { k: 1.0, torso: 28, upper: 15, fore: 14.5, thigh: 22, shin: 22, foot: 6.5, headR: 8.2 };

// A fighter can build on another one's move set: { extends: 'sheva', tune: {...}, moves: { overrides } }.
// tune = { power: damage multiplier, startup: +-frames, recovery: +-frames, reach: limb-target multiplier }
// is applied to the inherited moves (not the ultimate); anything the new file specifies wins.
const clone = o => JSON.parse(JSON.stringify(o));
function retime(mv, d) {
  if (!d || !mv.startup) return;
  const s0 = mv.startup, s1 = Math.max(2, s0 + d);
  const r = f => (f <= s0 ? Math.round(f * s1 / s0) : f + (s1 - s0));
  mv.startup = s1;
  if (mv.anim && mv.anim.keys) for (const k of mv.anim.keys) k.t = r(k.t);
  for (const key of ['proj', 'jump', 'dive', 'beam', 'superProj']) if (mv[key] && mv[key].frame !== undefined) mv[key].frame = r(mv[key].frame);
  for (const key of ['invuln', 'armor', 'spin']) if (mv[key]) mv[key] = mv[key].map(r);
  if (mv.vel) mv.vel = mv.vel.map(([a, b, v]) => [r(a), r(b), v]);
}
function reachPose(p, k) {
  if (!p) return;
  for (const f of ['hF', 'hN', 'fF', 'fN']) if (p[f] && p[f][0] > 8) p[f] = [Math.round(p[f][0] * k), p[f][1]];
}
function tuneMove(mv, t) {
  const pw = t.power || 1;
  const sc = v => (v ? Math.max(1, Math.round(v * pw)) : v);
  mv.dmg = sc(mv.dmg); mv.chip = sc(mv.chip);
  if (mv.proj) { mv.proj.dmg = sc(mv.proj.dmg); mv.proj.chip = sc(mv.proj.chip); }
  retime(mv, t.startup || 0);
  if (t.recovery && mv.recovery) mv.recovery = Math.max(4, mv.recovery + t.recovery);
  if (t.reach && t.reach !== 1) {
    if (mv.hit) mv.hit.r = +(mv.hit.r * (1 + (t.reach - 1) * 0.5)).toFixed(1);
    const a = mv.anim;
    if (a) { reachPose(a.windup, t.reach); reachPose(a.strike, t.reach); reachPose(a.follow, t.reach); (a.keys || []).forEach(k => reachPose(k, t.reach)); }
  }
  return mv;
}
function inheritCharacter(src) {
  const base = CHARS[src.extends]._src, t = src.tune || {};
  const out = { ...clone(base), ...src };
  for (const k of ['physics', 'rig', 'ai', 'head3d', 'look', 'altLooks', 'photo', 'team', 'stats', 'blurb']) if (!(k in src)) delete out[k];
  out.moves = {};
  for (const id in base.moves) if (id !== 'ult') out.moves[id] = tuneMove(clone(base.moves[id]), t);
  for (const id in (src.moves || {})) {
    const o = src.moves[id];
    if (o === null) { delete out.moves[id]; continue; }
    const b = out.moves[id];
    out.moves[id] = b ? deepMerge(o.anim ? { ...b, anim: undefined } : b, o) : o;
  }
  out.anims = { ...clone(base.anims || {}), ...(src.anims || {}) };
  out.cine = { ...clone(base.cine || {}), ...(src.cine || {}) };
  if (!src.throw && base.throw) { out.throw = clone(base.throw); for (const h of out.throw.hits) h.dmg = Math.round(h.dmg * (t.power || 1)); }
  return out;
}

function defineCharacter(src) {
  if (src.extends) src = inheritCharacter(src);
  const def = {
    id: src.id,
    name: src.name || src.id.toUpperCase(),
    title: src.title || '',
    blurb: src.blurb || [],
    stats: src.stats || { power: 3, speed: 3, range: 3 },
    aura: src.aura || (src.team && src.team.color) || '#8ff0a8',
    stage: src.stage || null,
    photo: src.photo || null,          // { id, crop } photo portrait (faces/faces.js)
    locked: !!src.locked,
    element: src.element || null,      // element sound family (derived from the projectile when missing)              // hidden behind the unlock password on the select screen
    ...PHYSICS_DEFAULTS, ...(src.physics || {}),
  };
  // team: every fighter belongs to a color team (select screen, HUD, VS screen)
  def.team = { name: def.name, color: def.aura, ...(src.team || {}) };
  // CPU personality: reach (px at which close-range attacks connect), how far the ultimate reaches,
  // how often to throw / zone with the projectile, and which special ends a confirmed combo
  def.ai = { reach: 66, ultRange: 120, throwBias: 0.08, projBias: 0.3, confirm: 'mix', ...(src.ai || {}) };
  def.rig = { ...RIG_DEFAULTS, ...(src.rig || {}) };
  // appearance: the base look plus alternate palettes (used for mirror matches)
  def.look = deepMerge(LOOK_DEFAULTS, src.look || {});
  def.looks = [def.look, ...(src.altLooks || []).map(a => deepMerge(def.look, a))];
  if (def.looks.length < 2) def.looks.push(deepMerge(def.look, { gi: { color: shade(def.look.gi.color, 0.45), pants: def.look.gi.pants && shade(def.look.gi.pants, 0.45) } }));
  // stances
  def.stance = poseMerge(BASE_POSE, src.stance || {});
  def.crouchStance = poseMerge(def.stance, src.crouch || { hip: [1, -25], lean: 20, head: -16 });
  // moves
  def.moves = {};
  for (const id in (src.moves || {})) {
    const m = { ...MOVE_DEFAULTS, ...src.moves[id], id };
    if (m.type === 'special' || m.type === 'super') { m.sfx = m.sfx === 'light' ? 'heavy' : m.sfx; }
    def.moves[id] = m;
  }
  def.moves.throwWhiff = { ...MOVE_DEFAULTS, id: 'throwWhiff', name: 'THROW', startup: 3, active: 2, recovery: 20, meter: 0, dmg: 0 };
  def.throwScript = src.throw;
  def.cine = src.cine || {};
  def.extraAnims = src.anims || {};
  def.head3d = src.head3d || null;        // sculpted head (recommended)
  def.head = src.head || (def.head3d ? Head3D.anchorArt(def.head3d) : null);  // painted head art or sculpt anchors
  def.chains = Body.chainSpecs(def.look, def.rig, def.head);
  if (!def.element && def.moves.proj && def.moves.proj.proj) def.element = KIND_ELEMENT[def.moves.proj.proj.kind] || null;
  def._src = src;
  CHARS[def.id] = def;
  if (!CHAR_LIST.includes(def.id)) CHAR_LIST.push(def.id);
  return def;
}

// ---- locked fighters --------------------------------------------------------------
// Only a hash of the unlock password is stored (FNV-1a), so it never appears in the game.
// An unlock opens ONE fighter for the current visit of the select screen only: leaving the
// screen (or coming back after a fight) locks it again. Nothing is saved.
const Unlock = {
  open: new Set(),
  hash(str) { let h = 0x811c9dc5; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); },
  check(str) { return this.hash(str.trim().toLowerCase()) === 'a7af75d5'; },
  available(id) { return !CHARS[id].locked || this.open.has(id); },
  tryPassword(str, id) {
    if (!this.check(str)) return false;
    this.open.add(id);
    return true;
  },
  relock() { this.open.clear(); },
};

// Animation set for a character: shared base animations + per-move animations
function getAnims(def) {
  if (def._anims) return def._anims;
  const S = def.stance, C = def.crouchStance;
  const A = buildCommonAnims(S, C);
  const baseFor = b => b === 'crouch' ? C : b === 'air' ? A.airBase : S;
  for (const id in def.moves) {
    const mv = def.moves[id];
    const an = mv.anim;
    if (!an) continue;
    const base = baseFor(an.base || (mv.air ? 'air' : mv.crouch ? 'crouch' : 'stand'));
    if (an.keys) A[id] = makeAnim(base, an.keys);
    else A[id] = makeAnim(base, strikeKeys(mv, an.windup || {}, an.strike || {}, an.follow, an.recover));
  }
  for (const name in def.extraAnims) {
    const an = def.extraAnims[name];
    A[name] = makeAnim(baseFor(an.base), an.keys, { loop: an.loop });
  }
  if (!A.throwWhiff) A.throwWhiff = A.L1 || A.idle;
  def._anims = A;
  return A;
}
