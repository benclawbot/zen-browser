// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

const DEFAULT_MAPPING = {
  items: "items",
  id: "id",
  title: "title",
  url: "url",
  subtitle: "subtitle",
  icon: "icon",
};

export function isLocalRestUrl(url) {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    );
  } catch {
    return false;
  }
}

function getByPath(value, path) {
  if (!path) {
    return undefined;
  }

  return String(path)
    .split(".")
    .reduce((current, part) => {
      if (current == null || typeof current !== "object") {
        return undefined;
      }
      return current[part];
    }, value);
}

function isSafeItemUrl(value) {
  if (typeof value !== "string" || !value.trim()) {
    return false;
  }

  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function normalizeString(value) {
  if (value == null) {
    return "";
  }
  return String(value).trim();
}

function normalizeItem(rawItem, mapping) {
  const title = normalizeString(getByPath(rawItem, mapping.title));
  const url = normalizeString(getByPath(rawItem, mapping.url));

  if (!title || !isSafeItemUrl(url)) {
    return null;
  }

  const item = {
    id: normalizeString(getByPath(rawItem, mapping.id)) || url,
    title,
    url,
  };

  const subtitle = normalizeString(getByPath(rawItem, mapping.subtitle));
  if (subtitle) {
    item.subtitle = subtitle;
  }

  const icon = normalizeString(getByPath(rawItem, mapping.icon));
  if (icon && isSafeItemUrl(icon)) {
    item.icon = icon;
  }

  return item;
}

export function normalizeRestLiveFolderItems(payload, options = {}) {
  const maxItems = Number.isFinite(options.maxItems) ? options.maxItems : 100;
  const mapping = {
    ...DEFAULT_MAPPING,
    ...(options.mapping ?? {}),
  };

  if (isLocalRestUrl(options.url)) {
    if (!payload || !Array.isArray(payload.items)) {
      throw new Error("Local REST Live Folders require an items array");
    }
    mapping.items = "items";
    mapping.id = "id";
    mapping.title = "title";
    mapping.url = "url";
    mapping.subtitle = "subtitle";
    mapping.icon = "icon";
  }

  const rawItems = getByPath(payload, mapping.items);
  if (!Array.isArray(rawItems)) {
    throw new Error(`REST Live Folder items path '${mapping.items}' is not an array`);
  }

  return rawItems
    .map(item => normalizeItem(item, mapping))
    .filter(Boolean)
    .slice(0, Math.max(0, maxItems));
}
