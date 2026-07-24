/**
 * Redox balancer using the ion-electron (half-reaction) method.
 *
 * For each half-reaction the caller supplies the species that is
 * oxidized/reduced (reactant) and what it becomes (product). The engine:
 *   1. Scales the two species so every element other than O and H is
 *      conserved (this only supports one principal species per side —
 *      the common textbook case).
 *   2. Balances oxygen by adding H2O to the deficient side.
 *   3. Balances hydrogen with H+ (acidic) or, in basic medium, with H+
 *      converted to H2O/OH- so no free H+ remains.
 *   4. Balances charge by adding electrons to the more positive side,
 *      which also reveals whether the half-reaction is an oxidation
 *      (electrons appear as a product) or a reduction (electrons appear
 *      as a reactant).
 * The two half-reactions are then scaled so electrons cancel exactly and
 * summed into one balanced net ionic equation.
 */

import { parseChargedSpecies, formatChargedSpecies, type ChargedSpecies } from "./ionic-species";

export type Medium = "acidic" | "basic";

export type HalfReactionSide = {
  species: ChargedSpecies;
  coefficient: number;
  water: number;
  hydronium: number;
  hydroxide: number;
  electrons: number;
};

export type HalfReactionResult = {
  reactant: HalfReactionSide;
  product: HalfReactionSide;
  type: "oxidation" | "reduction";
  electronCount: number;
  equationText: string;
};

export type RedoxTerm = {
  key: string;
  label: string;
  coefficient: number;
};

export type RedoxResult = {
  medium: Medium;
  oxidation: HalfReactionResult;
  reduction: HalfReactionResult;
  oxidationScale: number;
  reductionScale: number;
  electronsTransferred: number;
  reactants: RedoxTerm[];
  products: RedoxTerm[];
  equationText: string;
};

export type RedoxError = { message: string };

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) {
    [a, b] = [b, a % b];
  }
  return a === 0 ? 1 : a;
}

function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b;
}

function findAtomRatio(
  from: ChargedSpecies,
  to: ChargedSpecies,
): { m: number; n: number } | RedoxError {
  const anchors = new Set<string>();
  for (const el of from.atoms.keys()) if (el !== "O" && el !== "H") anchors.add(el);
  for (const el of to.atoms.keys()) if (el !== "O" && el !== "H") anchors.add(el);

  if (anchors.size === 0) {
    return { m: 1, n: 1 };
  }

  // We need coefficients m (on `from`) and n (on `to`) so total atoms of
  // every anchor element match: m * a = n * b, i.e. m = b/gcd, n = a/gcd.
  let m = 0;
  let n = 0;
  for (const el of anchors) {
    const a = from.atoms.get(el) ?? 0;
    const b = to.atoms.get(el) ?? 0;
    if (a === 0 || b === 0) {
      return {
        message: `'${el}' does not appear on both sides of ${from.raw} -> ${to.raw}. Check that these two species are really the same element changing oxidation state.`,
      };
    }
    if (m === 0) {
      const g = gcd(a, b);
      m = b / g;
      n = a / g;
    } else if (a * m !== b * n) {
      return {
        message: `Could not find one consistent atom ratio between ${from.raw} and ${to.raw}. This engine balances a single species pair per half-reaction.`,
      };
    }
  }

  return { m, n };
}

export function balanceHalfReaction(
  fromRaw: string,
  toRaw: string,
  medium: Medium,
): HalfReactionResult | RedoxError {
  const from = parseChargedSpecies(fromRaw);
  if ("message" in from) return from;
  const to = parseChargedSpecies(toRaw);
  if ("message" in to) return to;

  const ratio = findAtomRatio(from, to);
  if ("message" in ratio) return ratio;
  const { m, n } = ratio;

  const leftO = (from.atoms.get("O") ?? 0) * m;
  const rightO = (to.atoms.get("O") ?? 0) * n;
  let waterLeft = 0;
  let waterRight = 0;
  if (leftO > rightO) waterRight = leftO - rightO;
  else if (rightO > leftO) waterLeft = rightO - leftO;

  const leftH = (from.atoms.get("H") ?? 0) * m + waterLeft * 2;
  const rightH = (to.atoms.get("H") ?? 0) * n + waterRight * 2;
  const diffH = leftH - rightH;

  let hydroniumLeft = 0;
  let hydroniumRight = 0;
  let hydroxideLeft = 0;
  let hydroxideRight = 0;

  if (medium === "acidic") {
    if (diffH < 0) hydroniumLeft = -diffH;
    else if (diffH > 0) hydroniumRight = diffH;
  } else {
    const needed = Math.abs(diffH);
    if (needed > 0) {
      if (diffH > 0) {
        // Right side is deficient in H: H+ would land on the right; converting
        // it to water there (and adding the matching OH- to the left) removes
        // any free H+ from the basic-medium result.
        waterRight += needed;
        hydroxideLeft += needed;
      } else {
        waterLeft += needed;
        hydroxideRight += needed;
      }
      const common = Math.min(waterLeft, waterRight);
      waterLeft -= common;
      waterRight -= common;
    }
  }

  const leftCharge = m * from.charge + hydroniumLeft - hydroxideLeft;
  const rightCharge = n * to.charge + hydroniumRight - hydroxideRight;
  const diffCharge = leftCharge - rightCharge;

  if (diffCharge === 0) {
    return {
      message: `No electron transfer found between ${from.raw} and ${to.raw}. Check that this is a genuine oxidation or reduction.`,
    };
  }

  let electronsLeft = 0;
  let electronsRight = 0;
  if (diffCharge > 0) electronsLeft = diffCharge;
  else electronsRight = -diffCharge;

  const reactant: HalfReactionSide = {
    species: from,
    coefficient: m,
    water: waterLeft,
    hydronium: hydroniumLeft,
    hydroxide: hydroxideLeft,
    electrons: electronsLeft,
  };
  const product: HalfReactionSide = {
    species: to,
    coefficient: n,
    water: waterRight,
    hydronium: hydroniumRight,
    hydroxide: hydroxideRight,
    electrons: electronsRight,
  };

  const type: "oxidation" | "reduction" = electronsRight > 0 ? "oxidation" : "reduction";
  const electronCount = electronsLeft + electronsRight;

  const equationText = `${sideToString(reactant)} -> ${sideToString(product)}`;

  return { reactant, product, type, electronCount, equationText };
}

function sideToString(side: HalfReactionSide): string {
  const parts: string[] = [];
  if (side.coefficient > 0) {
    const speciesLabel = formatChargedSpecies(side.species.formula, side.species.charge);
    parts.push(side.coefficient > 1 ? `${side.coefficient}${speciesLabel}` : speciesLabel);
  }
  if (side.hydronium > 0) parts.push(side.hydronium > 1 ? `${side.hydronium}H+` : "H+");
  if (side.hydroxide > 0) parts.push(side.hydroxide > 1 ? `${side.hydroxide}OH-` : "OH-");
  if (side.water > 0) parts.push(side.water > 1 ? `${side.water}H2O` : "H2O");
  if (side.electrons > 0) parts.push(side.electrons > 1 ? `${side.electrons}e-` : "e-");
  return parts.join(" + ");
}

function sideEntries(side: HalfReactionSide, scale: number): RedoxTerm[] {
  const entries: RedoxTerm[] = [];
  entries.push({
    key: `species:${side.species.formula}:${side.species.charge}`,
    label: formatChargedSpecies(side.species.formula, side.species.charge),
    coefficient: side.coefficient * scale,
  });
  if (side.water > 0) entries.push({ key: "H2O", label: "H2O", coefficient: side.water * scale });
  if (side.hydronium > 0) {
    entries.push({ key: "H+", label: "H+", coefficient: side.hydronium * scale });
  }
  if (side.hydroxide > 0) {
    entries.push({ key: "OH-", label: "OH-", coefficient: side.hydroxide * scale });
  }
  if (side.electrons > 0) {
    entries.push({ key: "e-", label: "e-", coefficient: side.electrons * scale });
  }
  return entries;
}

function mergeTerms(groups: RedoxTerm[][]): RedoxTerm[] {
  const merged = new Map<string, RedoxTerm>();
  for (const group of groups) {
    for (const term of group) {
      const existing = merged.get(term.key);
      if (existing) existing.coefficient += term.coefficient;
      else merged.set(term.key, { ...term });
    }
  }
  return [...merged.values()];
}

function termsToString(terms: RedoxTerm[]): string {
  return terms
    .filter((t) => t.coefficient > 0)
    .map((t) => (t.coefficient > 1 ? `${t.coefficient}${t.label}` : t.label))
    .join(" + ");
}

export function balanceRedox(
  oxidizedFrom: string,
  oxidizedTo: string,
  reducedFrom: string,
  reducedTo: string,
  medium: Medium,
): RedoxResult | RedoxError {
  const half1 = balanceHalfReaction(oxidizedFrom, oxidizedTo, medium);
  if ("message" in half1) return half1;
  const half2 = balanceHalfReaction(reducedFrom, reducedTo, medium);
  if ("message" in half2) return half2;

  let oxidation: HalfReactionResult;
  let reduction: HalfReactionResult;

  if (half1.type === "oxidation" && half2.type === "reduction") {
    oxidation = half1;
    reduction = half2;
  } else if (half1.type === "reduction" && half2.type === "oxidation") {
    oxidation = half2;
    reduction = half1;
  } else {
    return {
      message:
        half1.type === "oxidation"
          ? "Both half-reactions are oxidations. One species must be oxidized while the other is reduced."
          : "Both half-reactions are reductions. One species must be oxidized while the other is reduced.",
    };
  }

  const scaleUnit = lcm(oxidation.electronCount, reduction.electronCount);
  const oxidationScale = scaleUnit / oxidation.electronCount;
  const reductionScale = scaleUnit / reduction.electronCount;

  const reactantGroups = [
    sideEntries(oxidation.reactant, oxidationScale),
    sideEntries(reduction.reactant, reductionScale),
  ];
  const productGroups = [
    sideEntries(oxidation.product, oxidationScale),
    sideEntries(reduction.product, reductionScale),
  ];

  let reactants = mergeTerms(reactantGroups);
  let products = mergeTerms(productGroups);

  for (const r of reactants) {
    const p = products.find((x) => x.key === r.key);
    if (!p) continue;
    const common = Math.min(r.coefficient, p.coefficient);
    r.coefficient -= common;
    p.coefficient -= common;
  }
  reactants = reactants.filter((t) => t.coefficient > 1e-9);
  products = products.filter((t) => t.coefficient > 1e-9);

  const overallGcd = [...reactants, ...products]
    .map((t) => Math.round(t.coefficient))
    .reduce((acc, v) => gcd(acc, v), 0);
  if (overallGcd > 1) {
    reactants = reactants.map((t) => ({ ...t, coefficient: t.coefficient / overallGcd }));
    products = products.map((t) => ({ ...t, coefficient: t.coefficient / overallGcd }));
  }

  const equationText = `${termsToString(reactants)} -> ${termsToString(products)}`;

  return {
    medium,
    oxidation,
    reduction,
    oxidationScale,
    reductionScale,
    electronsTransferred: scaleUnit,
    reactants,
    products,
    equationText,
  };
}
