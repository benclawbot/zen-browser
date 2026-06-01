import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  buildLiveFoldersPersistedState,
  normalizeLiveFolderState,
  normalizePersistedLiveFolderEntry,
  serializeLiveFolderState,
} from "../../src/zen/live-folders/ZenLiveFoldersPersistence.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

function fakeTab(attributes) {
  return {
    getAttribute(name) {
      return attributes[name] ?? null;
    },
  };
}

test("normalizeLiveFolderState applies session-restore defaults without dropping provider data", () => {
  assert.deepEqual(
    normalizeLiveFolderState({
      url: "https://api.example.test/items",
      mapping: { items: "data.posts", title: "headline" },
      maxItems: 25,
      interval: 0,
      lastFetched: undefined,
      options: null,
      lastErrorId: "zen-live-folder-failed-fetch",
    }),
    {
      url: "https://api.example.test/items",
      mapping: { items: "data.posts", title: "headline" },
      maxItems: 25,
      interval: 1800000,
      lastFetched: 0,
      options: {},
      lastErrorId: "zen-live-folder-failed-fetch",
    }
  );
});

test("buildLiveFoldersPersistedState scopes dismissed items and tab restore state", () => {
  const liveFolder = {
    constructor: { type: "rest" },
    state: {
      url: "https://api.example.test/items",
      mapping: { items: "items" },
      maxItems: 10,
      interval: 60000,
      lastFetched: 10,
      options: {},
    },
    serialize() {
      return serializeLiveFolderState(this.state);
    },
  };
  const folder = {
    tabs: [
      fakeTab({
        "zen-live-folder-item-id": "folder-a:item-1",
        "zen-show-sublabel": "Updated today",
      }),
      fakeTab({
        "zen-live-folder-item-id": "folder-a:item-1",
        "zen-show-sublabel": "Duplicate",
      }),
      fakeTab({ "zen-live-folder-item-id": "folder-b:item-2" }),
      fakeTab({}),
    ],
  };

  const persisted = buildLiveFoldersPersistedState({
    liveFolders: new Map([["folder-a", liveFolder]]),
    dismissedItems: [
      "folder-a:item-9",
      "folder-a:item-9",
      "folder-b:item-3",
    ],
    getFolderForLiveFolder() {
      return folder;
    },
  });

  assert.deepEqual(persisted, [
    {
      id: "folder-a",
      type: "rest",
      data: {
        state: liveFolder.state,
      },
      dismissedItems: ["folder-a:item-9"],
      tabsState: [
        {
          itemId: "folder-a:item-1",
          label: "Updated today",
        },
      ],
    },
  ]);
});

test("buildLiveFoldersPersistedState avoids erasing state when a folder is unavailable", () => {
  const persisted = buildLiveFoldersPersistedState({
    liveFolders: new Map([
      [
        "folder-a",
        {
          constructor: { type: "rest" },
          state: {},
          serialize() {
            return serializeLiveFolderState(this.state);
          },
        },
      ],
    ]),
    dismissedItems: [],
    getFolderForLiveFolder() {
      return null;
    },
  });

  assert.equal(persisted, null);
});

test("normalizePersistedLiveFolderEntry validates providers, folders, and scoped restore data", () => {
  class RestProvider {}
  const providers = new Map([["rest", RestProvider]]);
  const folders = [{ id: "folder-a" }, { id: "folder-b" }];

  const restored = normalizePersistedLiveFolderEntry(
    {
      id: "folder-a",
      type: "rest",
      data: {
        state: {
          url: "http://localhost:8787/items",
          mapping: { items: "items" },
        },
      },
      dismissedItems: ["folder-a:item-2", "folder-b:item-3"],
      tabsState: [
        { itemId: "folder-a:item-1", label: "One" },
        { itemId: "folder-a:item-1", label: "Duplicate" },
        { itemId: "folder-b:item-4", label: "Wrong folder" },
      ],
    },
    { providers, folders }
  );

  assert.equal(restored.ProviderClass, RestProvider);
  assert.equal(restored.folder.id, "folder-a");
  assert.deepEqual(restored.state, {
    url: "http://localhost:8787/items",
    mapping: { items: "items" },
    interval: 1800000,
    lastFetched: 0,
    options: {},
  });
  assert.deepEqual(restored.dismissedItems, ["folder-a:item-2"]);
  assert.deepEqual(restored.tabsState, [{ itemId: "folder-a:item-1", label: "One" }]);

  assert.equal(
    normalizePersistedLiveFolderEntry(
      { id: "folder-a", type: "missing", data: { state: {} } },
      { providers, folders }
    ),
    null
  );
  assert.equal(
    normalizePersistedLiveFolderEntry(
      { id: "folder-c", type: "rest", data: { state: {} } },
      { providers, folders }
    ),
    null
  );
});

test("REST Live Folder provider exposes serialize through the persistence helper", () => {
  const providerSource = fs.readFileSync(
    path.join(
      repoRoot,
      "src/zen/live-folders/providers/RestLiveFolder.sys.mjs"
    ),
    "utf8"
  );
  const mozBuild = fs.readFileSync(
    path.join(repoRoot, "src/zen/live-folders/moz.build"),
    "utf8"
  );

  assert.match(providerSource, /ZenLiveFoldersPersistence\.mjs/);
  assert.match(providerSource, /serializeLiveFolderState/);
  assert.match(providerSource, /serialize\(\)/);
  assert.match(mozBuild, /ZenLiveFoldersPersistence\.mjs/);
});
