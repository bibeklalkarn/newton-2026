export interface Vec2 { x: number; y: number }
export type LensMode = 'classical' | 'modern';

export interface SaveState {
  unlockedLevel: number;          // 1..6
  anchorKeys: number;             // 0..5
  muted: boolean;
  volume: number;                 // 0..1
  curiousCards: number[];         // unlocked level numbers
  finished: boolean;              // the finale has been completed
}

/** How a character rig is posed this frame. Rigs are drawn with (x, y) = point between the feet. */
export interface RigPose {
  x: number;
  y: number;
  time: number;                   // seconds since boot, drives idle bob/blink
  facing: 1 | -1;                 // 1 = facing right
  scale?: number;                 // default 1
  walking?: boolean;
  airborne?: boolean;
  lift?: number;                  // draw this far above y (shadow stays at y)
  vy?: number;                    // vertical speed, positive = falling
  startled?: boolean;
  squash?: number;                // + stretched tall, - squashed flat
  pointing?: boolean;             // giving a hint or cheering
}
