import { describe, expect, it } from "vitest";
import type { LolItem, LolTier } from "@/types/lol-items";
import { sortItems } from "@/utils/lol-items/filter";
import { buildWinRates, formatWinRate } from "@/utils/lol-items/win-rate";

const item = (id: number, tier: LolTier = "mage", into: number[] = []) => ({
	id,
	tier,
	into,
});

const record = (games: number, wins: number) => ({ games, wins });

const holdings = {
	strong: { 1: record(20000, 13000), 3003: record(10000, 5000) },
	weak: { 1: record(20000, 9000), 3040: record(10000, 5000) },
	unknown: { 1: record(90000, 90000) },
	rare: { 2: record(10, 10) },
};

const totals = {
	strong: record(100000, 60000),
	weak: record(100000, 40000),
	rare: record(100000, 50000),
};

describe("item win rates", () => {
	it("compares each holder with the champion average", () => {
		expect(buildWinRates([item(1), item(2)], holdings, totals)).toEqual({
			1: 5,
		});
	});

	it("shares one rate between an item and its transformed form", () => {
		const rates = buildWinRates([item(3003), item(3040)], holdings, totals);
		expect(rates).toEqual({ 3003: 0, 3040: 0 });
	});

	it("skips starters and unfinished items", () => {
		const items = [item(1, "starter"), item(1, "boots", [3047])];
		expect(buildWinRates(items, holdings, totals)).toEqual({});
	});

	it("sorts unrated items last in both directions", () => {
		const items = [undefined, -1, 2].map(
			(winRate, id) => ({ id, name: `${id}`, total: 1, winRate }) as LolItem,
		);
		const order = (descending: boolean) =>
			sortItems(items, "winRate", descending).map(({ id }) => id);
		expect(order(true)).toEqual([2, 1, 0]);
		expect(order(false)).toEqual([1, 2, 0]);
	});

	it("formats signed percentages", () => {
		expect([2.4, 0, -3].map(formatWinRate)).toEqual(["+2.4%", "0.0%", "-3.0%"]);
	});
});
