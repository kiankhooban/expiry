import type { ReversalModule } from './types';
import { aspirinModule } from './modules/aspirin';
import { hrtModule } from './modules/hrt';
import { glucoseModule } from './modules/glucose';
import { psaModule } from './modules/psa';
import { class1cModule } from './modules/class1c';
import { pciModule } from './modules/pci';
import { oxygenModule } from './modules/oxygen';
import { perioBetaModule } from './modules/perioBeta';
import { arthroscopyModule } from './modules/arthroscopy';
import { renalStentModule } from './modules/renalStent';

export const registry: ReversalModule[] = [
  aspirinModule,
  hrtModule,
  glucoseModule,
  psaModule,
  class1cModule,
  pciModule,
  oxygenModule,
  perioBetaModule,
  arthroscopyModule,
  renalStentModule,
];
