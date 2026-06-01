/* Any copyright is dedicated to the Public Domain.
   http://creativecommons.org/publicdomain/zero/1.0/ */

"use strict";

ChromeUtils.defineESModuleGetters(this, {
  sinon: "resource://testing-common/Sinon.sys.mjs",
  nsRestLiveFolderProvider: "resource:///modules/zen/RestLiveFolder.sys.mjs",
});

function getRestProviderForTest(sandbox, customState = {}) {
  const defaultState = {
    url: "https://api.example.com/posts",
    interval: 60,
    maxItems: 10,
    lastFetched: 0,
    mapping: {
      items: "data.posts",
      id: "id",
      title: "title",
      url: "url",
    },
    ...customState,
  };

  const mockManager = {
    saveState: sandbox.spy(),
  };

  const instance = new nsRestLiveFolderProvider({
    id: "test-rest",
    state: defaultState,
    manager: mockManager,
  });

  sandbox.stub(instance, "fetch");
  sandbox.stub(instance, "getMetadata").resolves({});

  return instance;
}

add_task(async function test_rest_provider_normalizes_mapped_remote_items() {
  info("should map remote JSON payloads into Live Folder items");

  let sandbox = sinon.createSandbox();
  let instance = getRestProviderForTest(sandbox, { maxItems: 2 });

  instance.fetch.resolves({
    text: JSON.stringify({
      data: {
        posts: [
          { id: "1", title: "First", url: "https://example.com/1" },
          { id: "2", title: "Second", url: "https://example.com/2" },
          { id: "3", title: "Third", url: "https://example.com/3" },
        ],
      },
    }),
  });

  const items = await instance.fetchItems();

  Assert.equal(items.length, 2, "Should respect maxItems");
  Assert.equal(items[0].id, "1");
  Assert.equal(items[0].title, "First");
  Assert.equal(items[0].url, "https://example.com/1");

  sandbox.restore();
});

add_task(async function test_rest_provider_rejects_bad_fetch_or_json() {
  info("should return the generic Live Folder fetch error on invalid JSON");

  let sandbox = sinon.createSandbox();
  let instance = getRestProviderForTest(sandbox);

  instance.fetch.resolves({ text: "{not json" });

  const items = await instance.fetchItems();
  Assert.equal(
    items,
    "zen-live-folder-failed-fetch",
    "Should expose a recoverable fetch error"
  );

  sandbox.restore();
});
