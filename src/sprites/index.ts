import type { AnimalSpriteSet, PetAnimal } from '../types'
import { BUNNY_SPRITES } from './bunny'
import { CAT_SPRITES } from './cat'
import { DOG_SPRITES } from './dog'
import { DUCK_SPRITES } from './duck'
import { FOX_SPRITES } from './fox'
import { FROG_SPRITES } from './frog'

export const ANIMALS: Record<PetAnimal, AnimalSpriteSet> = {
  cat: CAT_SPRITES,
  duck: DUCK_SPRITES,
  dog: DOG_SPRITES,
  fox: FOX_SPRITES,
  bunny: BUNNY_SPRITES,
  frog: FROG_SPRITES,
}
