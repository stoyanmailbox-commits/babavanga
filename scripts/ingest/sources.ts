/** Source adapters. Each returns the ids of series whose data changed. */
import * as eurostatHpi from "./adapters/eurostat-hpi";
import * as eurostat from "./adapters/eurostat";
import * as ecb from "./adapters/ecb";
import * as population from "./adapters/population";
import * as tourism from "./adapters/tourism";
import * as nsi from "./adapters/nsi";
import * as infostat from "./adapters/infostat";

export type Source = { id: string; run: () => Promise<string[]> };

export const sources: Source[] = [
  { id: "eurostat-hpi", run: eurostatHpi.run },
  { id: "eurostat", run: eurostat.run },
  { id: "ecb", run: ecb.run },
  { id: "population", run: population.run },
  { id: "tourism", run: tourism.run },
  { id: "nsi", run: nsi.run },
  { id: "infostat", run: infostat.run },
];
