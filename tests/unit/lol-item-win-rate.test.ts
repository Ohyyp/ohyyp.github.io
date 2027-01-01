import { describe, expect, it } from "vitest";
import type { LolItem, LolTier } from "@/types/lol-items";
import { sortItems } from "@/utils/lol-items/filter";
import {
	buildItemRates,
	formatPickRate,
	formatWinRate,
} from "@/utils/lol-items/win-rate";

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
		const { rates } = buildItemRates([item(1), item(2)], holdings, totals);
		expect(rates).toEqual({ 1: 5 });
	});

	it("measures pick rate against every champion appearance", () => {
		const { pickRates } = buildItemRates(
			[item(1), item(2), item(3040)],
			holdings,
			totals,
		);
		expect(pickRates).toEqual({ 1: 13.33, 3040: 6.67 });
	});

	it("shares one rate between an item and its transformed form", () => {
		const { rates } = buildItemRates(
			[item(3003), item(3040)],
			holdings,
			totals,
		);
		expect(rates).toEqual({ 3003: 0, 3040: 0 });
	});

	it("skips starters and unfinished items", () => {
		const items = [item(1, "starter"), item(1, "boots", [3047])];
		expect(buildItemRates(items, holdings, totals)).toEqual({
			rates: {},
			pickRates: {},
		});
	});

	it.each(["winRate", "pickRate"])(
		"sorts items without a %s last in both directions",
		(key) => {
			const items = [undefined, -1, 2].map(
				(rate, id) => ({ id, name: `${id}`, total: 1, [key]: rate }) as LolItem,
			);
			const order = (descending: boolean) =>
				sortItems(items, key, descending).map(({ id }) => id);
			expect(order(true)).toEqual([2, 1, 0]);
			expect(order(false)).toEqual([1, 2, 0]);
		},
	);

	it("formats percentages", () => {
		expect([2.4, 0, -3].map(formatWinRate)).toEqual(["+2.4%", "0.0%", "-3.0%"]);
		expect([0.04, 18.69].map(formatPickRate)).toEqual(["0.04%", "18.7%"]);
	});
});
