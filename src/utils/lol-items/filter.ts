import type { LolItem, LolTier } from "../../types/lol-items.ts";
import { lineText } from "./tooltip.ts";

export interface StatFilter {
	id: string;
	label: string;
	keys: string[];
}

export type SortKey = "pickRate" | "winRate" | "total" | string;

export interface ItemCriteria {
	query: string;
	tiers: LolTier[];
	stats: string[];
	traits: string[];
	series: string[];
	sortKey: SortKey;
	descending: boolean;
}

export const TIER_LABELS: Record<LolTier, string> = {
	marksman: "射手",
	mage: "法师",
	enchanter: "软辅",
	assassin: "刺客",
	fighter: "战士",
	tank: "坦克",
	prismatic: "棱彩",
	boots: "鞋子",
	starter: "出门装",
	epic: "史诗",
	basic: "基础",
	consumable: "消耗品",
	outdated: "不出",
};

const HIDDEN_TIERS: LolTier[] = ["epic", "basic", "consumable"];

export const VISIBLE_TIERS = (Object.keys(TIER_LABELS) as LolTier[]).filter(
	(tier) => !HIDDEN_TIERS.includes(tier),
);

export const STAT_LABELS: Record<string, { label: string; unit?: "%" }> = {
	ad: { label: "攻击力" },
	ap: { label: "法术强度" },
	attackSpeed: { label: "攻击速度", unit: "%" },
	crit: { label: "暴击几率", unit: "%" },
	critDamage: { label: "暴击伤害", unit: "%" },
	haste: { label: "技能急速" },
	lethality: { label: "穿甲" },
	armorPen: { label: "护甲穿透", unit: "%" },
	magicPen: { label: "法术穿透" },
	magicPenPct: { label: "法术穿透", unit: "%" },
	hp: { label: "生命值" },
	armor: { label: "护甲" },
	mr: { label: "魔法抗性" },
	tenacity: { label: "韧性", unit: "%" },
	lifesteal: { label: "生命偷取", unit: "%" },
	omnivamp: { label: "全能吸血", unit: "%" },
	hpRegen: { label: "基础生命回复", unit: "%" },
	healPower: { label: "治疗和护盾强度", unit: "%" },
	mana: { label: "法力" },
	manaRegen: { label: "基础法力回复", unit: "%" },
	moveSpeed: { label: "移动速度" },
	moveSpeedPct: { label: "移动速度", unit: "%" },
	goldPer10: { label: "金币/10秒" },
};

export const STAT_FILTER_GROUPS: { label: string; filters: StatFilter[] }[] = [
	{
		label: "输出",
		filters: [
			{ id: "ad", label: "攻击力", keys: ["ad"] },
			{ id: "ap", label: "法强", keys: ["ap"] },
			{ id: "attackSpeed", label: "攻速", keys: ["attackSpeed"] },
			{ id: "crit", label: "暴击", keys: ["crit"] },
			{ id: "haste", label: "技能急速", keys: ["haste"] },
			{ id: "lethality", label: "穿甲", keys: ["lethality"] },
			{ id: "armorPen", label: "护甲穿透 %", keys: ["armorPen"] },
			{ id: "magicPen", label: "固定法穿", keys: ["magicPen"] },
			{ id: "magicPenPct", label: "法穿 %", keys: ["magicPenPct"] },
		],
	},
	{
		label: "生存",
		filters: [
			{ id: "hp", label: "生命值", keys: ["hp"] },
			{ id: "armor", label: "护甲", keys: ["armor"] },
			{ id: "mr", label: "魔抗", keys: ["mr"] },
			{ id: "lifesteal", label: "生命偷取", keys: ["lifesteal"] },
			{ id: "omnivamp", label: "全能吸血", keys: ["omnivamp"] },
			{ id: "tenacity", label: "韧性", keys: ["tenacity"] },
			{ id: "hpRegen", label: "生命回复", keys: ["hpRegen"] },
		],
	},
	{
		label: "功能",
		filters: [
			{ id: "move", label: "移速", keys: ["moveSpeedPct", "moveSpeed"] },
			{ id: "healPower", label: "治疗护盾强度", keys: ["healPower"] },
			{ id: "mana", label: "法力", keys: ["mana"] },
			{ id: "manaRegen", label: "法力回复", keys: ["manaRegen"] },
		],
	},
];

export const TRAIT_LABELS: Record<string, string> = {
	active: "主动",
	onHit: "攻击特效",
	shield: "护盾",
	heal: "治疗",
	slow: "减速",
	execute: "处决",
	rangeSplit: "远近不同",
};

export const SERIES_LABELS: Record<string, string> = {
	spellblade: "耀光",
	lifeline: "救主灵刃",
	tear: "女神泪",
	lastWhisper: "最后的轻语",
	voidPen: "虚空穿透",
	immolate: "献祭",
	hydra: "九头蛇",
	spellShield: "法术护盾",
	energized: "盈能",
	grievous: "重伤",
};

const FILTERS_BY_ID = new Map(
	STAT_FILTER_GROUPS.flatMap((group) => group.filters).map((filter) => [
		filter.id,
		filter,
	]),
);

export function statValue(item: LolItem, filterId: string): number {
	const keys = FILTERS_BY_ID.get(filterId)?.keys ?? [];
	return Math.max(0, ...keys.map((key) => item.stats[key] ?? 0));
}

function isShown(item: LolItem, query: string): boolean {
	return VISIBLE_TIERS.includes(item.tier) || item.name === query.trim();
}

function matchesQuery(item: LolItem, query: string): boolean {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	if (words.length === 0) return true;
	const text = `${item.search};${item.effects.map(lineText).join(";")}`;
	const haystack = text.toLowerCase();
	return words.every((word) => haystack.includes(word));
}

export function matchItems(
	items: LolItem[],
	criteria: Omit<ItemCriteria, "tiers" | "sortKey" | "descending">,
): LolItem[] {
	return items.filter(
		(item) =>
			isShown(item, criteria.query) &&
			criteria.stats.every((id) => statValue(item, id) > 0) &&
			criteria.traits.every((trait) => item.traits.includes(trait)) &&
			(criteria.series.length === 0 ||
				criteria.series.some((id) => item.series.includes(id))) &&
			matchesQuery(item, criteria.query),
	);
}

export function sortItems(
	items: LolItem[],
	sortKey: SortKey,
	descending: boolean,
): LolItem[] {
	const direction = descending ? -1 : 1;
	const value = (item: LolItem) => {
		if (sortKey === "total") return item.total;
		if (sortKey === "pickRate" || sortKey === "winRate")
			return item[sortKey] ?? direction * 1000;
		return statValue(item, sortKey);
	};
	return [...items].sort(
		(a, b) =>
			direction * (value(a) - value(b)) ||
			b.total - a.total ||
			a.name.localeCompare(b.name, "zh-CN"),
	);
}

export function selectItems(
	items: LolItem[],
	criteria: ItemCriteria,
): LolItem[] {
	const matched = matchItems(items, criteria).filter(
		(item) => criteria.tiers.length === 0 || criteria.tiers.includes(item.tier),
	);
	return sortItems(matched, criteria.sortKey, criteria.descending);
}
