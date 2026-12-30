import type { AnimalSpriteSet, PetAnimal } from '../types'
import { AXOLOTL_SPRITES } from './axolotl'
import { BAT_SPRITES } from './bat'
import { BEAR_SPRITES } from './bear'
import { BEE_SPRITES } from './bee'
import { BUNNY_SPRITES } from './bunny'
import { CAPYBARA_SPRITES } from './capybara'
import { CAT_SPRITES } from './cat'
import { CHICKEN_SPRITES } from './chicken'
import { COW_SPRITES } from './cow'
import { CRAB_SPRITES } from './crab'
import { DOG_SPRITES } from './dog'
import { DUCK_SPRITES } from './duck'
import { ELEPHANT_SPRITES } from './elephant'
import { FOX_SPRITES } from './fox'
import { FROG_SPRITES } from './frog'
import { HAMSTER_SPRITES } from './hamster'
import { HEDGEHOG_SPRITES } from './hedgehog'
import { KOALA_SPRITES } from './koala'
import { LION_SPRITES } from './lion'
import { OCTOPUS_SPRITES } from './octopus'
import { OWL_SPRITES } from './owl'
import { PANDA_SPRITES } from './panda'
import { PENGUIN_SPRITES } from './penguin'
import { PIG_SPRITES } from './pig'
import { RACCOON_SPRITES } from './raccoon'
import { SHEEP_SPRITES } from './sheep'
import { SNAKE_SPRITES } from './snake'
import { SQUIRREL_SPRITES } from './squirrel'
import { TIGER_SPRITES } from './tiger'
import { TURTLE_SPRITES } from './turtle'
import { WOLF_SPRITES } from './wolf'

export const ANIMALS: Record<PetAnimal, AnimalSpriteSet> = {
  // Pets
  cat: CAT_SPRITES,
  dog: DOG_SPRITES,
  bunny: BUNNY_SPRITES,
  hamster: HAMSTER_SPRITES,
  pig: PIG_SPRITES,
  sheep: SHEEP_SPRITES,
  cow: COW_SPRITES,
  // Wild
  fox: FOX_SPRITES,
  wolf: WOLF_SPRITES,
  bear: BEAR_SPRITES,
  panda: PANDA_SPRITES,
  capybara: CAPYBARA_SPRITES,
  raccoon: RACCOON_SPRITES,
  squirrel: SQUIRREL_SPRITES,
  hedgehog: HEDGEHOG_SPRITES,
  lion: LION_SPRITES,
  tiger: TIGER_SPRITES,
  elephant: ELEPHANT_SPRITES,
  koala: KOALA_SPRITES,
  // Birds
  duck: DUCK_SPRITES,
  penguin: PENGUIN_SPRITES,
  chicken: CHICKEN_SPRITES,
  owl: OWL_SPRITES,
  bat: BAT_SPRITES,
  // Critters
  frog: FROG_SPRITES,
  bee: BEE_SPRITES,
  turtle: TURTLE_SPRITES,
  snake: SNAKE_SPRITES,
  crab: CRAB_SPRITES,
  axolotl: AXOLOTL_SPRITES,
  octopus: OCTOPUS_SPRITES,
}
