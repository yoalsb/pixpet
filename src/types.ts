export type PetAnimal =
  | 'cat'
  | 'duck'
  | 'dog'
  | 'fox'
  | 'bunny'
  | 'frog'
  | 'pig'
  | 'sheep'
  | 'cow'
  | 'hamster'
  | 'capybara'
  | 'bear'
  | 'panda'
  | 'raccoon'
  | 'squirrel'
  | 'hedgehog'
  | 'lion'
  | 'tiger'
  | 'elephant'
  | 'wolf'
  | 'koala'
  | 'penguin'
  | 'chicken'
  | 'owl'
  | 'bat'
  | 'bee'
  | 'turtle'
  | 'snake'
  | 'crab'
  | 'axolotl'
  | 'octopus'

export type PetCategory = 'pets' | 'forest' | 'wild' | 'sky' | 'critters'

export type PetLocomotion =
  | 'prowl'
  | 'trot'
  | 'waddle'
  | 'strut'
  | 'hop'
  | 'leap'
  | 'plod'
  | 'flutter'
  | 'slither'
  | 'scuttle'
  | 'float'

export type PetInteraction =
  | 'affection'
  | 'musical'
  | 'zoomies'
  | 'hide'
  | 'splash'
  | 'flutter'
  | 'stomp'
  | 'spin'

export type PetState = 'walk' | 'sit' | 'sleep' | 'jump' | 'pet' | 'carried' | 'falling'

export interface CoatPalette {
  body: string
  shade: string
  outline: string
  belly: string
  earIn: string
  eye: string
  collar: string
  stripe: string
}

export interface AnimalSpriteSet {
  id: PetAnimal
  defaultCoat: string
  /** Signature movement style for this species */
  locomotion: PetLocomotion
  /** Signature reaction when tapped or interacted with */
  interaction: PetInteraction
  /** Grouping used in docs and playground filters */
  category?: PetCategory
  /** Optional relative speed factor applied on top of base speed */
  speedMultiplier?: number
  /** Resting hover altitude in px for flyers/floaters */
  hoverHeight?: number
  coats: Record<string, CoatPalette>
  /** True if collar & dark-coat eyes should adopt the user's accent color */
  accentCoats?: string[]
  accentCollar?: boolean
  /** Pivot distance upward from bottom edge while dangling/carried (in unscaled pixels before scale/3 factor) */
  carryPivotY: number
  sprites: {
    walk: [string[], string[]]
    sit: string[]
    blink: string[]
    happy: [string[], string[]]
    jump: string[]
    sleep: [string[], string[]]
    carried: [string[], string[]]
  }
}

export interface PixPetOptions {
  /** Which animal mascot to render. Defaults to `'cat'`. */
  animal?: PetAnimal
  /** Coat preset key for the selected animal. */
  coat?: string
  /** Accent hex color used for hearts, sparkles, and optional collar/eyes. Defaults to `'#F7C927'`. */
  accent?: string
  /** Integer pixel scale multiplier (default `3` -> 66x48px). */
  scale?: number
  /** Walk speed in px/s on desktop. Mobile automatically scales down slightly. Defaults to `46`. */
  speed?: number
  /** Enable hold-to-lift, pendulum sway, and gravity drop/toss physics. Defaults to `true`. */
  draggable?: boolean
  /** Seconds of user inactivity before the pet curls up to sleep. Set `0` to disable. Defaults to `26`. */
  sleepAfter?: number
  /** Fixed CSS z-index for the pet layer. Defaults to `40`. */
  zIndex?: number
  /** Initial horizontal position as a fraction of viewport width (0..1). Defaults to `0.14`. */
  initialX?: number
  /** Container element to mount the pet in. Defaults to `document.body`. */
  container?: HTMLElement
  /** Accessible label for the interactive pet hit box. */
  ariaLabel?: string
  /** Optional callback fired when pet transitions between states. */
  onStateChange?: (state: PetState) => void
}

export interface PixPetInstance {
  /** Update appearance or behavior options live without recreating the pet. */
  update: (
    next: Partial<
      Pick<
        PixPetOptions,
        'animal' | 'coat' | 'accent' | 'scale' | 'speed' | 'draggable' | 'sleepAfter'
      >
    >,
  ) => void
  /** Trigger the species-specific happy interaction animation. */
  pet: () => void
  /** Trigger a species-specific hop / flip / swoop. */
  jump: () => void
  /** Force the pet to sleep immediately. */
  sleep: () => void
  /** Remove the pet DOM node, listeners, and animation loop cleanly. */
  destroy: () => void
}
