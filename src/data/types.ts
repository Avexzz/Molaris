export type ElementCategory =
  | "alkali-metal"
  | "alkaline-earth-metal"
  | "transition-metal"
  | "post-transition-metal"
  | "metalloid"
  | "nonmetal"
  | "halogen"
  | "noble-gas"
  | "lanthanide"
  | "actinide";

export type ChemicalElement = {
  atomicNumber: number;
  symbol: string;
  name: string;
  atomicWeight: number | null;
  referenceMassNumber?: number;
  group: number | null;
  period: number;
  category: ElementCategory;
};
