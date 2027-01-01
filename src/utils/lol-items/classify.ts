import type { LolRole } from "../../types/lol-items.ts";

export const OUTDATED_ITEMS = [
	"水银弯刀",
	"凛冬之临",
	"末日寒冬",
	"海克斯科技火箭腰带",
	"卢登的回声",
	"智慧末刃",
	"幽梦之灵",
	"黯影阔剑",
	"星蚀",
	"亡者的板甲",
	"冰脉护手",
	"破舰者",
	"赛瑞尔达的怨恨",
	"炼金朋克链锯剑",
	"鬼索的狂暴之刃",
	"不朽盾弓",
	"焚天",
	"疾射火炮",
	"阿塔玛的清算",
	"视界专注",
	"星界驱驰",
	"斯特拉克的挑战护手",
	"纳沃利烁刃",
	"幽魂弯刀",
	"黑色切割者",
	"女妖面纱",
	"夜之锋刃",
];

export const ASSIGNED_ROLES: Record<string, LolRole> = {
	育恩塔尔荒野箭: "marksman",
	斯塔缇克电刃: "fighter",
};

export function classifyLegendary(
	name: string,
	stats: Record<string, number>,
): LolRole {
	if (OUTDATED_ITEMS.includes(name)) return "outdated";
	if (ASSIGNED_ROLES[name]) return ASSIGNED_ROLES[name];
	if (stats.manaRegen || stats.healPower) return "enchanter";
	if (stats.crit) return "marksman";
	if (stats.lethality) return "assassin";
	if (stats.ap) return "mage";
	return stats.ad ? "fighter" : "tank";
}
