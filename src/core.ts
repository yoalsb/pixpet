import { ANIMALS } from './sprites'
import type {
  CoatPalette,
  PetAnimal,
  PetState,
  PixPetInstance,
  PixPetOptions,
} from './types'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  gravity?: number
  life: number
  maxLife: number
  kind: 'zzz' | 'heart' | 'star' | 'dust' | 'note' | 'drop' | 'bubble' | 'burst'
  char?: string
}

const GRAVITY = 1280
const SPRITE_COLS = 22
const SPRITE_ROWS = 16

export function createPixPet(options: PixPetOptions = {}): PixPetInstance {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      update: () => {},
      pet: () => {},
      jump: () => {},
      sleep: () => {},
      destroy: () => {},
    }
  }

  let cfg = {
    animal: options.animal ?? ('cat' as PetAnimal),
    coat: options.coat,
    accent: options.accent ?? '#F7C927',
    scale: Math.max(1, Math.round(options.scale ?? 3)),
    speed: options.speed ?? 46,
    draggable: options.draggable ?? true,
    sleepAfter: options.sleepAfter ?? 26,
    zIndex: options.zIndex ?? 40,
    initialX: options.initialX ?? 0.14,
    ariaLabel: options.ariaLabel ?? 'Interactive pixel pet',
  }

  const getBoxW = () => Math.max(92, SPRITE_COLS * cfg.scale + 42)
  const getBoxH = () => Math.max(102, SPRITE_ROWS * cfg.scale + 62)
  const getGroundY = () => getBoxH() - 6

  // Build isolated fixed wrapper + mini canvas + tight hit box
  const wrap = document.createElement('div')
  wrap.setAttribute('data-pixpet', cfg.animal)
  Object.assign(wrap.style, {
    position: 'fixed',
    left: '0px',
    bottom: 'env(safe-area-inset-bottom, 0px)',
    width: `${getBoxW()}px`,
    height: `${getBoxH()}px`,
    zIndex: String(cfg.zIndex),
    pointerEvents: 'none',
    willChange: 'transform',
  })

  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  Object.assign(canvas.style, {
    display: 'block',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    imageRendering: 'pixelated',
  })
  wrap.appendChild(canvas)

  const hit = document.createElement('button')
  hit.type = 'button'
  hit.setAttribute('aria-label', cfg.ariaLabel)
  hit.title = cfg.draggable
    ? 'Tap to pet · Hold to lift · Double-click to jump'
    : 'Tap to pet · Double-click to jump'
  Object.assign(hit.style, {
    position: 'absolute',
    bottom: '0px',
    left: '50%',
    width: `${Math.max(52, SPRITE_COLS * cfg.scale + 6)}px`,
    height: `${Math.max(46, SPRITE_ROWS * cfg.scale + 8)}px`,
    transform: 'translateX(-50%)',
    background: 'transparent',
    border: '0',
    padding: '0',
    margin: '0',
    pointerEvents: 'auto',
    touchAction: cfg.draggable ? 'none' : 'manipulation',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    cursor: cfg.draggable ? 'grab' : 'pointer',
    outline: 'none',
  })
  wrap.appendChild(hit)

  const mountTarget = options.container ?? document.body
  mountTarget.appendChild(wrap)

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    wrap.remove()
    return {
      update: () => {},
      pet: () => {},
      jump: () => {},
      sleep: () => {},
      destroy: () => {},
    }
  }

  const syncCanvasSize = () => {
    const bw = getBoxW()
    const bh = getBoxH()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    wrap.style.width = `${bw}px`
    wrap.style.height = `${bh}px`
    canvas.width = Math.floor(bw * dpr)
    canvas.height = Math.floor(bh * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.imageSmoothingEnabled = false
    hit.style.width = `${Math.max(52, SPRITE_COLS * cfg.scale + 6)}px`
    hit.style.height = `${Math.max(46, SPRITE_ROWS * cfg.scale + 8)}px`
  }
  syncCanvasSize()

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const edgePad = () => (window.innerWidth < 640 ? 4 : 12)
  const getMaxX = () =>
    Math.max(0, (document.documentElement.clientWidth || window.innerWidth) - getBoxW())
  const getMaxY = () => Math.max(0, window.innerHeight - getBoxH())

  const s = {
    x: Math.min(getMaxX(), Math.max(edgePad(), window.innerWidth * cfg.initialX)),
    y: 0,
    vx: 0,
    vy: 0,
    dir: (1 as 1 | -1),
    mode: (reduced ? 'sit' : 'walk') as PetState,
    modeTimer: reduced ? 9999 : 4.8 + Math.random() * 2.5,
    idleTime: 0,
    jumpT: 0,
    squashTimer: 0,
    zzzTimer: 0,
    swayAngle: 0,
    movePhase: 0,
    lastCycleAir: false,
    stepDustTimer: 0,
    bubbleTimer: 0,
    actionKind: null as null | 'zoomies' | 'hide' | 'spin' | 'flutter' | 'stomp',
    actionDuration: 0,
    hoverY: 0,
    lastHitBottom: -1,
    particles: [] as Particle[],
  }

  const getAnimalSet = () => ANIMALS[cfg.animal] ?? ANIMALS.cat

  const setMode = (next: PetState) => {
    if (s.mode === next) return
    if (s.mode === 'walk' || next === 'walk') {
      s.movePhase = 0
      s.lastCycleAir = false
      s.stepDustTimer = 0
    }
    if (next !== 'pet') {
      s.actionKind = null
      s.actionDuration = 0
    }
    s.mode = next
    options.onStateChange?.(next)
  }

  const wakeUp = () => {
    s.idleTime = 0
    if (s.mode === 'sleep') {
      setMode('sit')
      s.modeTimer = 2.4
    }
  }

  const spawnParticles = (kind: Particle['kind'], count = 1) => {
    const bw = getBoxW()
    const groundY = getGroundY()
    const headH = SPRITE_ROWS * cfg.scale * 0.72 + s.hoverY
    for (let i = 0; i < count; i++) {
      if (kind === 'zzz') {
        s.particles.push({
          x: bw * 0.5 + s.dir * 12 + (Math.random() - 0.5) * 6,
          y: groundY - headH * 0.85,
          vx: 6 + Math.random() * 6,
          vy: -18 - Math.random() * 8,
          life: 0,
          maxLife: 1.4,
          kind: 'zzz',
          char: Math.random() > 0.45 ? 'z' : 'Z',
        })
      } else if (kind === 'note') {
        s.particles.push({
          x: bw * 0.5 + (Math.random() - 0.5) * 22,
          y: groundY - headH,
          vx: (Math.random() - 0.5) * 28,
          vy: -26 - Math.random() * 18,
          life: 0,
          maxLife: 1.05,
          kind: 'note',
          char: Math.random() > 0.5 ? '♪' : '♫',
        })
      } else if (kind === 'drop') {
        const ang = -Math.PI * 0.2 - Math.random() * Math.PI * 0.6
        const spd = 48 + Math.random() * 36
        s.particles.push({
          x: bw * 0.5 + s.dir * 6 + (Math.random() - 0.5) * 14,
          y: groundY - headH * 0.85,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          gravity: 220,
          life: 0,
          maxLife: 0.75,
          kind: 'drop',
        })
      } else if (kind === 'bubble') {
        s.particles.push({
          x: bw * 0.5 + (Math.random() - 0.5) * 26,
          y: groundY - headH * 0.75,
          vx: (Math.random() - 0.5) * 18,
          vy: -18 - Math.random() * 20,
          life: 0,
          maxLife: 1.15,
          kind: 'bubble',
        })
      } else if (kind === 'burst') {
        const ang = -Math.PI * 0.18 - Math.random() * Math.PI * 0.64
        const spd = 34 + Math.random() * 28
        s.particles.push({
          x: bw * 0.5 + (Math.random() - 0.5) * 18,
          y: groundY - headH,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.68,
          kind: 'burst',
          char: i === 0 ? '!' : '✦',
        })
      } else if (kind === 'heart' || kind === 'star') {
        const ang = -Math.PI * 0.2 - Math.random() * Math.PI * 0.6
        const spd = 22 + Math.random() * 24
        s.particles.push({
          x: bw * 0.5 + (Math.random() - 0.5) * 20,
          y: groundY - headH,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.85,
          kind,
        })
      } else {
        s.particles.push({
          x: bw * 0.5 + (Math.random() - 0.5) * 22,
          y: groundY - s.hoverY - 1,
          vx: (Math.random() - 0.5) * 46,
          vy: -8 - Math.random() * 20,
          life: 0,
          maxLife: 0.44,
          kind: 'dust',
        })
      }
    }
  }

  const triggerPet = () => {
    const animalSet = getAnimalSet()
    const interaction = animalSet.interaction
    s.idleTime = 0
    setMode('pet')
    s.actionKind = null

    if (interaction === 'musical') {
      s.modeTimer = 1.65
      s.actionDuration = 1.65
      spawnParticles('note', 3)
      spawnParticles('star', 1)
    } else if (interaction === 'zoomies') {
      s.actionKind = 'zoomies'
      s.modeTimer = 1.55
      s.actionDuration = 1.55
      spawnParticles('dust', 4)
      spawnParticles('star', 2)
    } else if (interaction === 'hide') {
      s.actionKind = 'hide'
      s.modeTimer = 1.25
      s.actionDuration = 1.25
      spawnParticles('star', 2)
      spawnParticles('dust', 2)
    } else if (interaction === 'splash') {
      s.modeTimer = 1.55
      s.actionDuration = 1.55
      spawnParticles('drop', 6)
      spawnParticles('bubble', 4)
    } else if (interaction === 'flutter') {
      s.actionKind = 'flutter'
      s.modeTimer = 1.35
      s.actionDuration = 1.35
      spawnParticles('star', 4)
    } else if (interaction === 'stomp') {
      s.actionKind = 'stomp'
      s.stepDustTimer = 0
      s.modeTimer = 1.15
      s.actionDuration = 1.15
      spawnParticles('burst', 3)
    } else if (interaction === 'spin') {
      s.actionKind = 'spin'
      s.modeTimer = 0.92
      s.actionDuration = 0.92
      spawnParticles('star', 3)
      spawnParticles('dust', 2)
    } else {
      s.modeTimer = 1.6
      s.actionDuration = 1.6
      spawnParticles('heart', 2)
      spawnParticles('star', 2)
    }
  }

  const triggerJump = () => {
    if (s.mode === 'carried' || s.mode === 'falling') return
    s.idleTime = 0
    setMode('jump')
    s.jumpT = 0
    s.modeTimer = 0.85
  }

  const triggerSleep = () => {
    if (s.mode === 'carried' || s.mode === 'falling') return
    s.y = 0
    setMode('sleep')
    s.modeTimer = 999
    s.zzzTimer = 0.15
  }

  // Drag / lift pointer state
  const drag = {
    pointerId: null as number | null,
    downX: 0,
    downY: 0,
    lastX: 0,
    lastTime: 0,
    holdTimer: null as number | null,
    carrying: false,
  }

  const startCarry = () => {
    if (!cfg.draggable || drag.carrying) return
    drag.carrying = true
    s.idleTime = 0
    setMode('carried')
    s.vx = 0
    s.vy = 0
    hit.style.cursor = 'grabbing'
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(14)
    }
  }

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    drag.pointerId = e.pointerId
    drag.downX = e.clientX
    drag.downY = e.clientY
    drag.lastX = e.clientX
    drag.lastTime = performance.now()
    drag.carrying = false

    try {
      hit.setPointerCapture(e.pointerId)
    } catch {
      // Ignore capture errors
    }

    if (cfg.draggable) {
      if (drag.holdTimer !== null) window.clearTimeout(drag.holdTimer)
      const delay = e.pointerType === 'touch' ? 180 : 120
      drag.holdTimer = window.setTimeout(() => {
        drag.holdTimer = null
        startCarry()
      }, delay)
    }
  }

  const onPointerMove = (e: PointerEvent) => {
    if (drag.pointerId !== e.pointerId) return
    if (cfg.draggable && !drag.carrying && Math.hypot(e.clientX - drag.downX, e.clientY - drag.downY) > 6) {
      if (drag.holdTimer !== null) {
        window.clearTimeout(drag.holdTimer)
        drag.holdTimer = null
      }
      startCarry()
    }
    if (!drag.carrying) return

    const now = performance.now()
    const dt = Math.max(0.008, (now - drag.lastTime) / 1000)
    const dx = e.clientX - drag.lastX
    const instVx = dx / dt

    s.vx = s.vx * 0.6 + instVx * 0.4
    if (Math.abs(instVx) > 25) {
      s.dir = instVx < 0 ? -1 : 1
    }
    s.x = e.clientX - getBoxW() * 0.5
    s.y = Math.max(0, window.innerHeight - e.clientY - SPRITE_ROWS * cfg.scale * 0.82)

    drag.lastX = e.clientX
    drag.lastTime = now
  }

  const onPointerFinish = (e: PointerEvent) => {
    if (drag.pointerId !== e.pointerId) return
    if (drag.holdTimer !== null) {
      window.clearTimeout(drag.holdTimer)
      drag.holdTimer = null
    }
    try {
      hit.releasePointerCapture(e.pointerId)
    } catch {
      // Ignore release errors
    }

    hit.style.cursor = cfg.draggable ? 'grab' : 'pointer'
    const wasCarrying = drag.carrying
    drag.carrying = false
    drag.pointerId = null

    if (wasCarrying) {
      if (s.y > 4) {
        setMode('falling')
        s.vy = 0
        s.vx = Math.max(-340, Math.min(340, s.vx * 0.42))
      } else {
        s.y = 0
        s.vx = 0
        s.swayAngle = 0
        setMode('sit')
        s.modeTimer = 1.8
      }
      return
    }

    triggerPet()
  }

  const onContextMenu = (e: MouseEvent) => e.preventDefault()

  hit.addEventListener('pointerdown', onPointerDown)
  hit.addEventListener('pointermove', onPointerMove)
  hit.addEventListener('pointerup', onPointerFinish)
  hit.addEventListener('pointercancel', onPointerFinish)
  hit.addEventListener('dblclick', triggerJump)
  hit.addEventListener('contextmenu', onContextMenu)
  window.addEventListener('pointerdown', wakeUp, { passive: true })
  window.addEventListener('scroll', wakeUp, { passive: true })

  const drawSprite = (
    grid: string[],
    cx: number,
    bottomY: number,
    dir: 1 | -1,
    palette: CoatPalette,
    sx = 1,
    sy = 1,
    angle = 0,
    pivotOffsetFromBottom = 0,
  ) => {
    const px = cfg.scale
    const drawW = grid[0].length * px
    const drawH = grid.length * px
    const map: Record<string, string> = {
      o: palette.outline,
      b: palette.body,
      d: palette.stripe,
      s: palette.shade,
      w: palette.belly,
      p: palette.earIn,
      e: palette.eye,
      c: palette.collar,
    }
    ctx.save()
    ctx.translate(Math.round(cx), Math.round(bottomY - pivotOffsetFromBottom))
    if (angle !== 0) ctx.rotate(angle)
    ctx.scale(dir * sx, sy)
    ctx.translate(-Math.round(drawW / 2), -drawH + pivotOffsetFromBottom)
    for (let r = 0; r < grid.length; r++) {
      const line = grid[r]
      for (let c = 0; c < line.length; c++) {
        const ch = line[c]
        if (ch === '.') continue
        ctx.fillStyle = map[ch] || palette.body
        ctx.fillRect(c * px, r * px, px, px)
      }
    }
    ctx.restore()
  }

  let rafId = 0
  let lastNow = performance.now()
  let lastDraw = 0
  let destroyed = false

  const tick = (now: number) => {
    if (destroyed) return
    rafId = window.requestAnimationFrame(tick)
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000))
    lastNow = now

    const maxX = getMaxX()
    const maxY = getMaxY()
    const minX = edgePad()
    const rightBound = Math.max(minX, maxX - minX)

    s.idleTime += dt
    s.modeTimer -= dt
    if (s.squashTimer > 0) s.squashTimer = Math.max(0, s.squashTimer - dt)

    if (
      !reduced &&
      s.mode !== 'pet' &&
      s.mode !== 'jump' &&
      s.mode !== 'carried' &&
      s.mode !== 'falling'
    ) {
      if (cfg.sleepAfter > 0 && s.idleTime > cfg.sleepAfter && s.mode !== 'sleep') {
        setMode('sleep')
        s.modeTimer = 999
        s.zzzTimer = 0.2
      } else if (s.modeTimer <= 0 && s.mode !== 'sleep') {
        if (s.mode === 'walk') {
          if (Math.random() < 0.16) {
            setMode('jump')
            s.jumpT = 0
            s.modeTimer = 0.85
          } else {
            setMode('sit')
            s.modeTimer = 2.8 + Math.random() * 3.2
          }
        } else {
          const usableW = Math.max(1, maxX - minX)
          const ratio = (s.x - minX) / usableW
          if (ratio > 0.78) {
            s.dir = -1
          } else if (ratio < 0.22) {
            s.dir = 1
          } else {
            s.dir = Math.random() < 0.7 ? (s.dir === 1 ? -1 : 1) : s.dir
          }
          setMode('walk')
          s.modeTimer = 3.5 + Math.random() * 3.8
        }
      }
    } else if (s.mode === 'pet' && s.modeTimer <= 0) {
      setMode('sit')
      s.modeTimer = 2.2
    }

    const animalSet = getAnimalSet()
    const loco = animalSet.locomotion
    const interaction = animalSet.interaction
    const speedMult = animalSet.speedMultiplier ?? 1
    const baseHover =
      loco === 'flutter'
        ? animalSet.hoverHeight ?? 24
        : loco === 'float'
          ? animalSet.hoverHeight ?? 20
          : 0

    let jumpOffsetY = 0
    let sx = 1
    let sy = 1
    let angle = 0
    let walkSpriteOverride: string[] | null = null
    let walkFrameRate = 7
    let targetHover = 0

    if (s.mode === 'carried') {
      const targetAngle = Math.max(-0.42, Math.min(0.42, -s.vx * 0.00085))
      s.swayAngle += (targetAngle - s.swayAngle) * (1 - Math.exp(-14 * dt))
      s.vx *= Math.exp(-8 * dt)
      const wiggle = Math.sin(now / 1000 * 9.5)
      angle = s.swayAngle + wiggle * 0.045
      sx = 0.96 - Math.abs(wiggle) * 0.02
      sy = 1.04 + Math.abs(wiggle) * 0.02
      s.x = Math.max(0, Math.min(maxX, s.x))
      s.y = Math.max(0, Math.min(maxY, s.y))
      wrap.style.transform = `translate3d(${s.x.toFixed(1)}px, ${(-s.y).toFixed(1)}px, 0)`
    } else if (s.mode === 'falling') {
      const gravFactor =
        loco === 'float' ? 0.28 : loco === 'flutter' ? 0.36 : loco === 'plod' ? 1.32 : 1
      s.vy -= GRAVITY * gravFactor * dt
      s.y += s.vy * dt
      s.x += s.vx * dt

      if (s.x < minX) {
        s.x = minX
        s.vx = Math.abs(s.vx) * 0.52
        s.dir = 1
      } else if (s.x > rightBound) {
        s.x = rightBound
        s.vx = -Math.abs(s.vx) * 0.52
        s.dir = -1
      }

      const fallRatio = Math.min(1, Math.abs(s.vy) / 900)
      sx = 1 - fallRatio * 0.1
      sy = 1 + fallRatio * 0.12
      s.swayAngle *= Math.exp(-9 * dt)
      angle = s.swayAngle

      if (s.y <= 0) {
        s.y = 0
        s.vy = 0
        s.vx = 0
        s.swayAngle = 0
        s.squashTimer = loco === 'plod' ? 0.32 : 0.24
        setMode(loco === 'flutter' || loco === 'float' ? 'walk' : 'sit')
        s.modeTimer = loco === 'flutter' || loco === 'float' ? 4.2 : 1.9
        if (loco === 'plod') {
          spawnParticles('dust', 8)
          spawnParticles('burst', 1)
        } else if (loco !== 'float') {
          spawnParticles('dust', 5)
        } else {
          spawnParticles('bubble', 3)
        }
      }
      wrap.style.transform = `translate3d(${s.x.toFixed(1)}px, ${(-s.y).toFixed(1)}px, 0)`
    } else if (s.mode === 'pet') {
      const progress = s.actionDuration > 0 ? 1 - Math.max(0, s.modeTimer / s.actionDuration) : 0
      targetHover = baseHover
      if (s.actionKind === 'zoomies') {
        const sprint = (window.innerWidth < 640 ? cfg.speed * 0.78 : cfg.speed) * 3.1
        s.x += s.dir * sprint * dt
        if (s.x >= rightBound) {
          s.x = rightBound
          s.dir = -1
          spawnParticles('dust', 3)
        } else if (s.x <= minX) {
          s.x = minX
          s.dir = 1
          spawnParticles('dust', 3)
        }
        jumpOffsetY = -Math.abs(Math.sin(progress * Math.PI * 10)) * 7
        angle = s.dir * 0.08
        s.stepDustTimer += dt
        if (s.stepDustTimer >= 0.14) {
          s.stepDustTimer = 0
          spawnParticles('dust', 1)
        }
        wrap.style.transform = `translate3d(${s.x.toFixed(1)}px, 0, 0)`
      } else if (s.actionKind === 'hide') {
        const tuck =
          progress < 0.16
            ? progress / 0.16
            : progress > 0.78
              ? (1 - progress) / 0.22
              : 1
        sx = 1 + tuck * 0.24
        sy = 1 - tuck * 0.28
        jumpOffsetY = tuck * 3
      } else if (s.actionKind === 'spin') {
        const hop = Math.sin(progress * Math.PI)
        jumpOffsetY = -hop * 22
        angle = progress * Math.PI * 2 * s.dir
      } else if (s.actionKind === 'flutter') {
        jumpOffsetY = -Math.sin(progress * Math.PI) * 20
        angle = Math.sin(progress * Math.PI * 6) * 0.14
      } else if (s.actionKind === 'stomp') {
        if (progress < 0.45) {
          const u = progress / 0.45
          jumpOffsetY = -Math.sin(u * Math.PI) * 18
          sx = 1 - Math.sin(u * Math.PI) * 0.08
          sy = 1 + Math.sin(u * Math.PI) * 0.12
        } else {
          if (s.stepDustTimer === 0) {
            s.stepDustTimer = 1
            spawnParticles('dust', 6)
          }
          const u = (progress - 0.45) / 0.55
          sx = 1 + (1 - u) * 0.22
          sy = 1 - (1 - u) * 0.2
        }
      } else {
        jumpOffsetY = -Math.abs(Math.sin(progress * Math.PI * 4)) * 4
      }
    } else if (s.mode === 'walk') {
      const baseSpeed = (window.innerWidth < 640 ? cfg.speed * 0.78 : cfg.speed) * speedMult
      s.movePhase += dt

      if (loco === 'trot') {
        if (cfg.animal === 'sheep') {
          // Gentle fluffy meadow amble
          s.x += s.dir * baseSpeed * 0.85 * dt
          const step = Math.abs(Math.sin(s.movePhase * 4.8))
          jumpOffsetY = -step * 1.4
          sx = 1 + (1 - step) * 0.03
          sy = 1 - (1 - step) * 0.03
          angle = Math.sin(s.movePhase * 4.8) * 0.025
          walkFrameRate = 4.8
        } else if (cfg.animal === 'pig') {
          // Short cheerful piglet trot
          s.x += s.dir * baseSpeed * 0.96 * dt
          jumpOffsetY = -Math.abs(Math.sin(s.movePhase * 6.8)) * 2.0
          angle = s.dir * 0.02
          walkFrameRate = 6.8
        } else {
          s.x += s.dir * baseSpeed * 1.15 * dt
          jumpOffsetY = -Math.abs(Math.sin(s.movePhase * 9.5)) * 3.5
          angle = s.dir * 0.04
          walkFrameRate = 9.5
        }
      } else if (loco === 'waddle') {
        s.x += s.dir * baseSpeed * 0.76 * dt
        angle = Math.sin(s.movePhase * 6.8) * 0.12
        jumpOffsetY = -Math.abs(Math.sin(s.movePhase * 6.8)) * 2.4
        walkFrameRate = 6.2
      } else if (loco === 'strut') {
        // Chicken peck-and-bob strut: crisp steps with subtle forward nod
        const step = Math.sin(s.movePhase * 8.5)
        s.x += s.dir * baseSpeed * (0.7 + Math.max(0, step) * 0.55) * dt
        jumpOffsetY = -Math.max(0, step) * 1.8
        angle = s.dir * (step * 0.08 + 0.02)
        walkFrameRate = 8.5
      } else if (loco === 'hop') {
        const isSquirrel = cfg.animal === 'squirrel'
        const cycle = isSquirrel ? 0.66 : 0.78
        const u = (s.movePhase % cycle) / cycle
        const inAir = u >= 0.16 && u < 0.64
        if (u < 0.16) {
          const p = u / 0.16
          sx = 1 + 0.14 * p
          sy = 1 - 0.14 * p
          angle = s.dir * 0.08 * p
          walkSpriteOverride = animalSet.sprites.sit
        } else if (inAir) {
          const sub = (u - 0.16) / 0.48
          s.x += s.dir * baseSpeed * (isSquirrel ? 2.15 : 1.9) * dt
          jumpOffsetY = -Math.sin(sub * Math.PI) * (isSquirrel ? 24 : 18)
          const slope = Math.cos(sub * Math.PI) // +1 takeoff, 0 peak, -1 dive
          angle = -s.dir * slope * (isSquirrel ? 0.18 : 0.1)
          sx = 1 - Math.abs(slope) * 0.1
          sy = 1 + Math.abs(slope) * 0.12
          walkSpriteOverride = animalSet.sprites.jump
        } else if (u < 0.8) {
          if (s.lastCycleAir) spawnParticles('dust', 2)
          const p = (u - 0.64) / 0.16
          sx = 1 + 0.13 * (1 - p)
          sy = 1 - 0.13 * (1 - p)
          angle = s.dir * 0.06 * (1 - p)
          walkSpriteOverride = animalSet.sprites.sit
        } else {
          walkSpriteOverride = animalSet.sprites.sit
        }
        s.lastCycleAir = inAir
      } else if (loco === 'leap') {
        const cycle = 1.25
        const u = (s.movePhase % cycle) / cycle
        const inAir = u >= 0.14 && u < 0.52
        if (u < 0.14) {
          const p = u / 0.14
          sx = 1 + 0.18 * p
          sy = 1 - 0.18 * p
          walkSpriteOverride = animalSet.sprites.sit
        } else if (inAir) {
          const sub = (u - 0.14) / 0.38
          s.x += s.dir * baseSpeed * 2.6 * dt
          jumpOffsetY = -Math.sin(sub * Math.PI) * 32
          const st = Math.cos(sub * Math.PI)
          sx = 1 - Math.abs(st) * 0.12
          sy = 1 + Math.abs(st) * 0.14
          walkSpriteOverride = animalSet.sprites.jump
        } else if (u < 0.66) {
          if (s.lastCycleAir) spawnParticles('dust', 3)
          const p = (u - 0.52) / 0.14
          sx = 1 + 0.16 * (1 - p)
          sy = 1 - 0.16 * (1 - p)
          walkSpriteOverride = animalSet.sprites.sit
        } else {
          walkSpriteOverride = animalSet.sprites.sit
        }
        s.lastCycleAir = inAir
      } else if (loco === 'plod') {
        s.x += s.dir * baseSpeed * 0.78 * dt
        const stomp = Math.abs(Math.sin(s.movePhase * 3.4))
        jumpOffsetY = -stomp * 1.8
        sx = 1 + (1 - stomp) * 0.04
        sy = 1 - (1 - stomp) * 0.04
        walkFrameRate = 3.4
        if (cfg.animal === 'elephant' || cfg.animal === 'cow' || cfg.animal === 'bear') {
          s.stepDustTimer += dt
          if (s.stepDustTimer >= 1.35) {
            s.stepDustTimer = 0
            spawnParticles('dust', 1)
          }
        }
      } else if (loco === 'flutter') {
        s.x += s.dir * baseSpeed * 1.15 * dt
        targetHover = baseHover
        if (cfg.animal === 'bee') {
          // Hyper buzzing hover
          jumpOffsetY = -Math.sin(s.movePhase * 9.5) * 3.5 - Math.sin(s.movePhase * 22) * 1.2
          angle = s.dir * 0.08
          walkFrameRate = 18
        } else if (cfg.animal === 'owl') {
          // Silent steady glide
          jumpOffsetY = -Math.sin(s.movePhase * 2.8) * 6.5
          angle = s.dir * (Math.cos(s.movePhase * 2.8) * 0.05)
          walkFrameRate = 5.5
        } else {
          // Bat agile swoop-flap
          jumpOffsetY = -Math.sin(s.movePhase * 5.2) * 8
          angle = s.dir * 0.09
          walkFrameRate = 8.5
        }
      } else if (loco === 'slither') {
        s.x += s.dir * baseSpeed * 0.88 * dt
        const wave = Math.sin(s.movePhase * 6)
        sx = 1 + wave * 0.08
        sy = 1 - wave * 0.06
        angle = wave * 0.03
        walkFrameRate = 6.5
      } else if (loco === 'scuttle') {
        const pace = cfg.animal === 'hedgehog' ? 1.0 : 1.22
        s.x += s.dir * baseSpeed * pace * dt
        jumpOffsetY = -Math.abs(Math.sin(s.movePhase * 13)) * 1.8
        angle = Math.sin(s.movePhase * 13) * 0.045
        walkFrameRate = cfg.animal === 'hedgehog' ? 11 : 13
      } else if (loco === 'float') {
        s.x += s.dir * baseSpeed * 0.72 * dt
        targetHover = baseHover
        const drift = Math.sin(s.movePhase * 2.4)
        jumpOffsetY = -drift * 7.5
        sy = 1 + drift * 0.06
        sx = 1 - drift * 0.04
        walkFrameRate = 3.6
        s.bubbleTimer += dt
        if (s.bubbleTimer >= 1.6) {
          s.bubbleTimer = 0
          spawnParticles('bubble', 1)
        }
      } else {
        // 'prowl': smooth stealthy glide (subtle sneaky shuffle for raccoon)
        s.x += s.dir * baseSpeed * dt
        if (cfg.animal === 'raccoon') {
          jumpOffsetY = -Math.abs(Math.sin(s.movePhase * 6.4)) * 1.2
          angle = Math.sin(s.movePhase * 6.4) * 0.03
          walkFrameRate = 6.4
        } else if (speedMult > 1.05) {
          jumpOffsetY = -Math.abs(Math.sin(s.movePhase * 8)) * 1.2
          walkFrameRate = 8
        }
      }

      if (s.x >= rightBound) {
        s.x = rightBound
        s.dir = -1
      } else if (s.x <= minX) {
        s.x = minX
        s.dir = 1
      }
      s.y = 0
      wrap.style.transform = `translate3d(${s.x.toFixed(1)}px, 0, 0)`
    } else if (s.mode === 'jump') {
      const prev = s.jumpT
      const rate = interaction === 'hide' ? 1.7 : loco === 'leap' ? 1.15 : 1.35
      s.jumpT = Math.min(1, s.jumpT + dt * rate)
      targetHover = baseHover
      if (interaction === 'hide') {
        const tuck = Math.sin(s.jumpT * Math.PI)
        sx = 1 + 0.22 * tuck
        sy = 1 - 0.24 * tuck
        jumpOffsetY = -Math.sin(s.jumpT * Math.PI) * 8
        if (prev < 0.5 && s.jumpT >= 0.5) spawnParticles('dust', 3)
      } else if (interaction === 'spin') {
        jumpOffsetY = -Math.sin(s.jumpT * Math.PI) * 32
        angle = s.jumpT * Math.PI * 2 * s.dir
        if (prev < 0.85 && s.jumpT >= 0.85) spawnParticles('dust', 4)
      } else {
        const height =
          loco === 'leap' ? 40 : loco === 'flutter' || loco === 'float' ? 24 : 28
        if (s.jumpT < 0.14) {
          const u = s.jumpT / 0.14
          sx = 1 + 0.14 * u
          sy = 1 - 0.14 * u
        } else if (s.jumpT < 0.78) {
          const u = (s.jumpT - 0.14) / 0.64
          jumpOffsetY = -Math.sin(u * Math.PI) * height
          const st = Math.cos(u * Math.PI)
          sx = 1 - Math.abs(st) * 0.1
          sy = 1 + Math.abs(st) * 0.12
        } else {
          if (prev < 0.78) spawnParticles(loco === 'float' ? 'bubble' : 'dust', 4)
          const u = (s.jumpT - 0.78) / 0.22
          sx = 1 + 0.12 * (1 - u)
          sy = 1 - 0.12 * (1 - u)
        }
      }
      if (s.jumpT >= 1) {
        setMode(loco === 'flutter' || loco === 'float' ? 'walk' : 'sit')
        s.modeTimer = 2.5 + Math.random() * 2
      }
    } else if (s.mode === 'sleep') {
      s.zzzTimer += dt
      if (s.zzzTimer >= 1.1) {
        s.zzzTimer = 0
        spawnParticles('zzz', 1)
      }
    }

    // Smooth hover altitude transition for flyers & floaters
    s.hoverY += (targetHover - s.hoverY) * (1 - Math.exp(-6 * dt))
    const hitBottom = Math.round(Math.max(0, s.hoverY))
    if (hitBottom !== s.lastHitBottom) {
      s.lastHitBottom = hitBottom
      hit.style.bottom = `${hitBottom}px`
    }

    if (s.squashTimer > 0 && s.mode === 'sit') {
      const u = s.squashTimer / 0.24
      sx = 1 + 0.18 * u
      sy = 1 - 0.18 * u
    }

    if (s.x > maxX) {
      s.x = maxX
      wrap.style.transform = `translate3d(${s.x.toFixed(1)}px, ${(-s.y).toFixed(1)}px, 0)`
    }

    const busy =
      (s.mode === 'walk' && loco !== 'prowl') ||
      s.mode === 'jump' ||
      s.mode === 'pet' ||
      s.mode === 'carried' ||
      s.mode === 'falling' ||
      Math.abs(targetHover - s.hoverY) > 0.2 ||
      s.squashTimer > 0 ||
      s.particles.length > 0
    if (!busy && now - lastDraw < 42) return
    lastDraw = now

    const t = now / 1000
    const coatKey = cfg.coat && animalSet.coats[cfg.coat] ? cfg.coat : animalSet.defaultCoat
    const baseCoat = animalSet.coats[coatKey]
    const useAccentEyes = Boolean(animalSet.accentCoats?.includes(coatKey))
    const palette: CoatPalette = {
      ...baseCoat,
      collar: animalSet.accentCollar ? cfg.accent : baseCoat.collar,
      eye: useAccentEyes ? cfg.accent : baseCoat.eye,
    }

    let sprite = animalSet.sprites.sit
    let drawDir: 1 | -1 = s.dir
    let pivotFromBottom = 0

    if (s.mode === 'carried' || s.mode === 'falling') {
      sprite = Math.floor(t * 7.5) % 2 === 0 ? animalSet.sprites.carried[0] : animalSet.sprites.carried[1]
      drawDir = 1
      pivotFromBottom = (animalSet.carryPivotY / 3) * cfg.scale
    } else if (s.mode === 'walk') {
      sprite =
        walkSpriteOverride ??
        (Math.floor(s.movePhase * walkFrameRate) % 2 === 0
          ? animalSet.sprites.walk[0]
          : animalSet.sprites.walk[1])
    } else if (s.mode === 'sleep') {
      sprite = Math.floor(t * 1.3) % 2 === 0 ? animalSet.sprites.sleep[0] : animalSet.sprites.sleep[1]
    } else if (s.mode === 'pet') {
      if (s.actionKind === 'hide') {
        sprite = animalSet.sprites.sleep[0]
      } else if (s.actionKind === 'zoomies') {
        sprite =
          Math.floor(t * 14) % 2 === 0 ? animalSet.sprites.walk[0] : animalSet.sprites.walk[1]
      } else if (s.actionKind === 'flutter') {
        sprite =
          Math.floor(t * 14) % 2 === 0 ? animalSet.sprites.walk[0] : animalSet.sprites.walk[1]
      } else {
        sprite =
          Math.floor(t * 6) % 2 === 0 ? animalSet.sprites.happy[0] : animalSet.sprites.happy[1]
      }
    } else if (s.mode === 'jump') {
      sprite = animalSet.sprites.jump
    } else {
      sprite = t % 4.1 > 3.92 ? animalSet.sprites.blink : animalSet.sprites.sit
    }

    const bw = getBoxW()
    const bh = getBoxH()
    const groundY = getGroundY()
    ctx.clearRect(0, 0, bw, bh)

    const totalOffsetY = jumpOffsetY - s.hoverY

    if (s.y < 14) {
      const liftFade = Math.max(0, 1 - s.y / 14)
      const sh = Math.max(0.32, 1 + totalOffsetY / 78)
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.42 * liftFade * Math.max(0.4, sh)).toFixed(3)})`
      ctx.beginPath()
      ctx.ellipse(bw * 0.5, groundY + 1, 20 * (cfg.scale / 3) * sh, 3 * sh, 0, 0, Math.PI * 2)
      ctx.fill()
    }

    drawSprite(
      sprite,
      bw * 0.5,
      groundY + totalOffsetY + 2,
      drawDir,
      palette,
      sx,
      sy,
      angle,
      pivotFromBottom,
    )

    s.particles = s.particles.filter((p) => {
      p.life += dt
      if (p.life >= p.maxLife) return false
      if (p.gravity) p.vy += p.gravity * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      const alpha = 1 - p.life / p.maxLife
      ctx.save()
      ctx.globalAlpha = alpha
      if (p.kind === 'zzz') {
        ctx.fillStyle = '#F2F2F0'
        ctx.font = 'bold 11px monospace'
        ctx.fillText(p.char || 'z', p.x, p.y)
      } else if (p.kind === 'note') {
        ctx.fillStyle = cfg.accent
        ctx.font = 'bold 12px sans-serif'
        ctx.fillText(p.char || '♪', p.x, p.y)
      } else if (p.kind === 'burst') {
        ctx.fillStyle = cfg.accent
        ctx.font = 'bold 13px monospace'
        ctx.fillText(p.char || '!', p.x, p.y)
      } else if (p.kind === 'drop') {
        ctx.fillStyle = '#5CC8F2'
        ctx.beginPath()
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2)
        ctx.fill()
      } else if (p.kind === 'bubble') {
        ctx.strokeStyle = 'rgba(165, 228, 255, 0.9)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.arc(p.x, p.y, 3 + (p.life / p.maxLife) * 1.5, 0, Math.PI * 2)
        ctx.stroke()
      } else if (p.kind === 'heart' || p.kind === 'star') {
        ctx.fillStyle = cfg.accent
        ctx.font = '11px sans-serif'
        ctx.fillText(p.kind === 'heart' ? '♥' : '✦', p.x, p.y)
      } else {
        ctx.fillStyle = 'rgba(242,242,240,0.45)'
        ctx.beginPath()
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
      return true
    })
  }

  wrap.style.transform = `translate3d(${s.x.toFixed(1)}px, 0, 0)`
  rafId = window.requestAnimationFrame(tick)

  return {
    update(next) {
      if (next.animal) {
        cfg.animal = next.animal
        wrap.setAttribute('data-pixpet', next.animal)
        s.movePhase = 0
        s.lastCycleAir = false
      }
      if (next.coat !== undefined) cfg.coat = next.coat
      if (next.accent !== undefined) cfg.accent = next.accent
      if (next.speed !== undefined) cfg.speed = next.speed
      if (next.sleepAfter !== undefined) cfg.sleepAfter = next.sleepAfter
      if (next.draggable !== undefined) {
        cfg.draggable = next.draggable
        hit.style.touchAction = next.draggable ? 'none' : 'manipulation'
        hit.style.cursor = next.draggable ? 'grab' : 'pointer'
      }
      if (next.scale !== undefined) {
        cfg.scale = Math.max(1, Math.round(next.scale))
        syncCanvasSize()
      }
    },
    pet: triggerPet,
    jump: triggerJump,
    sleep: triggerSleep,
    destroy() {
      destroyed = true
      window.cancelAnimationFrame(rafId)
      if (drag.holdTimer !== null) window.clearTimeout(drag.holdTimer)
      hit.removeEventListener('pointerdown', onPointerDown)
      hit.removeEventListener('pointermove', onPointerMove)
      hit.removeEventListener('pointerup', onPointerFinish)
      hit.removeEventListener('pointercancel', onPointerFinish)
      hit.removeEventListener('dblclick', triggerJump)
      hit.removeEventListener('contextmenu', onContextMenu)
      window.removeEventListener('pointerdown', wakeUp)
      window.removeEventListener('scroll', wakeUp)
      wrap.remove()
    },
  }
}
