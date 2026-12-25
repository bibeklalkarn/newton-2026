import type { Vec2 } from '../types';

export type Action = 'left' | 'right' | 'jump' | 'down' | 'turn' | 'interact' | 'lens' | 'hint' | 'mute' | 'pause';

const bindings = new Map<string, Action>([
  ['KeyA', 'left'], ['ArrowLeft', 'left'],
  ['KeyD', 'right'], ['ArrowRight', 'right'],
  ['Space', 'jump'], ['KeyW', 'jump'], ['ArrowUp', 'jump'],
  ['KeyS', 'down'], ['ArrowDown', 'down'],
  ['KeyE', 'interact'], ['KeyR', 'turn'],
  ['KeyQ', 'lens'], ['ShiftLeft', 'lens'], ['ShiftRight', 'lens'],
  ['KeyH', 'hint'], ['KeyM', 'mute'], ['Escape', 'pause'],
]);

export class Input {
  pointer: Vec2 = { x: 0, y: 0 };
  private activePointer: number | null = null;
  private clickPending = false;
  private readonly down = new Map<string, Action>();
  private readonly presses = new Set<Action>();
  private readonly codes = new Set<string>(); // raw keys, for menus
  private readonly listeners = new AbortController();

  constructor(canvas: HTMLCanvasElement, toVirtual: (clientX: number, clientY: number) => Vec2) {
    const options = { signal: this.listeners.signal };
    window.addEventListener('keydown', event => {
      if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
      if (event.ctrlKey || event.metaKey || event.altKey) return; // browser shortcuts
      if (!event.repeat) this.codes.add(event.code);
      const action = bindings.get(event.code);
      if (!action || event.repeat || this.down.has(event.code)) return;
      this.down.set(event.code, action);
      this.presses.add(action);
    }, options);
    window.addEventListener('keyup', event => this.down.delete(event.code), options);

    const updatePointer = (event: PointerEvent) => {
      this.pointer = toVirtual(event.clientX, event.clientY);
    };
    canvas.addEventListener('pointermove', event => {
      if (this.activePointer === event.pointerId || (this.activePointer === null && event.isPrimary)) {
        updatePointer(event);
      }
    }, options);
    canvas.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || this.pointerDown) return;
      updatePointer(event);
      this.activePointer = event.pointerId;
      this.clickPending = true;
      this.presses.add('interact');
    }, options);
    window.addEventListener('pointerup', event => {
      if (event.pointerId !== this.activePointer) return;
      updatePointer(event);
      this.activePointer = null;
    }, options);
    window.addEventListener('pointercancel', event => {
      if (event.pointerId === this.activePointer) this.activePointer = null;
    }, options);
    window.addEventListener('blur', () => this.reset(), options);
  }

  get pointerDown(): boolean { return this.activePointer !== null; }

  held(action: Action): boolean {
    if (action === 'interact' && this.pointerDown) return true;
    for (const value of this.down.values()) if (value === action) return true;
    return false;
  }

  pressed(action: Action): boolean { return this.presses.has(action); }
  clicked(): boolean { return this.clickPending; }
  hit(...codes: string[]): boolean { return codes.some(code => this.codes.has(code)); }

  endStep(): void {
    this.presses.clear();
    this.codes.clear();
    this.clickPending = false;
  }

  private reset(): void {
    this.down.clear();
    this.activePointer = null;
    this.endStep();
  }

  dispose(): void {
    this.listeners.abort();
    this.reset();
  }
}
