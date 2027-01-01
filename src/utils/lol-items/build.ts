import type {
	LolItem,
	LolItemSnapshot,
	LolLine,
	LolTier,
} from "../../types/lol-items.ts";
import {
	type BinNode,
	type CalcContext,
	UnresolvedError,
	withHashedKeys,
} from "./calc.ts";
import { classifyLegendary } from "./classify.ts";
import { ITEM_NOTES } from "./notes.ts";
import { readSeries } from "./series.ts";
import {
	expandTemplate,
	lineText,
	parseMarkup,
	type Strings,
} from "./tooltip.ts";

export interface DataDragonItem {
	name: string;
	description: string;
	colloq?: string;
	from?: string[];
	into?: string[];
	inStore?: boolean;
	requiredChampion?: string;
	specialRecipe?: number;
	gold: { total: number; sell: number; purchasable: boolean };
	tags?: string[];
}

export interface ItemSources {
	version: string;
	items: Record<string, DataDragonItem>;
	englishNames: Record<string, string>;
	bin: Record<string, BinNode>;
	strings: Strings;
	map: Record<string, BinNode>;
}

const MAYHEM_MODE = "Kiwi";

const STAT_REFERENCES: Record<string, string> = {
	flatphysicaldamagemod: "ad",
	flatmagicdamagemod: "ap",
	percentattackspeedmod: "attackSpeed",
	flatcritchancemod: "crit",
	flatcritdamagemod: "critDamage",
	abilityhastemod: "haste",
	physicallethality: "lethality",
	percentarmorpenetrationmod: "armorPen",
	flatmagicpenetrationmod: "magicPen",
	percentmagicpenetrationmod: "magicPenPct",
	percentlifestealmod: "lifesteal",
	percentomnivampmod: "omnivamp",
	flathppoolmod: "hp",
	flatarmormod: "armor",
	flatspellblockmod: "mr",
	percenttenacityitemmod: "tenacity",
	percentbasehpregenmod: "hpRegen",
	flatmppoolmod: "mana",
	percentbasempregenmod: "manaRegen",
	percenthealingamountmod: "healPower",
	flatmovementspeedmod: "moveSpeed",
	percentmovementspeedmod: "moveSpeedPct",
	effect1amount: "goldPer10",
};

const TRAIT_NOISE =
	/护盾值?降低|治疗(?:效果)?[和或]护盾(?:值|效果|强度)?|减速效果的效能/g;

const TRAITS: [string, RegExp][] = [
	["onHit", /攻击特效/],
	["shield", /(?<!法术)护盾/],
	["heal", /治疗|回复[^。\n]*生命值/],
	["slow", /减速/],
	["execute", /处决/],
	["rangeSplit", /（近战）|仅限近战|必须是远程/],
];

function readTraits(template: string, effects: LolLine[]): string[] {
	const text = effects.map(lineText).join("\n").replace(TRAIT_NOISE, "");
	const traits = TRAITS.filter(([, pattern]) => pattern.test(text));
	return [
		...(template.includes("<active>") ? ["active"] : []),
		...traits.map(([trait]) => trait),
	];
}

export function readMayhemPool(map: ItemSources["map"]): Set<number> {
	const config = Object.values(map).find(
		(node) =>
			node.__type === "GameModeMapData" && node.mModeName === MAYHEM_MODE,
	);
	const lists = (config?.itemLists ?? []) as string[];
	const ids = lists.flatMap((list) =>
		((map[list]?.mItems ?? []) as string[]).map((path) =>
			Number(path.replace("Items/", "")),
		),
	);
	if (ids.length === 0) throw new Error(`No item pool for ${MAYHEM_MODE}`);
	return new Set(ids);
}

function readValues(node: BinNode): Map<string, number> {
	const values = new Map<string, number>();
	for (const [key, value] of Object.entries(node)) {
		if (typeof value === "number") {
			values.set(key.replace(/^m(?=[A-Z])/, "").toLowerCase(), value);
		}
	}
	((node.mEffectAmount ?? []) as number[]).forEach((value, index) => {
		values.set(`effect${index + 1}amount`, value);
	});
	const load = (entries: unknown) => {
		for (const entry of (entries ?? []) as BinNode[]) {
			values.set(
				String(entry.mName).toLowerCase(),
				typeof entry.mValue === "number" ? entry.mValue : 0,
			);
		}
	};
	load(node.mDataValues);
	const byMode = (node.DataValuesModeOverride ?? {}) as Record<string, BinNode>;
	load(byMode[MAYHEM_MODE]?.DataValues);
	return withHashedKeys(values);
}

function createContext(node: BinNode): CalcContext {
	return {
		calculations: withHashedKeys(
			Object.entries((node.mItemCalculations ?? {}) as Record<string, BinNode>),
		),
		values: readValues(node),
		ranged: false,
	};
}

function isStatSection(section: string): boolean {
	return /^(?:<br>)*<(?:attention|ornnBonus)>(?:%i:\w+%\s*)*@/.test(section);
}

function readStats(
	section: string,
	ctx: CalcContext,
	warn: (message: string) => void,
): Record<string, number> {
	const stats: Record<string, number> = {};
	for (const [, reference, factor] of section.matchAll(
		/@(\w+)(?:\*(-?[\d.]+))?@/g,
	)) {
		const key = STAT_REFERENCES[reference.toLowerCase()];
		const value = ctx.values.get(reference.toLowerCase());
		if (!key) warn(`stat ${reference}`);
		if (!key || !value) continue;
		stats[key] = Number((value * Number(factor ?? 1)).toFixed(2));
	}
	return stats;
}

function addUnlistedStats(
	stats: Record<string, number>,
	node: BinNode,
): Record<string, number> {
	const all = { ...stats };
	for (const [field, value] of Object.entries(node)) {
		const reference = field.replace(/^m(?=[A-Z])/, "").toLowerCase();
		const key = STAT_REFERENCES[reference];
		if (!key || key in all || typeof value !== "number" || !value) continue;
		const scale = /^percent|crit/.test(reference) ? 100 : 1;
		all[key] = Number((value * scale).toFixed(2));
	}
	return all;
}

function readTier(
	item: DataDragonItem,
	node: BinNode,
	stats: Record<string, number>,
): LolTier {
	if (item.tags?.includes("Boots")) return "boots";
	if (item.tags?.includes("Consumable")) return "consumable";
	if (node.epicness === 7) return "prismatic";
	if (node.epicness === 5) return classifyLegendary(item.name, stats);
	return node.epicness === 4 ? "epic" : "basic";
}

function isListed(item: DataDragonItem): boolean {
	if (item.requiredChampion || item.name.includes("<")) return false;
	return (
		(item.gold.purchasable && item.inStore !== false) ||
		Boolean(item.specialRecipe)
	);
}

function readSections(template: string): { stats: string; body: string } {
	const sections = [
		...template.matchAll(/<section>([\s\S]*?)<\/section>/g),
	].map((match) => match[1]);
	return {
		stats: sections.find(isStatSection) ?? "",
		body: sections.filter((section) => !isStatSection(section)).join("<br>"),
	};
}

function readEffects(
	body: string,
	source: DataDragonItem,
	strings: Strings,
	ctx: CalcContext,
	warn: (message: string) => void,
): { effects: LolLine[]; approximate?: true } {
	try {
		return { effects: parseMarkup(expandTemplate(body, strings, ctx)) };
	} catch (error) {
		if (!(error instanceof UnresolvedError)) throw error;
		warn(error.message);
		const fallback = source.description.replace(/<stats>[\s\S]*?<\/stats>/, "");
		return { effects: parseMarkup(fallback), approximate: true };
	}
}

function readSearchTerms(
	id: number,
	source: DataDragonItem,
	{ strings, englishNames }: ItemSources,
): string {
	const aliases = [
		englishNames[id],
		source.colloq,
		strings[`generatedtip_item_${id}_colloquialism`],
		strings[`item_${id}_colloquialism`],
	].flatMap((entry) => (entry ?? "").split(";"));
	const terms = [source.name, ...aliases]
		.map((term) => term.trim().toLowerCase())
		.filter((term) => term && !/[<@{]/.test(term));
	return [...new Set(terms)].join(";");
}

export function buildSnapshot(
	sources: ItemSources,
	warn: (message: string) => void = () => {},
): LolItemSnapshot {
	const pool = readMayhemPool(sources.map);
	const items: LolItem[] = [];

	for (const [rawId, source] of Object.entries(sources.items)) {
		const id = Number(rawId);
		const node = sources.bin[`Items/${id}`];
		if (!node || !pool.has(id) || !isListed(source)) continue;

		const report = (message: string) =>
			warn(`${id} ${source.name}: ${message}`);
		const template = sources.strings[`generatedtip_item_${id}_description`];
		if (!template) report("no template");
		const { stats, body } = readSections(template ?? "");
		const ctx = createContext(node);
		const itemStats = addUnlistedStats(readStats(stats, ctx, report), node);
		const described = readEffects(body, source, sources.strings, ctx, report);
		described.effects.push(...(ITEM_NOTES[source.name] ?? []));

		items.push({
			id,
			name: source.name,
			english: sources.englishNames[id] ?? "",
			search: readSearchTerms(id, source, sources),
			tier: readTier(source, node, itemStats),
			total: source.gold.total,
			sell: source.gold.sell,
			stats: itemStats,
			traits: readTraits(body, described.effects),
			series: readSeries(
				(node.mItemGroups ?? []) as string[],
				described.effects.map(lineText).join("\n"),
			),
			from: (source.from ?? []).map(Number),
			into: (source.into ?? []).map(Number),
			...described,
		});
	}

	const known = new Set(items.map((item) => item.id));
	for (const item of items) {
		item.from = item.from.filter((id) => known.has(id));
		item.into = item.into.filter((id) => known.has(id));
		const isComponent = item.tier === "basic" || item.tier === "epic";
		if (isComponent && item.into.length === 0) item.tier = "starter";
	}
	return { version: sources.version, items };
}
