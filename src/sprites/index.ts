import type { AnimalSpriteSet, PetAnimal } from '../types'
import { CAT_SPRITES } from './cat'
import { DUCK_SPRITES } from './duck'

export const ANIMALS: Record<PetAnimal, AnimalSpriteSet> = {
  cat: CAT_SPRITES,
  duck: DUCK_SPRITES,
}
