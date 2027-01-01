import { h } from "hastscript";
import { OUTDATED_ITEMS } from "./classify.ts";

export function OutdatedItemsComponent() {
	return h("p", OUTDATED_ITEMS.join("、"));
}
