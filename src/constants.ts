/** Saved login session (cookie) of STORE_USERNAME, written by auth.setup.ts. */
export const AUTH_FILE = ".auth/user.json";

/** Dishes as seeded in the store (id -> price in cents). */
export const DISHES = {
  freshGreenLeaves: { id: "fresh-green-leaves", name: "Fresh green leaves", priceCents: 1250 },
  largeLogsPile: { id: "large-logs-pile", name: "Large logs pile (organic)", priceCents: 3500 },
  woodBirthdayCake: { id: "wood-birthday-cake", name: "Wood Birthday Cake", priceCents: 8000 },
  woodChips: { id: "wood-chips", name: "Wood chips", priceCents: 799 },
  smallLogsPile: { id: "small-logs-pile", name: "Small logs pile", priceCents: 1900 },
  redwoodWaffles: { id: "redwood-waffles", name: "Redwood waffles", priceCents: 2450 },
  carrotTreeRoots: { id: "carrot-tree-roots", name: "Carrot Tree roots", priceCents: 600 },
  turnipTreeRoots: { id: "turnip-tree-roots", name: "Turnip Tree roots", priceCents: 950 },
  wholeCabbageTree: { id: "whole-cabbage-tree", name: "A whole Cabbage Tree", priceCents: 1500 },
} as const;
