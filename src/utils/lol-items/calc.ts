export type BinNode = Record<string, unknown>;

export type Linear = Map<string, number>;

export interface CalcContext {
	calculations: Map<string, BinNode>;
	values: Map<string, number>;
	ranged: boolean;
}

export interface CalcResult {
	low: Linear;
	high: Linear;
	percent: boolean;
}

export class UnresolvedError extends Error {}

const MAX_LEVEL = 18;

const CRIT_TERM = "暴击几率";

const STAT_LABELS: Record<number, string> = {
	0: "法术强度",
	1: "护甲",
	2: "攻击力",
	6: "魔法抗性",
	7: "移动速度",
	8: CRIT_TERM,
	12: "最大生命值",
	13: "当前生命值",
	29: "穿甲",
};

const SPLIT_ALIASES: Record<string, [melee: string, ranged: string]> = {
	hastefromad: ["HasteFromADMelee", "HasteFromADRanged"],
	buffdurationsplit: ["BuffDurationMelee", "BuffDurationRange"],
	bonusas: ["BonusASMelee", "BonusASRanged"],
	bonusms: ["BonusMSMelee", "BonusMSRanged"],
	lethalitybonusmodmeleerangedsplit: [
		"LethalityBonusModMelee",
		"LethalityBonusModRanged",
	],
	meleerangedsplit: ["MeleeItemCalcValue", "RangedItemCalcValue"],
	meleerangesplitregen: ["MaxRegenAmount", "MaxRangeRegenAmount"],
	percenthpmeleerangedsplit: [
		"PercentCurrentHPMelee",
		"PercentCurrentHPRanged",
	],
	shieldshredmeleerangedsplit: ["ShieldShred", "ShieldShredRange"],
	shieldwoundmeleerangedsplit: ["ShieldWounds", "ShieldWoundsRange"],
	slowamountmeleerangedsplit: ["MeleeItemCalcValue", "RangedItemCalcValue"],
};

const RANGED_MULTIPLIER_CALCULATION = "{e9a3c91d}";

const FORMULA_PREFIX: Record<number, string> = { 0: "", 1: "基础", 2: "额外" };

export function hashName(name: string): string {
	let hash = 0x811c9dc5;
	for (const char of name.toLowerCase()) {
		hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
	}
	return `{${hash.toString(16).padStart(8, "0")}}`;
}

export function lookup<T>(map: Map<string, T>, name: string): T | undefined {
	return map.get(name.toLowerCase()) ?? map.get(hashName(name));
}

export function withHashedKeys<T>(
	entries: Iterable<[string, T]>,
): Map<string, T> {
	const map = new Map<string, T>();
	for (const [name, value] of entries) {
		map.set(name.toLowerCase(), value);
		if (!name.startsWith("{")) map.set(hashName(name), value);
	}
	return map;
}

function constant(value: number): Linear {
	return new Map([["", value]]);
}

function add(a: Linear, b: Linear): Linear {
	const sum = new Map(a);
	for (const [term, value] of b) sum.set(term, (sum.get(term) ?? 0) + value);
	return sum;
}

export function scale(linear: Linear, factor: number): Linear {
	return new Map([...linear].map(([term, value]) => [term, value * factor]));
}

function asConstant(linear: Linear): number | null {
	for (const [term, value] of linear) {
		if (term !== "" && value !== 0) return null;
	}
	return linear.get("") ?? 0;
}

function multiply(a: Linear, b: Linear): Linear {
	const right = asConstant(b);
	if (right !== null) return scale(a, right);
	const left = asConstant(a);
	if (left !== null) return scale(b, left);
	throw new UnresolvedError("product of two scaling terms");
}

function numberField(node: BinNode, field: string, fallback?: number): number {
	const value = node[field] ?? fallback;
	if (typeof value !== "number") throw new UnresolvedError(`missing ${field}`);
	return value;
}

function dataValue(name: unknown, ctx: CalcContext): number {
	const value = lookup(ctx.values, String(name));
	if (value === undefined) throw new UnresolvedError(`data value ${name}`);
	return value;
}

function statTerm(node: BinNode): string {
	const label = STAT_LABELS[numberField(node, "mStat", 0)];
	const prefix = FORMULA_PREFIX[numberField(node, "mStatFormula", 0)];
	if (!label || prefix === undefined) {
		throw new UnresolvedError(`stat ${node.mStat}/${node.mStatFormula}`);
	}
	return label.startsWith("最大") && prefix
		? prefix + label.slice(2)
		: prefix + label;
}

function breakpointValue(node: BinNode, level: number): number {
	const breakpoints = (node.mBreakpoints ?? []) as BinNode[];
	let perLevel = numberField(node, "mInitialBonusPerLevel", 0);
	let value = numberField(node, "mLevel1Value", 0);
	for (let current = 2; current <= level; current++) {
		const hit = breakpoints.find((b) => b.mLevel === current);
		if (hit) {
			perLevel = numberField(hit, "mBonusPerLevelAtAndAfter", 0);
			value += numberField(hit, "mAdditionalBonusAtThisLevel", 0);
		}
		value += perLevel;
	}
	return value;
}

function evaluateParts(
	parts: unknown,
	ctx: CalcContext,
	level: number,
): Linear {
	return ((parts ?? []) as BinNode[])
		.map((part) => evaluatePart(part, ctx, level))
		.reduce(add, constant(0));
}

function evaluatePart(node: BinNode, ctx: CalcContext, level: number): Linear {
	switch (node.__type) {
		case "NumberCalculationPart":
			return constant(numberField(node, "mNumber", 0));
		case "NamedDataValueCalculationPart":
			return constant(dataValue(node.mDataValue, ctx));
		case "StatByCoefficientCalculationPart":
			return new Map([[statTerm(node), numberField(node, "mCoefficient")]]);
		case "StatByNamedDataValueCalculationPart":
			return new Map([[statTerm(node), dataValue(node.mDataValue, ctx)]]);
		case "StatBySubPartCalculationPart":
			return multiply(
				new Map([[statTerm(node), 1]]),
				evaluatePart(node.mSubpart as BinNode, ctx, level),
			);
		case "AbilityResourceByCoefficientCalculationPart":
			return new Map([
				[
					node.mStatFormula === 2 ? "额外法力值" : "最大法力值",
					numberField(node, "mCoefficient"),
				],
			]);
		case "BuffCounterByCoefficientCalculationPart":
			return new Map([["层数", numberField(node, "mCoefficient")]]);
		case "BuffCounterByNamedDataValueCalculationPart":
			return new Map([["层数", dataValue(node.mDataValue, ctx)]]);
		case "ByCharLevelInterpolationCalculationPart": {
			const start = numberField(node, "mStartValue", 0);
			const end = numberField(node, "mEndValue", 0);
			return constant(start + ((end - start) * (level - 1)) / (MAX_LEVEL - 1));
		}
		case "ByCharLevelBreakpointsCalculationPart":
			return constant(breakpointValue(node, level));
		case "SumOfSubPartsCalculationPart":
			return evaluateParts(node.mSubparts, ctx, level);
		case "ProductOfSubPartsCalculationPart":
			return multiply(
				evaluatePart(node.mPart1 as BinNode, ctx, level),
				evaluatePart(node.mPart2 as BinNode, ctx, level),
			);
		default:
			throw new UnresolvedError(String(node.__type));
	}
}

function evaluateCalculation(
	node: BinNode,
	ctx: CalcContext,
	level: number,
): { value: Linear; percent: boolean } {
	const byName = (name: unknown) => {
		const target = lookup(ctx.calculations, String(name));
		if (!target) throw new UnresolvedError(`calculation ${name}`);
		return evaluateCalculation(target, ctx, level);
	};
	const multiplier = node.mMultiplier
		? evaluatePart(node.mMultiplier as BinNode, ctx, level)
		: constant(1);

	switch (node.__type) {
		case "GameCalculation":
		case RANGED_MULTIPLIER_CALCULATION: {
			const ranged =
				ctx.ranged && node.mRangedMultiplier
					? evaluatePart(node.mRangedMultiplier as BinNode, ctx, level)
					: constant(1);
			return {
				value: multiply(
					multiply(evaluateParts(node.mFormulaParts, ctx, level), multiplier),
					ranged,
				),
				percent: node.mDisplayAsPercent === true,
			};
		}
		case "GameCalculationModified": {
			const base = byName(node.mModifiedGameCalculation);
			return {
				value: multiply(base.value, multiplier),
				percent: base.percent || node.mDisplayAsPercent === true,
			};
		}
		case "GameCalculationConditional": {
			const requirement = node.mConditionalCalculationRequirements as
				| BinNode
				| undefined;
			if (requirement?.__type !== "IsRangedCastRequirement") {
				throw new UnresolvedError(`condition ${requirement?.__type}`);
			}
			return byName(
				ctx.ranged
					? node.mConditionalGameCalculation
					: node.mDefaultGameCalculation,
			);
		}
		default:
			throw new UnresolvedError(String(node.__type));
	}
}

export function resolveReference(name: string, ctx: CalcContext): CalcResult {
	const calculation = lookup(ctx.calculations, name);
	if (calculation) {
		const low = evaluateCalculation(calculation, ctx, 1);
		const high = evaluateCalculation(calculation, ctx, MAX_LEVEL);
		return { low: low.value, high: high.value, percent: low.percent };
	}
	const alias = SPLIT_ALIASES[name.toLowerCase()];
	if (alias && lookup(ctx.values, name) === undefined) {
		return resolveReference(alias[ctx.ranged ? 1 : 0], ctx);
	}
	const value = constant(dataValue(name, ctx));
	return { low: value, high: value, percent: false };
}

function formatNumber(value: number): string {
	const size = Math.abs(value);
	const digits = size >= 10 ? 1 : size >= 0.1 ? 2 : 3;
	return String(Number(value.toFixed(digits)));
}

export function formatResult(
	result: CalcResult,
	factor: number,
	percentSuffix: boolean,
): string {
	const percent = result.percent || percentSuffix;
	const unit = factor * (result.percent ? 100 : 1);
	const suffix = percent ? "%" : "";

	const range = (term: string, multiplier: number, sign: string) => {
		const low = formatNumber((result.low.get(term) ?? 0) * unit * multiplier);
		const high = formatNumber((result.high.get(term) ?? 0) * unit * multiplier);
		return low === high ? `${low}${sign}` : `${low}–${high}${sign}（随等级）`;
	};

	const terms = [...new Set([...result.low.keys(), ...result.high.keys()])];
	const scaling = terms.filter(
		(term) => term !== "" && (result.low.get(term) || result.high.get(term)),
	);
	const hasBase = result.low.get("") || result.high.get("");
	const pieces = hasBase || scaling.length === 0 ? [range("", 1, suffix)] : [];

	for (const term of scaling) {
		if (term === "层数") pieces.push(`每层 ${range(term, 1, suffix)}`);
		else if (term === CRIT_TERM) {
			pieces.push(`每1%${term} ${range(term, 0.01, suffix)}`);
		} else if (percent) pieces.push(`每100${term} ${range(term, 100, "%")}`);
		else pieces.push(`${range(term, 100, "%")} ${term}`);
	}
	return scaling.length > 0 ? `(${pieces.join(" + ")})` : pieces[0];
}
