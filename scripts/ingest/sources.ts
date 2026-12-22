/** Source adapters. Each returns the ids of series whose data changed. */
import * as eurostatHpi from "./adapters/eurostat-hpi";
import * as eurostat from "./adapters/eurostat";
import * as ecb from "./adapters/ecb";
import * as population from "./adapters/population";
import * as tourism from "./adapters/tourism";
import * as nsi from "./adapters/nsi";
import * as infostat from "./adapters/infostat";
import * as wages from "./adapters/wages";
import * as topics from "./adapters/topics";
import * as topicsMore from "./adapters/topics-more";
import * as savings from "./adapters/savings";
import * as culture from "./adapters/culture";
import * as nsiFirst from "./adapters/nsi-first";
import * as tools from "./adapters/tools";
import * as panel from "./adapters/panel";

export type Source = { id: string; run: () => Promise<string[]> };

export const sources: Source[] = [
  { id: "eurostat-hpi", run: eurostatHpi.run },
  { id: "eurostat", run: eurostat.run },
  { id: "ecb", run: ecb.run },
  { id: "population", run: population.run },
  { id: "tourism", run: tourism.run },
  { id: "nsi", run: nsi.run },
  { id: "infostat", run: infostat.run },
  { id: "wages", run: wages.run },
  { id: "topics", run: topics.run },
  { id: "topics-more", run: topicsMore.run },
  { id: "savings", run: savings.run },
  { id: "culture", run: culture.run },
  // after every Eurostat adapter: it needs their copy to compare with and to fall back on
  { id: "nsi-first", run: nsiFirst.run },
  { id: "tools", run: tools.run },
  { id: "panel", run: panel.run },
];
