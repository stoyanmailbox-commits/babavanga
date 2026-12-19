/** Source adapters. Each returns the ids of series whose data changed. */
import * as eurostatHpi from "./adapters/eurostat-hpi";
import * as eurostat from "./adapters/eurostat";
import * as ecb from "./adapters/ecb";

export type Source = { id: string; run: () => Promise<string[]> };

export const sources: Source[] = [
  { id: "eurostat-hpi", run: eurostatHpi.run },
  { id: "eurostat", run: eurostat.run },
  { id: "ecb", run: ecb.run },
];
