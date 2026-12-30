import { useEffect, useRef } from 'react'
import { createPixPet } from './core'
import type { PixPetInstance, PixPetOptions } from './types'

export type PixPetProps = Omit<PixPetOptions, 'container'> & {
  /** Toggle visibility without unmounting your parent layout. Defaults to `true`. */
  enabled?: boolean
}

export function PixPet({
  enabled = true,
  animal = 'cat',
  coat,
  accent = '#F7C927',
  scale = 3,
  speed = 46,
  draggable = true,
  sleepAfter = 26,
  zIndex = 40,
  initialX = 0.14,
  ariaLabel,
  onStateChange,
}: PixPetProps) {
  const instanceRef = useRef<PixPetInstance | null>(null)
  const onStateRef = useRef(onStateChange)
  onStateRef.current = onStateChange

  useEffect(() => {
    if (!enabled) return
    const instance = createPixPet({
      animal,
      coat,
      accent,
      scale,
      speed,
      draggable,
      sleepAfter,
      zIndex,
      initialX,
      ariaLabel,
      onStateChange: (next) => onStateRef.current?.(next),
    })
    instanceRef.current = instance
    return () => {
      instance.destroy()
      instanceRef.current = null
    }
    // Mount once per enable/zIndex/initialX toggle; live visual props sync below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, zIndex, initialX, ariaLabel])

  useEffect(() => {
    instanceRef.current?.update({ animal, coat, accent, scale, speed, draggable, sleepAfter })
  }, [animal, coat, accent, scale, speed, draggable, sleepAfter])

  return null
}

export default PixPet
