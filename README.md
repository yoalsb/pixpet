# pixpet

[![pixpet animated preview](assets/preview.gif)](https://yoalsb.github.io/pixpet/)

**[Try the live interactive playground →](https://yoalsb.github.io/pixpet/)**

Zero-dependency interactive pixel-art pet mascots for **React** and **vanilla JS** websites.

Built with crisp 22×16 canvas sprites, hold-to-lift dragging with pendulum sway, gravity drop & wall bounce, tap-to-pet sparkles, double-click jump, auto-sleep, and `prefers-reduced-motion` support. No external images, no GIFs, no runtime dependencies.

## Install

```bash
npm install pixpet
```

## React Usage

```tsx
import { PixPet } from 'pixpet/react'

export function App() {
  return (
    <>
      <YourWebsite />
      <PixPet animal="cat" coat="tux" accent="#F7C927" />
    </>
  )
}
```

Multiple pets? Just mount more than one:

```tsx
<PixPet animal="cat" coat="tux" initialX={0.14} />
<PixPet animal="duck" coat="yellow" initialX={0.65} />
```

## Vanilla JS / TS Usage

```ts
import { createPixPet } from 'pixpet'

const pet = createPixPet({
  animal: 'cat',
  coat: 'ginger',
  accent: '#F7C927',
  draggable: true,
  sleepAfter: 26,
})

// Imperative controls
pet.pet()
pet.jump()
pet.sleep()
pet.update({ animal: 'duck', coat: 'mallard' })
pet.destroy()
```

## Animals (31 Species · 11 Locomotions · 8 Interactions)

| Category | Animals (`locomotion · interaction`) |
| --- | --- |
| **Pets (7)** | `cat` (`prowl · affection`), `dog` (`trot · affection`), `bunny` (`hop · affection`), `hamster` (`trot · zoomies`), `pig` (`trot · spin`), `sheep` (`trot · affection`), `cow` (`plod · affection`) |
| **Forest (6)** | `fox` (`prowl · zoomies`), `wolf` (`prowl · musical`), `bear` (`plod · stomp`), `raccoon` (`prowl · zoomies`), `squirrel` (`hop · zoomies`), `hedgehog` (`scuttle · hide`) |
| **Wild (6)** | `lion` (`prowl · stomp`), `tiger` (`prowl · stomp`), `elephant` (`plod · splash`), `panda` (`plod · spin`), `koala` (`plod · affection`), `capybara` (`prowl · affection`) |
| **Sky (6)** | `duck` (`waddle · musical`), `penguin` (`waddle · musical`), `chicken` (`strut · musical`), `owl` (`flutter · musical`), `bat` (`flutter · flutter`), `bee` (`flutter · flutter`) |
| **Critters (6)** | `frog` (`leap · musical`), `turtle` (`plod · hide`), `snake` (`slither · zoomies`), `crab` (`scuttle · hide`), `axolotl` (`float · splash`), `octopus` (`float · splash`) |

Each species comes with **3 distinct coat presets** (e.g. `cat`: `tux`, `cream`, `ginger`; `crab`: `coral`, `amber`, `blue`; `octopus`: `berry`, `ocean`, `mango`).

## Locomotion & Interactions

- **11 locomotion styles**: `prowl`, `trot`, `waddle` (`duck` & `penguin` only), `strut` (`chicken` head-bob strut), `hop`, `leap`, `plod`, `flutter` (species-tuned wingbeats: slow glide `owl`, agile swoop `bat`, rapid buzz `bee`), `slither`, `scuttle`, and `float` (underwater swim with bubbles).
- **8 tap interactions**: `affection` (hearts & sparkles), `musical` (`♪` notes), `zoomies` (turbo sprint dash), `hide` (shell/ball curl), `splash` (water droplets & bubbles), `flutter` (rising flap loop), `stomp` (heavy hop + impact burst), and `spin` (360° barrel roll).
- **Hold & drag** (mouse or touch): lift the pet up with dangling limbs & velocity sway.
- **Release**: species-aware gravity (flyers glide down, floaters drift, heavy animals thud with dust).
- **Double-click**: species-tuned jump, super leap, shell bonk, or 360° flip.
- **Idle**: curls up to sleep with floating `z Z z` after `sleepAfter` seconds.

## Options / Props

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `animal` | `PetAnimal` (31 species) | `'cat'` | Which mascot to render |
| `coat` | `string` | animal default | Coat color preset |
| `accent` | `string` | `'#F7C927'` | Color for hearts, sparkles, and tuxedo cat collar/eyes |
| `scale` | `number` | `3` | Integer pixel scale (`3` = `66×48px`) |
| `speed` | `number` | `46` | Walk speed in px/s on desktop |
| `draggable` | `boolean` | `true` | Enable hold-to-lift and gravity drop physics |
| `sleepAfter` | `number` | `26` | Seconds of inactivity before sleeping (`0` disables) |
| `zIndex` | `number` | `40` | CSS `z-index` for the fixed pet layer |
| `initialX` | `number` | `0.14` | Initial horizontal position (`0..1`) |
| `enabled` | `boolean` | `true` | *(React only)* Mount/unmount pet without removing parent |
| `onStateChange` | `(state) => void` | `undefined` | Fires when state changes (`walk`, `sit`, `sleep`, `jump`, `pet`, `carried`, `falling`) |

## License

MIT © [Alif Baha](https://alifbaha.pages.dev)
