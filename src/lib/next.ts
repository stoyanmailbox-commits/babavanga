// Where a reader goes from here: the tools and topics that follow on from each page.
import type { ToolSlug } from "./tools";

export const AFTER_TOPIC: Record<string, { tools: ToolSlug[]; topics: string[] }> = {
  housing: { tools: ["home", "savings"], topics: ["wages", "prices", "savings"] },
  prices: { tools: ["money-then", "inflation"], topics: ["wages", "energy", "living"] },
  wages: { tools: ["net-salary", "raise"], topics: ["prices", "labour", "pensions"] },
  savings: { tools: ["savings", "home"], topics: ["prices", "housing", "wages"] },
  pensions: { tools: ["retirement", "taxes"], topics: ["population", "wages", "living"] },
  living: { tools: ["household", "inflation"], topics: ["wages", "prices", "regions"] },
  finance: { tools: ["taxes", "retirement"], topics: ["pensions", "labour", "trade"] },
  population: { tools: ["generation", "district"], topics: ["family", "health", "regions"] },
  family: { tools: ["generation", "household"], topics: ["population", "housing", "education"] },
  health: { tools: ["retirement", "generation"], topics: ["population", "environment", "pensions"] },
  education: { tools: ["pay", "generation"], topics: ["labour", "science", "family"] },
  safety: { tools: ["district", "generation"], topics: ["transport", "health", "regions"] },
  environment: { tools: ["district", "generation"], topics: ["energy", "transport", "health"] },
  transport: { tools: ["taxes", "inflation"], topics: ["safety", "environment", "energy"] },
  digital: { tools: ["pay", "district"], topics: ["science", "education", "culture"] },
  culture: { tools: ["inflation", "generation"], topics: ["education", "tourism", "digital"] },
  labour: { tools: ["pay", "net-salary"], topics: ["wages", "industry", "regions"] },
  regions: { tools: ["district", "pay"], topics: ["wages", "population", "tourism"] },
  trade: { tools: ["taxes", "pay"], topics: ["industry", "agriculture", "finance"] },
  industry: { tools: ["pay", "raise"], topics: ["trade", "labour", "energy"] },
  science: { tools: ["pay", "taxes"], topics: ["education", "digital", "industry"] },
  energy: { tools: ["inflation", "taxes"], topics: ["prices", "environment", "industry"] },
  agriculture: { tools: ["inflation", "district"], topics: ["trade", "prices", "regions"] },
  tourism: { tools: ["district", "inflation"], topics: ["culture", "regions", "transport"] },
};

export const AFTER_TOOL: Record<ToolSlug, string[]> = {
  pay: ["wages", "labour", "regions"],
  taxes: ["finance", "wages", "pensions"],
  "net-salary": ["wages", "finance", "pensions"],
  raise: ["wages", "prices", "labour"],
  inflation: ["prices", "energy", "living"],
  "money-then": ["prices", "wages", "savings"],
  savings: ["savings", "prices", "housing"],
  home: ["housing", "savings", "wages"],
  retirement: ["pensions", "population", "health"],
  district: ["regions", "wages", "population"],
  household: ["living", "wages", "prices"],
  generation: ["population", "family", "education"],
};
