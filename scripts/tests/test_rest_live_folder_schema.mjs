import assert from "node:assert/strict";
import test from "node:test";

import {
  isLocalRestUrl,
  normalizeRestLiveFolderItems,
} from "../../src/zen/live-folders/providers/RestLiveFolderSchema.mjs";

test("remote REST mappings extract nested items and trim to maxItems", () => {
  const items = normalizeRestLiveFolderItems(
    {
      data: {
        posts: [
          { postId: "1", headline: "First", link: "https://example.com/1" },
          { postId: "2", headline: "Second", link: "https://example.com/2" },
          { postId: "3", headline: "Third", link: "https://example.com/3" },
        ],
      },
    },
    {
      url: "https://api.example.com/posts",
      maxItems: 2,
      mapping: {
        items: "data.posts",
        id: "postId",
        title: "headline",
        url: "link",
      },
    }
  );

  assert.deepEqual(items, [
    { id: "1", title: "First", url: "https://example.com/1" },
    { id: "2", title: "Second", url: "https://example.com/2" },
  ]);
});

test("remote REST normalization filters unsafe or malformed item URLs", () => {
  const items = normalizeRestLiveFolderItems(
    {
      items: [
        { id: "good", title: "Good", url: "https://example.com/good" },
        { id: "js", title: "Bad", url: "javascript:alert(1)" },
        { id: "data", title: "Bad", url: "data:text/html,boom" },
        { id: "file", title: "Bad", url: "file:///etc/passwd" },
        { id: "invalid", title: "Bad", url: "not a url" },
      ],
    },
    {
      url: "https://api.example.com/items",
      mapping: {
        items: "items",
        id: "id",
        title: "title",
        url: "url",
      },
    }
  );

  assert.deepEqual(items, [
    { id: "good", title: "Good", url: "https://example.com/good" },
  ]);
});

test("localhost REST endpoints require the strict Zen item schema", () => {
  assert.equal(isLocalRestUrl("http://localhost:8787/items"), true);
  assert.equal(isLocalRestUrl("http://127.0.0.1:8787/items"), true);
  assert.equal(isLocalRestUrl("https://api.example.com/items"), false);

  const items = normalizeRestLiveFolderItems(
    {
      items: [
        {
          id: "local-1",
          title: "Local task",
          url: "http://localhost:8787/tasks/1",
          subtitle: "Today",
        },
      ],
    },
    {
      url: "http://localhost:8787/items",
      mapping: {
        items: "data.posts",
        id: "postId",
        title: "headline",
        url: "link",
      },
    }
  );

  assert.deepEqual(items, [
    {
      id: "local-1",
      title: "Local task",
      url: "http://localhost:8787/tasks/1",
      subtitle: "Today",
    },
  ]);
});

test("localhost REST endpoints reject non-standard payloads", () => {
  assert.throws(
    () =>
      normalizeRestLiveFolderItems(
        { data: { posts: [{ headline: "Nope", link: "http://localhost/x" }] } },
        { url: "http://localhost:8787/items" }
      ),
    /Local REST Live Folders require an items array/
  );
});
