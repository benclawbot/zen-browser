import assert from "node:assert/strict";
import test from "node:test";

import {
  buildNativeMessagingDiagnostics,
  getNativeMessagingManifestCandidates,
  redactNativeHostPath,
  sanitizeNativeMessagingManifest,
} from "../../src/zen/common/modules/ZenNativeMessagingDiagnostics.mjs";

test("builds Zen-first then Firefox-compatible Linux manifest candidates", () => {
  const candidates = getNativeMessagingManifestCandidates({
    hostName: "com.example.host",
    platform: "linux",
    homeDir: "/home/alex",
  });

  assert.deepEqual(
    candidates.map(candidate => [candidate.source, candidate.path]),
    [
      ["zen-user", "/home/alex/.zen/native-messaging-hosts/com.example.host.json"],
      ["firefox-user", "/home/alex/.mozilla/native-messaging-hosts/com.example.host.json"],
      ["firefox-system", "/usr/lib/mozilla/native-messaging-hosts/com.example.host.json"],
      ["firefox-system", "/usr/lib64/mozilla/native-messaging-hosts/com.example.host.json"],
    ]
  );
});

test("builds Windows candidates from application data directories", () => {
  const candidates = getNativeMessagingManifestCandidates({
    hostName: "com.example.host",
    platform: "win",
    env: {
      APPDATA: "C:\\Users\\alex\\AppData\\Roaming",
      LOCALAPPDATA: "C:\\Users\\alex\\AppData\\Local",
    },
  });

  assert.deepEqual(
    candidates.map(candidate => [candidate.source, candidate.path]),
    [
      [
        "zen-user",
        "C:\\Users\\alex\\AppData\\Roaming\\Zen\\NativeMessagingHosts\\com.example.host.json",
      ],
      [
        "zen-local",
        "C:\\Users\\alex\\AppData\\Local\\Zen\\NativeMessagingHosts\\com.example.host.json",
      ],
      [
        "firefox-user",
        "C:\\Users\\alex\\AppData\\Roaming\\Mozilla\\NativeMessagingHosts\\com.example.host.json",
      ],
    ]
  );
});

test("diagnostics prefer existing Zen manifests over Firefox fallback manifests", () => {
  const diagnostics = buildNativeMessagingDiagnostics({
    hostName: "com.example.host",
    platform: "linux",
    homeDir: "/home/alex",
    existingPaths: new Set([
      "/home/alex/.mozilla/native-messaging-hosts/com.example.host.json",
      "/home/alex/.zen/native-messaging-hosts/com.example.host.json",
    ]),
  });

  assert.equal(diagnostics.status, "ok");
  assert.equal(diagnostics.selected.source, "zen-user");
  assert.equal(diagnostics.candidates[0].exists, true);
  assert.equal(diagnostics.candidates[1].exists, true);
});

test("diagnostics report missing host without exposing full user paths", () => {
  const diagnostics = buildNativeMessagingDiagnostics({
    hostName: "com.example.host",
    platform: "macos",
    homeDir: "/Users/alex",
    existingPaths: new Set(),
    redactPaths: true,
  });

  assert.equal(diagnostics.status, "missing");
  assert.equal(diagnostics.selected, null);
  assert.equal(
    diagnostics.candidates[0].path,
    "<home>/Library/Application Support/Zen/NativeMessagingHosts/com.example.host.json"
  );
});

test("manifest sanitization keeps compatibility metadata but redacts executable path", () => {
  const sanitized = sanitizeNativeMessagingManifest({
    name: "com.example.host",
    description: "Example host",
    path: "/Users/alex/bin/native-host",
    type: "stdio",
    allowed_extensions: ["passkeys@example.com"],
  });

  assert.deepEqual(sanitized, {
    name: "com.example.host",
    description: "Example host",
    path: "native-host",
    type: "stdio",
    allowedExtensionsCount: 1,
  });
});

test("redacts native host paths consistently across platforms", () => {
  assert.equal(redactNativeHostPath("/Users/alex/bin/native-host"), "native-host");
  assert.equal(
    redactNativeHostPath("C:\\Users\\alex\\bin\\native-host.exe"),
    "native-host.exe"
  );
});
