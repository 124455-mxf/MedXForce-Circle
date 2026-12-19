import {
  ICU_UNICODE_DEFAULT_BOARD_ORDER,
  UNICODE_EMOJI_CATEGORIES,
  UNICODE_EMOJIS_BY_CATEGORY,
  type UnicodeEmoji,
  type UnicodeEmojiCategory,
} from './unicodeEmojiCatalog';

export type ModeUnicodeEmojiOverride = {
  categoryOrder?: string[];
  categoryVisible?: Record<string, boolean>;
  emojiOrder?: Record<string, string[]>;
  emojiVisible?: Record<string, Record<string, boolean>>;
  /** ICU-only flat board order (emoji ids, any category). */
  boardOrder?: string[];
  /** When true, ICU uses the tablet catalog instead of the built-in ICU set. */
  followGlobal?: boolean;
};

export type IcuUnicodeBoardItem = UnicodeEmoji & { categoryId: string };

export type ModeUnicodeEmojiContentStore = {
  intensive_care?: ModeUnicodeEmojiOverride;
};

export const ICU_UNICODE_EMOJI_MODE = 'intensive_care' as const;

const MAX_IDS = 80;
const MAX_BOARD_ORDER = 200;

function sanitizeIdList(raw: unknown, max = MAX_IDS): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const ids = raw.filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length < 80);
  return ids.length ? ids.slice(0, max) : undefined;
}

function sanitizeBoardOrder(raw: unknown): string[] | undefined {
  return sanitizeIdList(raw, MAX_BOARD_ORDER);
}

function sanitizeBoolMap(raw: unknown): Record<string, boolean> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'boolean' && key.length > 0 && key.length < 80) {
      out[key] = value;
    }
    if (Object.keys(out).length >= MAX_IDS) break;
  }
  return Object.keys(out).length ? out : undefined;
}

function sanitizeNestedBoolMap(raw: unknown): Record<string, Record<string, boolean>> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, Record<string, boolean>> = {};
  for (const [catId, nested] of Object.entries(raw as Record<string, unknown>)) {
    if (catId.length === 0 || catId.length >= 80) continue;
    const map = sanitizeBoolMap(nested);
    if (map) out[catId] = map;
    if (Object.keys(out).length >= MAX_IDS) break;
  }
  return Object.keys(out).length ? out : undefined;
}

function sanitizeEmojiOrder(raw: unknown): Record<string, string[]> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, string[]> = {};
  for (const [catId, nested] of Object.entries(raw as Record<string, unknown>)) {
    if (catId.length === 0 || catId.length >= 80) continue;
    const list = sanitizeIdList(nested);
    if (list) out[catId] = list;
    if (Object.keys(out).length >= MAX_IDS) break;
  }
  return Object.keys(out).length ? out : undefined;
}

export function sanitizeModeUnicodeEmojiOverride(raw: unknown): ModeUnicodeEmojiOverride | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const d = raw as Record<string, unknown>;
  const override: ModeUnicodeEmojiOverride = {};
  const categoryOrder = sanitizeIdList(d.categoryOrder);
  const categoryVisible = sanitizeBoolMap(d.categoryVisible);
  const emojiOrder = sanitizeEmojiOrder(d.emojiOrder);
  const emojiVisible = sanitizeNestedBoolMap(d.emojiVisible);
  const boardOrder = sanitizeBoardOrder(d.boardOrder);
  if (categoryOrder) override.categoryOrder = categoryOrder;
  if (categoryVisible) override.categoryVisible = categoryVisible;
  if (emojiOrder) override.emojiOrder = emojiOrder;
  if (emojiVisible) override.emojiVisible = emojiVisible;
  if (boardOrder) override.boardOrder = boardOrder;
  if (d.followGlobal === true) override.followGlobal = true;
  // Firestore merge keeps followGlobal beside a later Default save. That flag
  // alone means the everyday board. Next to a real board it is leftover.
  if (override.followGlobal && Object.keys(override).length > 1) {
    delete override.followGlobal;
  }
  return Object.keys(override).length ? override : undefined;
}

export function sanitizeModeUnicodeEmojiContent(raw: unknown): ModeUnicodeEmojiContentStore | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const icu = sanitizeModeUnicodeEmojiOverride(
    (raw as Record<string, unknown>)[ICU_UNICODE_EMOJI_MODE],
  );
  if (!icu) return {};
  return { [ICU_UNICODE_EMOJI_MODE]: icu };
}

export function readModeUnicodeEmojiOverride(
  store: ModeUnicodeEmojiContentStore | undefined,
  mode: string = ICU_UNICODE_EMOJI_MODE,
): ModeUnicodeEmojiOverride | undefined {
  if (!store) return undefined;
  return store[mode as keyof ModeUnicodeEmojiContentStore];
}

export function modeUnicodeEmojiOverrideIsEmpty(override?: ModeUnicodeEmojiOverride | null): boolean {
  if (!override) return true;
  return !(
    override.categoryOrder?.length ||
    (override.categoryVisible && Object.keys(override.categoryVisible).length) ||
    (override.emojiOrder && Object.keys(override.emojiOrder).length) ||
    (override.emojiVisible && Object.keys(override.emojiVisible).length) ||
    override.boardOrder?.length ||
    override.followGlobal === true
  );
}

export function hasModeUnicodeEmojiOverride(
  store: ModeUnicodeEmojiContentStore | undefined,
  mode: string = ICU_UNICODE_EMOJI_MODE,
): boolean {
  return !modeUnicodeEmojiOverrideIsEmpty(readModeUnicodeEmojiOverride(store, mode));
}

export function applyModeUnicodeEmojiOverrides(
  categories: UnicodeEmojiCategory[],
  emojisByCategory: Record<string, UnicodeEmoji[]>,
  override?: ModeUnicodeEmojiOverride | null,
): { categories: UnicodeEmojiCategory[]; emojisByCategory: Record<string, UnicodeEmoji[]> } {
  if (!override) {
    return {
      categories: categories.map((c) => ({ ...c })),
      emojisByCategory: Object.fromEntries(
        Object.entries(emojisByCategory).map(([id, emojis]) => [id, emojis.map((e) => ({ ...e }))]),
      ),
    };
  }

  let ordered = [...categories];
  if (override.categoryOrder?.length) {
    const rank = new Map(override.categoryOrder.map((id, i) => [id, i]));
    ordered.sort((a, b) => (rank.get(a.id) ?? 9999) - (rank.get(b.id) ?? 9999));
  }

  ordered = ordered.map((c) => ({
    ...c,
    visible:
      override.categoryVisible?.[c.id] !== undefined
        ? override.categoryVisible[c.id]
        : c.visible,
  }));

  const mergedEmojis: Record<string, UnicodeEmoji[]> = {};
  for (const cat of ordered) {
    let emojis = [...(emojisByCategory[cat.id] || [])];
    const order = override.emojiOrder?.[cat.id];
    if (order?.length) {
      const rank = new Map(order.map((id, i) => [id, i]));
      emojis.sort((a, b) => (rank.get(a.id) ?? 9999) - (rank.get(b.id) ?? 9999));
    }
    emojis = emojis.map((e) => ({
      ...e,
      visible:
        override.emojiVisible?.[cat.id]?.[e.id] !== undefined
          ? override.emojiVisible[cat.id][e.id]
          : e.visible,
    }));
    mergedEmojis[cat.id] = emojis;
  }

  return { categories: ordered, emojisByCategory: mergedEmojis };
}

export function listIcuUnicodeBoardItems(
  categories: UnicodeEmojiCategory[],
  emojisByCategory: Record<string, UnicodeEmoji[]>,
): IcuUnicodeBoardItem[] {
  return categories.flatMap((cat) =>
    (emojisByCategory[cat.id] || []).map((emoji) => ({ ...emoji, categoryId: cat.id })),
  );
}

/** ICU board: one list, any category. Hidden folders do not drop items. */
export function flattenUnicodeEmojisForIcuBoard(
  categories: UnicodeEmojiCategory[],
  emojisByCategory: Record<string, UnicodeEmoji[]>,
  boardOrder?: string[] | null,
  options?: { includeHidden?: boolean },
): IcuUnicodeBoardItem[] {
  let items = listIcuUnicodeBoardItems(categories, emojisByCategory);
  if (boardOrder?.length) {
    const rank = new Map(boardOrder.map((id, i) => [id, i]));
    items = [...items].sort((a, b) => (rank.get(a.id) ?? 9999) - (rank.get(b.id) ?? 9999));
  }
  if (!options?.includeHidden) {
    items = items.filter((emoji) => emoji.visible !== false);
  }
  return items;
}

function patchStore(
  store: ModeUnicodeEmojiContentStore | undefined,
  mode: string,
  patch: ModeUnicodeEmojiOverride | undefined,
): ModeUnicodeEmojiContentStore {
  const next: ModeUnicodeEmojiContentStore = { ...(store || {}) };
  if (!patch || Object.keys(patch).length === 0) {
    delete next[mode as keyof ModeUnicodeEmojiContentStore];
  } else {
    next[mode as keyof ModeUnicodeEmojiContentStore] = {
      ...next[mode as keyof ModeUnicodeEmojiContentStore],
      ...patch,
    };
  }
  return next;
}

export function updateModeUnicodeCategoryOrder(
  store: ModeUnicodeEmojiContentStore | undefined,
  categoryOrder: string[],
  mode: string = ICU_UNICODE_EMOJI_MODE,
): ModeUnicodeEmojiContentStore {
  const prev = readModeUnicodeEmojiOverride(store, mode) || {};
  return patchStore(store, mode, { ...prev, categoryOrder });
}

export function updateModeUnicodeEmojiOrder(
  store: ModeUnicodeEmojiContentStore | undefined,
  catId: string,
  emojiOrder: string[],
  mode: string = ICU_UNICODE_EMOJI_MODE,
): ModeUnicodeEmojiContentStore {
  const prev = readModeUnicodeEmojiOverride(store, mode) || {};
  return patchStore(store, mode, {
    ...prev,
    emojiOrder: { ...prev.emojiOrder, [catId]: emojiOrder },
  });
}

export function updateModeUnicodeBoardOrder(
  store: ModeUnicodeEmojiContentStore | undefined,
  boardOrder: string[],
  mode: string = ICU_UNICODE_EMOJI_MODE,
): ModeUnicodeEmojiContentStore {
  const prev = readModeUnicodeEmojiOverride(store, mode) || {};
  const { followGlobal: _followGlobal, ...rest } = prev;
  const base = Object.keys(rest).length ? rest : buildDefaultIcuUnicodeEmojiOverride();
  return patchStore(store, mode, { ...base, boardOrder });
}

export function toggleModeUnicodeCategoryVisible(
  store: ModeUnicodeEmojiContentStore | undefined,
  catId: string,
  currentlyVisible: boolean,
  mode: string = ICU_UNICODE_EMOJI_MODE,
): ModeUnicodeEmojiContentStore {
  const prev = readModeUnicodeEmojiOverride(store, mode) || {};
  return patchStore(store, mode, {
    ...prev,
    categoryVisible: { ...prev.categoryVisible, [catId]: !currentlyVisible },
  });
}

export function toggleModeUnicodeEmojiVisible(
  store: ModeUnicodeEmojiContentStore | undefined,
  catId: string,
  emojiId: string,
  currentlyVisible: boolean,
  mode: string = ICU_UNICODE_EMOJI_MODE,
): ModeUnicodeEmojiContentStore {
  const prev = readModeUnicodeEmojiOverride(store, mode) || {};
  const { followGlobal: _followGlobal, ...rest } = prev;
  const base = Object.keys(rest).length ? rest : buildDefaultIcuUnicodeEmojiOverride();
  return patchStore(store, mode, {
    ...base,
    emojiVisible: {
      ...base.emojiVisible,
      [catId]: { ...base.emojiVisible?.[catId], [emojiId]: !currentlyVisible },
    },
  });
}

export function clearModeUnicodeEmojiOverride(
  store: ModeUnicodeEmojiContentStore | undefined,
  mode: string = ICU_UNICODE_EMOJI_MODE,
): ModeUnicodeEmojiContentStore {
  return {
    ...(store || {}),
    [mode]: { followGlobal: true },
  };
}

function sameIdList(a?: string[], b?: string[]): boolean {
  if (!a?.length && !b?.length) return true;
  if (!a || !b || a.length !== b.length) return false;
  return a.every((id, i) => id === b[i]);
}

function sameBoolMap(a?: Record<string, boolean>, b?: Record<string, boolean>): boolean {
  const left = a || {};
  const right = b || {};
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const key of keys) {
    if (left[key] !== right[key]) return false;
  }
  return true;
}

function sameNestedBoolMap(
  a?: Record<string, Record<string, boolean>>,
  b?: Record<string, Record<string, boolean>>,
): boolean {
  const left = a || {};
  const right = b || {};
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const key of keys) {
    if (!sameBoolMap(left[key], right[key])) return false;
  }
  return true;
}

function sameIdListMap(a?: Record<string, string[]>, b?: Record<string, string[]>): boolean {
  const left = a || {};
  const right = b || {};
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const key of keys) {
    if (!sameIdList(left[key], right[key])) return false;
  }
  return true;
}

function impliedBoardOrder(override?: ModeUnicodeEmojiOverride | null): string[] | undefined {
  if (override?.boardOrder?.length) return override.boardOrder;
  const fromMaps = override?.categoryOrder?.length && override.emojiOrder
    ? override.categoryOrder.flatMap((id) => override.emojiOrder?.[id] || [])
    : [];
  if (fromMaps.length) return buildIcuBoardOrder(fromMaps);
  return undefined;
}

function stockEmojiIdsInCatalogOrder(): string[] {
  return UNICODE_EMOJI_CATEGORIES.flatMap((cat) =>
    (UNICODE_EMOJIS_BY_CATEGORY[cat.id] || []).map((emoji) => emoji.id),
  );
}

function buildIcuBoardOrder(stockAndLiveIds: string[]): string[] {
  const remaining = new Set(stockAndLiveIds);
  const ordered: string[] = [];
  for (const id of ICU_UNICODE_DEFAULT_BOARD_ORDER) {
    if (!remaining.has(id)) continue;
    ordered.push(id);
    remaining.delete(id);
  }
  for (const id of stockAndLiveIds) {
    if (!remaining.has(id)) continue;
    ordered.push(id);
    remaining.delete(id);
  }
  return ordered;
}

export function modeUnicodeEmojiOverridesEqual(
  a?: ModeUnicodeEmojiOverride | null,
  b?: ModeUnicodeEmojiOverride | null,
): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  if (!!a.followGlobal !== !!b.followGlobal) return false;
  if (a.followGlobal) return true;
  return (
    sameIdList(a.categoryOrder, b.categoryOrder) &&
    sameBoolMap(a.categoryVisible, b.categoryVisible) &&
    sameIdListMap(a.emojiOrder, b.emojiOrder) &&
    sameNestedBoolMap(a.emojiVisible, b.emojiVisible) &&
    sameIdList(impliedBoardOrder(a), impliedBoardOrder(b))
  );
}

/** Built-in ICU set: short default board, remaining stock hidden, custom extras off. */
export function buildDefaultIcuUnicodeEmojiOverride(
  liveCategories: UnicodeEmojiCategory[] = UNICODE_EMOJI_CATEGORIES,
  liveEmojisByCategory: Record<string, UnicodeEmoji[]> = UNICODE_EMOJIS_BY_CATEGORY,
): ModeUnicodeEmojiOverride {
  const defaultVisible = new Set<string>(ICU_UNICODE_DEFAULT_BOARD_ORDER);
  const stockCategoryIds = UNICODE_EMOJI_CATEGORIES.map((c) => c.id);
  const stockCategorySet = new Set(stockCategoryIds);
  const liveCategoryIds = liveCategories.map((c) => c.id);
  const categoryOrder = [
    ...stockCategoryIds,
    ...liveCategoryIds.filter((id) => !stockCategorySet.has(id)),
  ];
  const categoryVisible: Record<string, boolean> = {};
  for (const id of categoryOrder) {
    categoryVisible[id] = stockCategorySet.has(id);
  }

  const emojiOrder: Record<string, string[]> = {};
  const emojiVisible: Record<string, Record<string, boolean>> = {};
  const categoryIds = new Set(categoryOrder);
  const allIds: string[] = [];
  for (const id of categoryIds) {
    const stock = UNICODE_EMOJIS_BY_CATEGORY[id] || [];
    const stockIds = stock.map((e) => e.id);
    const stockIdSet = new Set(stockIds);
    const live = liveEmojisByCategory[id] || [];
    const liveIds = live.map((e) => e.id);
    emojiOrder[id] = [...stockIds, ...liveIds.filter((emojiId) => !stockIdSet.has(emojiId))];
    emojiVisible[id] = {};
    for (const emojiId of emojiOrder[id]) {
      emojiVisible[id][emojiId] = defaultVisible.has(emojiId);
    }
    allIds.push(...emojiOrder[id]);
  }

  return {
    categoryOrder,
    categoryVisible,
    emojiOrder,
    emojiVisible,
    boardOrder: buildIcuBoardOrder(allIds.length ? allIds : stockEmojiIdsInCatalogOrder()),
  };
}

export function isDefaultIcuUnicodeEmojiOverride(
  override: ModeUnicodeEmojiOverride | undefined,
  liveCategories: UnicodeEmojiCategory[] = UNICODE_EMOJI_CATEGORIES,
  liveEmojisByCategory: Record<string, UnicodeEmoji[]> = UNICODE_EMOJIS_BY_CATEGORY,
): boolean {
  if (override?.followGlobal) return false;
  if (!override) return true;
  return modeUnicodeEmojiOverridesEqual(
    override,
    buildDefaultIcuUnicodeEmojiOverride(liveCategories, liveEmojisByCategory),
  );
}

export function applyDefaultIcuUnicodeEmojiOverride(
  store: ModeUnicodeEmojiContentStore | undefined,
  liveCategories: UnicodeEmojiCategory[] = UNICODE_EMOJI_CATEGORIES,
  liveEmojisByCategory: Record<string, UnicodeEmoji[]> = UNICODE_EMOJIS_BY_CATEGORY,
  mode: string = ICU_UNICODE_EMOJI_MODE,
): ModeUnicodeEmojiContentStore {
  return {
    ...(store || {}),
    [mode]: buildDefaultIcuUnicodeEmojiOverride(liveCategories, liveEmojisByCategory),
  };
}
