import { describe, expect, it } from "vitest";
import snapshot from "@/data/mayhem-items.json";
import type { LolItem } from "@/types/lol-items";
import { buildSnapshot, type ItemSources } from "@/utils/lol-items/build";
import { hashName } from "@/utils/lol-items/calc";
import { classifyLegendary, OUTDATED_ITEMS } from "@/utils/lol-items/classify";
import { type ItemCriteria, selectItems } from "@/utils/lol-items/filter";
import { OutdatedItemsComponent } from "@/utils/lol-items/outdated-list";
import { readSeries } from "@/utils/lol-items/series";
import { lineText } from "@/utils/lol-items/tooltip";
import { wikiUrl } from "@/utils/lol-items/wiki";

function createItem(item: Partial<LolItem> & { name: string }): LolItem {
	return {
		id: item.total ?? 0,
		english: "",
		search: item.name,
		tier: "fighter",
		total: 0,
		sell: 0,
		stats: {},
		traits: [],
		series: [],
		from: [],
		into: [],
		effects: [],
		...item,
	};
}

const sampleItems = [
	createItem({
		name: "法师鞋",
		tier: "boots",
		total: 1100,
		stats: { magicPen: 12, moveSpeed: 45 },
	}),
	createItem({
		name: "重伤弓",
		search: "重伤弓;mortal reminder;zsg",
		total: 3000,
		stats: { ad: 35 },
		traits: ["slow"],
		series: ["grievous", "lastWhisper"],
		effects: [["施加", ["keyword", "40% 重伤"]]],
	}),
	createItem({
		name: "吸血刀",
		total: 2800,
		series: ["lifeline"],
		stats: { ad: 60, moveSpeedPct: 4 },
	}),
];

const baseCriteria: ItemCriteria = {
	query: "",
	tiers: [],
	stats: [],
	traits: [],
	series: [],
	sortKey: "total",
	descending: true,
};

const names = (criteria: Partial<ItemCriteria>) =>
	selectItems(sampleItems, { ...baseCriteria, ...criteria }).map(
		(item) => item.name,
	);

function createSources(effect: string): ItemSources {
	const gold = { total: 3000, sell: 2100, purchasable: true };
	return {
		version: "1.1.1",
		items: {
			1: { name: "测试剑", description: "<mainText>简略</mainText>", gold },
			2: { name: "峡谷剑", description: "", gold },
		},
		englishNames: { 1: "Test Sword" },
		bin: {
			"Items/1": {
				epicness: 5,
				mFlatPhysicalDamageMod: 40,
				mDataValues: [
					{ mName: "Ratio", mValue: 0.1 },
					{ mName: "Burn", mValue: 0.02 },
					{ mName: "Cooldown", mValue: 90 },
				],
				DataValuesModeOverride: {
					ARAM: {
						DataValues: [
							{ mName: "Burn", mValue: 0.018 },
							{ mName: "Cooldown", mValue: 75 },
						],
					},
					Kiwi: { DataValues: [{ mName: "Cooldown", mValue: 60 }] },
				},
				mItemCalculations: {
					[hashName("Damage")]: {
						__type: "{e9a3c91d}",
						mFormulaParts: [
							{
								__type: "ByCharLevelInterpolationCalculationPart",
								mStartValue: 100,
								mEndValue: 200,
							},
							{
								__type: "StatByNamedDataValueCalculationPart",
								mDataValue: hashName("Ratio"),
							},
						],
						mRangedMultiplier: {
							__type: "NumberCalculationPart",
							mNumber: 0.5,
						},
					},
					Unknown: {
						__type: "GameCalculation",
						mFormulaParts: [{ __type: "FutureCalculationPart" }],
					},
				},
			},
			"Items/2": { epicness: 5 },
		},
		strings: {
			generatedtip_item_1_description: `<section></section><section><attention>%i:scaleAD%@FlatPhysicalDamageMod@</attention>攻击力</section><section>${effect}</section>`,
			item_cooldown: "%i:cooldown% (@Cooldown@秒)",
		},
		map: {
			mode: {
				__type: "GameModeMapData",
				mModeName: "Kiwi",
				itemLists: ["list"],
			},
			list: { __type: "GameModeItemList", mItems: ["Items/1"] },
		},
	};
}

describe("mayhem item builder", () => {
	it("keeps only the mode pool and ignores regular ARAM values", () => {
		const { items } = buildSnapshot(
			createSources(
				"<passive>灼烧</passive> {{Item_Cooldown}}<br>每秒@Burn*100@%<shield>护盾</shield>",
			),
		);
		expect(items.map((item) => item.id)).toEqual([1]);
		expect(items[0].search).toBe("测试剑;test sword");
		expect(items[0].stats).toEqual({ ad: 40 });
		expect(items[0].traits).toEqual(["shield"]);
		expect(items[0].effects[0][0]).toEqual(["title", "灼烧"]);
		expect(items[0].effects.map(lineText)).toEqual([
			"灼烧 (60秒)",
			"每秒2%护盾",
		]);
	});

	it("adds stats and effects the official description leaves out", () => {
		const sources = createSources("");
		sources.items[1].name = "金铲铲";
		sources.bin["Items/1"].percentBaseMPRegenMod = 1;
		const { items } = buildSnapshot(sources);
		expect(items[0].stats).toEqual({ ad: 40, manaRegen: 100 });
		expect(items[0].effects.map(lineText).join()).toContain("35%（远程）");
		expect(items[0].traits).toEqual(["rangeSplit"]);
	});

	it("separates components that build into nothing in the mode", () => {
		const sources = createSources("");
		const list = sources.map.list.mItems as string[];
		list.push("Items/2", "Items/3", "Items/4");
		const { gold } = sources.items[1];
		sources.items[2] = { name: "守护者", description: "", gold, into: ["9"] };
		sources.items[3] = { name: "长剑", description: "", gold, into: ["1"] };
		sources.items[4] = {
			name: "鞋子",
			description: "",
			gold,
			tags: ["Boots"],
		};
		sources.bin["Items/2"] = { epicness: 4 };
		sources.bin["Items/3"] = { epicness: 1 };
		sources.bin["Items/4"] = { epicness: 1 };

		const { items } = buildSnapshot(sources);
		expect(items.map((item) => item.tier)).toEqual([
			"fighter",
			"starter",
			"basic",
			"boots",
		]);
	});

	it("renders level scaling, stat ratios, and ranged penalties", () => {
		const { items } = buildSnapshot(createSources("造成@Damage@伤害"));
		expect(items[0].effects.map(lineText)).toEqual([
			"造成(100–200（随等级） + 10% 法术强度)（近战）/ (50–100（随等级） + 5% 法术强度)（远程）伤害",
		]);
		expect(items[0].traits).toEqual(["rangeSplit"]);
	});

	it.each(["定身(仅限近战)敌人", "必须是远程英雄"])(
		"marks items limited by attack range: %s",
		(effect) => {
			const { items } = buildSnapshot(createSources(effect));
			expect(items[0].traits).toContain("rangeSplit");
		},
	);

	it("falls back to the official summary when a calculation is unknown", () => {
		const warnings: string[] = [];
		const { items } = buildSnapshot(createSources("@Unknown@"), (message) =>
			warnings.push(message),
		);
		expect(items[0].approximate).toBe(true);
		expect(items[0].effects.map(lineText)).toEqual(["简略"]);
		expect(warnings).toHaveLength(1);
	});
});

describe("item series", () => {
	it("reads game item groups by name or hash and effects by text", () => {
		const lifeline = "Items/ItemGroups/LifelineItems";
		expect(readSeries([lifeline], "")).toEqual(["lifeline"]);
		expect(readSeries([hashName(lifeline)], "")).toEqual(["lifeline"]);
		expect(readSeries(["{8b55a7b3}"], "施加重伤")).toEqual([
			"spellblade",
			"grievous",
		]);
		expect(readSeries(["Items/ItemGroups/Default"], "")).toEqual([]);
	});
});

describe("wiki links", () => {
	it.each([
		["Trinity Force", "Trinity_Force"],
		["Jak'Sho, The Protean", "Jak'Sho%2C_The_Protean"],
		["Blade of The Ruined King", "Blade_of_the_Ruined_King"],
	])("links %s to its page", (name, page) => {
		expect(wikiUrl(name)).toBe(
			`https://wiki.leagueoflegends.com/en-us/${page}`,
		);
	});

	it("has an English name for every item", () => {
		const unnamed = snapshot.items.filter((item) => !item.english);
		expect(unnamed.map((item) => item.name)).toEqual([]);
	});
});

describe("legendary item roles", () => {
	it.each([
		["强力盾弓", { ad: 55, crit: 25 }, "marksman"],
		["不朽盾弓", { ad: 55, crit: 25 }, "outdated"],
		["黑色切割者", { ad: 40, hp: 400 }, "outdated"],
		["育恩塔尔荒野箭", { ad: 50, attackSpeed: 45 }, "marksman"],
		["斯塔缇克电刃", { ad: 45, ap: 45 }, "fighter"],
		["炽热香炉", { ap: 45, manaRegen: 125 }, "enchanter"],
		["花晓之剑", { ap: 45, healPower: 12 }, "enchanter"],
		["毁坏仪式", { ap: 55, crit: 25 }, "marksman"],
		["收集者", { ad: 50, lethality: 10, crit: 25 }, "marksman"],
		["狂妄", { ad: 55, lethality: 18 }, "assassin"],
		["纳什之牙", { ap: 80, attackSpeed: 50 }, "mage"],
		["海克斯科技枪刃", { ad: 40, ap: 80 }, "mage"],
		["三相之力", { ad: 36, hp: 333 }, "fighter"],
		["心之钢", { hp: 900 }, "tank"],
	])("classifies %s", (name, stats, role) => {
		expect(classifyLegendary(name, stats)).toBe(role);
	});
});

describe("not-recommended list", () => {
	it("keeps the snapshot and the post list in step with one source", () => {
		const mismatched = snapshot.items.filter(
			(item) =>
				(item.tier === "outdated") !== OUTDATED_ITEMS.includes(item.name),
		);
		expect(mismatched.map((item) => item.name)).toEqual([]);
		expect(OutdatedItemsComponent()).toMatchObject({
			children: [{ value: OUTDATED_ITEMS.join("、") }],
		});
	});
});

describe("mayhem item filters", () => {
	it("combines stat, trait, and tier filters", () => {
		expect(names({ stats: ["ad"] })).toEqual(["重伤弓", "吸血刀"]);
		expect(names({ stats: ["ad"], traits: ["slow"] })).toEqual(["重伤弓"]);
		expect(names({ stats: ["ad", "ap"] })).toEqual([]);
		expect(names({ tiers: ["boots"] })).toEqual(["法师鞋"]);
		expect(names({ tiers: ["boots", "fighter"] })).toHaveLength(3);
	});

	it("shows items from any selected series", () => {
		expect(names({ series: ["lastWhisper"] })).toEqual(["重伤弓"]);
		expect(names({ series: ["lastWhisper", "lifeline"] })).toEqual([
			"重伤弓",
			"吸血刀",
		]);
		expect(names({ series: ["tear"] })).toEqual([]);
	});

	it("matches either flat or percent movement speed", () => {
		expect(names({ stats: ["move"] })).toEqual(["吸血刀", "法师鞋"]);
	});

	it("searches names, aliases, and effect text", () => {
		for (const query of ["重伤弓", "MORTAL", "zsg", "40% 重伤"]) {
			expect(names({ query }), query).toEqual(["重伤弓"]);
		}
		expect(names({ query: "不存在" })).toEqual([]);
	});

	it("hides components and consumables unless searched by exact name", () => {
		const hidden = [
			createItem({ name: "长剑", tier: "basic" }),
			createItem({ name: "耀光", tier: "epic" }),
			createItem({ name: "生命药水", tier: "consumable" }),
			createItem({ name: "守护者之刃", tier: "starter" }),
		];
		const shown = (query: string) =>
			selectItems(hidden, { ...baseCriteria, query }).map((item) => item.name);
		expect(shown("")).toEqual(["守护者之刃"]);
		expect(shown("长")).toEqual([]);
		expect(shown("长剑")).toEqual(["长剑"]);
	});

	it("sorts by price or stat in both directions", () => {
		expect(names({})).toEqual(["重伤弓", "吸血刀", "法师鞋"]);
		expect(names({ descending: false })[0]).toBe("法师鞋");
		expect(names({ stats: ["ad"], sortKey: "ad" })[0]).toBe("吸血刀");
	});
});
