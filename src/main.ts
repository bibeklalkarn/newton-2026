import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/700.css';
import { setMusicLens, setMusicTheme } from './audio/musicEngine';
import { play, playTune, setVolume } from './audio/soundEngine';
import { Speech } from './engine/dialogue';
import { Input } from './engine/input';
import { burst, updateParticles } from './engine/particles';
import { CREAM, fitCanvas, FONT, OUTLINE, VIEW_H, VIEW_W } from './engine/renderer';
import { loadSave, writeSave } from './engine/save';
import { loadSprites } from './entities/sprite';
import { askAtacama, createAtacama, updateAtacama, type Atacama } from './game/atacama';
import { askCern, createCern, updateCern, type Cern } from './game/cern';
import type { AtacamaRoom, CernRoom, Event, FermiRoom, LigoRoom, LondonRoom, OrbitRoom, RoomId } from './game/events';
import { askFermi, createFermi, TIERS, updateFermi, type Fermi } from './game/fermilab';
import { askLigo, createLigo, updateLigo, type Ligo } from './game/ligo';
import { askOrbit, createOrbit, updateOrbit, type Orbit } from './game/orbit';
import { askHint, createLevel, updateLevel, type Level } from './game/london';
import { box, flat } from './levels/art';
import { drawAtacama, loadAtacama } from './levels/atacamaView';
import { drawCern, loadCern } from './levels/cernView';
import { drawFermilab, loadFermilab } from './levels/fermilabView';
import { drawLigo, loadLigo } from './levels/ligoView';
import { loadLondon } from './levels/londonBackdrop';
import { drawLondon } from './levels/londonView';
import { drawOrbit, loadOrbit } from './levels/orbitView';
import { CARDS, COOL, drawCard, drawMagnifier } from './ui/curiousCard';
import { drawHud, drawQuit, HUD_HITS, type Rect } from './ui/hud';
import { drawButton, drawMap, drawTitle, loadTitle, stopButton, STOPS, type Button } from './ui/menus';
import type { LensMode, Vec2 } from './types';

const STEP = 1 / 60;

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ctx = canvas.getContext('2d')!;
let view = fitCanvas(canvas, ctx);

const input = new Input(canvas, (clientX, clientY) => {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: (clientX - bounds.left - view.offsetX) / view.scale,
    y: (clientY - bounds.top - view.offsetY) / view.scale,
  };
});
const save = loadSave();
const speech = new Speech();
let scene: 'title' | 'map' | 'level' = 'title';
type Any = Level | Fermi | Ligo | Atacama | Cern | Orbit;
let level: Any = createLevel();
const isFermi = (l: Any): l is Fermi => l.room === 'muon' || l.room === 'relay' || l.room === 'neutrino';
const isLigo = (l: Any): l is Ligo => l.room === 'chasm' || l.room === 'mirrors' || l.room === 'chirp';
const isAtacama = (l: Any): l is Atacama => l.room === 'switch' || l.room === 'steps' || l.room === 'lens';
const isCern = (l: Any): l is Cern => l.room === 'coaster' || l.room === 'slit' || l.room === 'smash';
const ORBIT_ROOMS = ['panel', 'airlock', 'dash', 'gate', 'ending', 'credits'];
const isOrbit = (l: Any): l is Orbit => ORBIT_ROOMS.includes(l.room);
function createRoom(room: RoomId = 'orchard'): Any {
  if (room === 'muon' || room === 'relay' || room === 'neutrino') return createFermi(room as FermiRoom);
  if (room === 'chasm' || room === 'mirrors' || room === 'chirp') return createLigo(room as LigoRoom);
  if (room === 'switch' || room === 'steps' || room === 'lens') return createAtacama(room as AtacamaRoom);
  if (room === 'coaster' || room === 'slit' || room === 'smash') return createCern(room as CernRoom);
  if (ORBIT_ROOMS.includes(room)) return createOrbit(room as OrbitRoom);
  return createLevel(room as LondonRoom);
}
let paused = false;
let lens: LensMode = 'classical';
let lensMix = 0; // 0 classical, 1 modern
let time = 0;
let entered = 0;  // when the current scene began
let toast = '';
let toastUntil = 0;
let card = 0;     // which Curious? card is open, 0 for none
let focus = 0;    // keyboard selection in menus
let typed = false; // show the selection only once the keyboard has been used
let shake = 0;    // screen shake left, in game units
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const JOLT: Partial<Record<string, number>> = { thud: 6, bonk: 6, zap: 7, smash: 9 };

/** A level's card is earned by finishing it, including in saves made before cards existed. */
const earned = (number: number) => number < save.unlockedLevel || (number === 6 && save.finished);
const read = new Set(save.curiousCards);
const MAGNIFIER: [number, number][] = [[-46, 0], [-46, 0], [-46, 0], [-46, 0], [-44, 16], [-46, 0]];
const magnifier = (i: number): Rect => ({ x: STOPS[i].at[0] + MAGNIFIER[i][0] - 20, y: STOPS[i].at[1] + MAGNIFIER[i][1] - 20, w: 40, h: 40 });
function openCard(number: number): void {
  if (!earned(number)) return;
  card = number;
  read.add(number);
  save.curiousCards = [...read];
  writeSave(save);
  play('pop');
}

setVolume(save.muted ? 0 : save.volume);
// muting in one tab mutes every open copy of the game
window.addEventListener('storage', () => {
  const other = loadSave();
  save.muted = other.muted;
  save.volume = other.volume;
  setVolume(save.muted ? 0 : save.volume);
});

const inside = (p: Vec2, r: Rect) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function go(next: typeof scene, room?: RoomId): void {
  scene = next;
  paused = false;
  card = 0;
  focus = next === 'map' ? Math.min(5, save.unlockedLevel - 1) : 0;
  shake = 0;
  entered = time;
  speech.say();
  if (next === 'level') level = createRoom(room);
  if (next !== 'level') setMusicTheme('london');
}

function buttons(): Button[] {
  if (paused) {
    return [
      { id: 'resume', label: 'Resume', x: 510, y: 270, w: 260, h: 54 },
      { id: 'restart', label: 'Restart room', x: 510, y: 340, w: 260, h: 54 },
      { id: 'map', label: 'World Map', x: 510, y: 410, w: 260, h: 54 },
      { id: 'volume', label: `Volume: ${save.muted ? 'off' : `${Math.round(save.volume * 100)}%`}`, x: 510, y: 480, w: 260, h: 54 },
    ];
  }
  if (scene === 'title') {
    // the buttons are painted on the title art; these are where they sit
    return [
      { id: 'play', label: 'PLAY', x: 448, y: 626, w: 181, h: 55, painted: true },
      { id: 'map', label: 'CHAPTERS', x: 652, y: 626, w: 181, h: 55, painted: true },
      { id: 'sound', label: save.muted ? 'off' : 'on', x: 1194, y: 34, w: 52, h: 52, painted: true },
    ];
  }
  return scene === 'map' ? [{ id: 'title', label: 'Title', x: 30, y: 646, w: 130, h: 50 }] : [];
}

function toggleMute(): void {
  save.muted = !save.muted;
  setVolume(save.muted ? 0 : save.volume);
  writeSave(save);
}

function press(id: string): void {
  play('pop');
  if (id === 'play') go('level', 'orchard');
  else if (id === 'map') go('map');
  else if (id === 'title') go('title');
  else if (id === 'sound') toggleMute();
  else if (id === 'restart') go('level', level.room);
  else if (id === 'volume') cycleVolume();
  else paused = false;
}

/** 100 → 75 → 50 → 25 → off → 100 */
function cycleVolume(): void {
  if (save.muted) { save.muted = false; save.volume = 1; }
  else if (save.volume <= 0.25) save.muted = true;
  else save.volume = Math.ceil(save.volume * 4 - 1) / 4;
  setVolume(save.muted ? 0 : save.volume);
  writeSave(save);
}

function handle(event: Event): void {
  if (event.type === 'say') speech.say(...event.lines);
  else if (event.type === 'sound') {
    play(event.name);
    if (!calm) shake = Math.max(shake, JOLT[event.name] ?? 0);
  }
  else if (event.type === 'burst') burst(event.x, event.y, event.kind);
  else if (event.type === 'room') go('level', event.next);
  else if (event.type === 'tune') playTune(event.offset);
  else {
    const number = isOrbit(level) ? 6 : isCern(level) ? 5 : isAtacama(level) ? 4 : isLigo(level) ? 3 : isFermi(level) ? 2 : 1;
    save.unlockedLevel = Math.max(save.unlockedLevel, number + 1);
    save.anchorKeys = Math.max(save.anchorKeys, Math.min(5, number)); // one key for each place put right
    focus = 0;
    if (number === 6) save.finished = true;
    writeSave(save);
    go('map');
  }
}

function enter(stop: number): void {
  const rooms: RoomId[] = ['orchard', 'muon', 'chasm', 'switch', 'coaster', 'panel'];
  if (stop < save.unlockedLevel) go('level', rooms[stop]);
  else {
    toast = `${STOPS[stop].name} is still locked.`;
    toastUntil = time + 2;
    play('pop');
  }
}

const back = () => input.hit('ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW');
const forward = () => input.hit('ArrowRight', 'ArrowDown', 'KeyD', 'KeyS');
const confirm = () => input.hit('Enter', 'NumpadEnter', 'Space', 'KeyE');

/** Mouse and keyboard for the title, the map, the pause panel and the cards. */
function updateMenu(click: boolean): void {
  if (card) {
    if (confirm() || input.pressed('pause') || (click && inside(input.pointer, COOL))) { card = 0; play('pop'); }
    return;
  }
  const list = buttons();
  const stops = scene === 'map' ? STOPS.length : 0;
  const count = stops + list.length;
  if (click) {
    typed = false;
    const button = list.find((b) => inside(input.pointer, b));
    if (button) return press(button.id);
    if (scene !== 'map') return;
    const glass = STOPS.findIndex((_, i) => earned(i + 1) && inside(input.pointer, magnifier(i)));
    if (glass >= 0) return openCard(glass + 1);
    const stop = STOPS.findIndex((_, i) => inside(input.pointer, stopButton(i)));
    if (stop >= 0) enter(stop);
    return;
  }
  if (back() || forward()) {
    if (typed) focus = (focus + (forward() ? 1 : count - 1)) % count;
    typed = true;
  } else if (confirm()) {
    if (focus < stops) enter(focus);
    else press(list[focus - stops].id);
  } else if (input.hit('KeyC', 'KeyH') && focus < stops) openCard(focus + 1);
  else if (input.pressed('pause') && scene === 'map') go('title');
}

function update(dt: number): void {
  time += dt;
  shake = Math.max(0, shake - dt * 30);
  const click = input.clicked();
  // the ending and credits have no HUD to click
  const cutscene = isOrbit(level) && (level.room === 'credits' || level.plugged >= 0);
  const onHud = (r: Rect) => click && !cutscene && inside(input.pointer, r);
  // quitting works everywhere in a level, cutscenes too
  if (scene === 'level' && !paused && click && inside(input.pointer, HUD_HITS.quit)) {
    play('pop');
    go('map');
    input.endStep();
    return;
  }
  if (input.pressed('mute') || (scene === 'level' && onHud(HUD_HITS.mute))) toggleMute();
  if (input.pressed('pause') && scene === 'level') {
    paused = !paused;
    focus = 0;
  }
  if (scene !== 'level' || paused) updateMenu(click);
  else if (scene === 'level' && !paused) {
    if (input.pressed('lens') || onHud(HUD_HITS.lens)) {
      lens = lens === 'classical' ? 'modern' : 'classical';
      setMusicLens(lens === 'modern');
      play('pop');
    }
    if (input.pressed('hint') || onHud(HUD_HITS.hint)) (isOrbit(level) ? askOrbit(level) : isCern(level) ? askCern(level) : isAtacama(level) ? askAtacama(level) : isLigo(level) ? askLigo(level) : isFermi(level) ? askFermi(level) : askHint(level)).forEach(handle);
    const hudClick = Object.values(HUD_HITS).some(onHud);
    const controls = {
      direction: Number(input.held('right')) - Number(input.held('left')),
      jumpPressed: input.pressed('jump'),
      jumpHeld: input.held('jump'),
    };
    // a pointer press also counts as E, except on the HUD
    const pointer = { ...input.pointer, down: input.pointerDown, clicked: click && !hudClick };
    const interact = input.pressed('interact') && !click;
    if (isOrbit(level)) {
      // a click works as E, away from the HUD
      updateOrbit(level, controls, input.pressed('interact') && !hudClick, dt).forEach(handle);
    } else if (isCern(level)) {
      // Space flips the sled and times the smash; a click or E does too
      const press = input.pressed('interact') && !hudClick;
      const flip = press || input.pressed('jump');
      updateCern(level, controls, { interact: press, flip }, dt).forEach(handle);
    } else if (isAtacama(level)) {
      updateAtacama(level, controls, { interact: input.pressed('interact') && !hudClick, turn: input.pressed('turn'), pointer }, dt).forEach(handle);
    } else if (isLigo(level)) {
      // clicking Noor or her mirror moves it, like R
      const onNoor = click && level.room === 'mirrors' && input.pointer.x > 860 && input.pointer.y > 380 && !hudClick;
      updateLigo(level, controls, { interact: input.pressed('interact') && !hudClick && !onNoor, turn: input.pressed('turn') || onNoor }, dt).forEach(handle);
    } else if (isFermi(level)) {
      const vertical = Number(input.held('down')) - Number(input.held('jump'));
      // a click works as E here too, away from the HUD
      updateFermi(level, controls, vertical, input.pressed('interact') && !hudClick, dt).forEach(handle);
    } else updateLevel(level, controls, interact, pointer, dt).forEach(handle);
    if (isOrbit(level)) setMusicTheme('orbit');
    else if (isCern(level)) setMusicTheme('cern');
    else if (isAtacama(level)) setMusicTheme('atacama');
    else if (isLigo(level)) setMusicTheme('ligo');
    else if (isFermi(level)) setMusicTheme('fermilab', 1 + TIERS[level.tier].c * 0.35);
    else setMusicTheme('london');
    lensMix += ((lens === 'modern' ? 1 : 0) - lensMix) * Math.min(1, dt * 7);
    speech.update(dt);
    updateParticles(dt);
  }
  input.endStep();
}

function plaque(text: string): void {
  box(ctx, 420, 26, 440, 48, CREAM, 3, 10);
  ctx.fillStyle = OUTLINE;
  ctx.font = `700 23px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 640, 51);
}

function render(): void {
  view = fitCanvas(canvas, ctx);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, VIEW_H);
  ctx.clip();
  if (scene === 'title') drawTitle(ctx, time);
  else if (scene === 'map') drawMap(ctx, time, save.finished ? STOPS.length + 1 : save.unlockedLevel, time - entered);
  else {
    ctx.save();
    if (shake && !paused) {
      // zoom a touch so the edges never show while it rattles
      ctx.translate(640 + Math.sin(time * 90) * shake, 360 + Math.cos(time * 77) * shake);
      ctx.scale(1 + shake / 300, 1 + shake / 300);
      ctx.translate(-640, -360);
    }
    if (isOrbit(level)) drawOrbit(ctx, level, speech.text, lensMix);
    else if (isCern(level)) drawCern(ctx, level, speech.text, lensMix);
    else if (isAtacama(level)) drawAtacama(ctx, level, speech.text, lensMix);
    else if (isLigo(level)) drawLigo(ctx, level, speech.text, lensMix);
    else if (isFermi(level)) drawFermilab(ctx, level, speech.text, lensMix);
    else drawLondon(ctx, level, speech.text, lensMix);
    ctx.restore();
    // the ending and credits play without the HUD
    const cutscene = isOrbit(level) && (level.room === 'credits' || level.plugged >= 0);
    if (!cutscene) drawHud(ctx, { anchorKeys: save.anchorKeys, lens, muted: save.muted, time });
    if (!cutscene) plaque(isOrbit(level) ? 'LEVEL 6: ORBITAL FINALE' : isCern(level) ? 'LEVEL 5: CERN' : isAtacama(level) ? 'LEVEL 4: ATACAMA DESERT' : isLigo(level) ? 'LEVEL 3: LIGO' : isFermi(level) ? 'LEVEL 2: FERMILAB' : level.room === 'orchard' ? 'PROLOGUE: WOOLSTHORPE' : 'LEVEL 1: LONDON ROOFTOP LAB');
    if (paused) flat(ctx, 0, 0, VIEW_W, VIEW_H, 'rgba(30,27,46,0.55)');
    else drawQuit(ctx, inside(input.pointer, HUD_HITS.quit));
  }
  const stops = scene === 'map' ? STOPS.length : 0;
  buttons().forEach((b, i) => drawButton(ctx, b, inside(input.pointer, b) || (typed && focus === stops + i)));
  if (scene === 'map') {
    STOPS.forEach((s, i) => {
      if (typed && focus === i) {
        ctx.strokeStyle = '#FF6B57';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(s.at[0], s.at[1], 30 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (earned(i + 1)) drawMagnifier(ctx, magnifier(i), inside(input.pointer, magnifier(i)), !read.has(i + 1), time);
    });
    if (save.unlockedLevel > 1) drawButton(ctx, { id: '', label: 'Magnifier = Curious?', x: 1000, y: 646, w: 250, h: 50 }, false);
  }
  if (card) {
    drawCard(ctx, card, time);
    drawButton(ctx, { id: 'cool', label: 'Cool!', ...COOL }, inside(input.pointer, COOL) || typed);
  }
  if (time < toastUntil && scene === 'map') drawButton(ctx, { id: '', label: toast, x: 440, y: 640, w: 400, h: 50 }, false);
  // quick fade in whenever the scene changes
  const fade = 1 - (time - entered) / 0.35;
  if (fade > 0) flat(ctx, 0, 0, VIEW_W, VIEW_H, `rgba(30,27,46,${fade})`);
  ctx.restore();
}

let last = performance.now();
let acc = 0;
function frame(now: number): void {
  acc += Math.min((now - last) / 1000, 0.05);
  last = now;
  while (acc >= STEP) {
    update(STEP);
    acc -= STEP;
  }
  render();
  requestAnimationFrame(frame);
}
await Promise.all([loadSprites(), loadLondon(), loadFermilab(), loadLigo(), loadAtacama(), loadCern(), loadOrbit(), loadTitle()]);
// development only: ?room=orchard|seesaw|ricochet|muon|relay|neutrino|chasm|mirrors|chirp|switch|steps|lens|coaster|slit|smash|panel|airlock|dash|gate|ending|credits|map jumps straight there
if (import.meta.env.DEV) {
  const room = new URLSearchParams(location.search).get('room');
  const peekCard = Number(new URLSearchParams(location.search).get('card'));
  if (room === 'map') go('map');
  if (peekCard >= 1 && peekCard <= CARDS.length) { go('map'); card = peekCard; }
  if (room && room !== 'map' && !peekCard) go('level', room as RoomId);
}
last = performance.now();
requestAnimationFrame(frame);
