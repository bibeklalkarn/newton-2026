/** What the level simulations hand back to main.ts, and the input they take. */
export type Sound =
  | 'jump' | 'land' | 'pop' | 'bell' | 'thud' | 'ratchet' | 'boing' | 'whoosh'
  | 'boost' | 'squelch' | 'bonk' | 'phase' | 'tick';
export type LondonRoom = 'orchard' | 'seesaw' | 'ricochet';
export type FermiRoom = 'muon' | 'relay' | 'neutrino';
export type RoomId = LondonRoom | FermiRoom;
export type Event =
  | { type: 'say'; lines: string[] }
  | { type: 'sound'; name: Sound }
  | { type: 'burst'; kind: 'dust' | 'confetti'; x: number; y: number }
  | { type: 'room'; next: RoomId }
  | { type: 'done' };

export interface Spot { x: number; y: number; label: string }
