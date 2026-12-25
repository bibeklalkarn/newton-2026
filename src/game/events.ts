/** What the level simulations hand back to main.ts, and the input they take. */
export type Sound =
  | 'jump' | 'land' | 'pop' | 'bell' | 'thud' | 'ratchet' | 'boing' | 'whoosh'
  | 'boost' | 'squelch' | 'bonk' | 'phase' | 'tick'
  | 'thump' | 'lock' | 'chirp' | 'squeak'
  | 'plink' | 'crystal' | 'mist'
  | 'clunk' | 'shimmer' | 'shutter' | 'zap' | 'beat' | 'smash';
export type LondonRoom = 'orchard' | 'seesaw' | 'ricochet';
export type FermiRoom = 'muon' | 'relay' | 'neutrino';
export type LigoRoom = 'chasm' | 'mirrors' | 'chirp';
export type AtacamaRoom = 'switch' | 'steps' | 'lens';
export type CernRoom = 'coaster' | 'slit' | 'smash';
export type OrbitRoom = 'panel' | 'airlock' | 'dash' | 'gate' | 'ending' | 'credits';
export type RoomId = LondonRoom | FermiRoom | LigoRoom | AtacamaRoom | CernRoom | OrbitRoom;
export type Event =
  | { type: 'say'; lines: string[] }
  | { type: 'sound'; name: Sound }
  | { type: 'burst'; kind: 'dust' | 'confetti'; x: number; y: number }
  | { type: 'room'; next: RoomId }
  | { type: 'tune'; offset: number } // two laser tones, this far out of step
  | { type: 'done' };

export interface Spot { x: number; y: number; label: string }
