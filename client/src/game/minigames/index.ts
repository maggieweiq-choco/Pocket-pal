// Every mini game scene must be listed here so the game knows about it.
import { BurgerScene } from './BurgerScene';
import { FishingScene } from './FishingScene';
import { PlantCareScene } from './PlantCareScene';
import { SkyWatchScene } from './SkyWatchScene';
import { WashDishesScene } from './WashDishesScene';
import { WashHandsScene } from './WashHandsScene';

export const MINIGAME_SCENES = [
  WashDishesScene,
  FishingScene,
  PlantCareScene,
  SkyWatchScene,
  BurgerScene,
  WashHandsScene,
];
