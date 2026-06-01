// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

function joinPath(...parts) {
  const separator = parts.some(part => String(part).includes("\\")) ? "\\" : "/";
  return parts
    .filter(part => part !== undefined && part !== null && String(part) !== "")
    .map((part, index) => {
      const text = String(part);
      if (index === 0) {
        return text.replace(/[\\/]+$/g, "");
      }
      return text.replace(/^[\\/]+|[\\/]+$/g, "");
    })
    .join(separator);
}

function manifestName(hostName) {
  if (!hostName || typeof hostName !== "string") {
    throw new Error("Native messaging host name is required");
  }
  return `${hostName}.json`;
}

function linuxCandidates({ hostName, homeDir }) {
  const file = manifestName(hostName);
  return [
    {
      source: "zen-user",
      path: joinPath(homeDir, ".zen", "native-messaging-hosts", file),
    },
    {
      source: "firefox-user",
      path: joinPath(homeDir, ".mozilla", "native-messaging-hosts", file),
    },
    {
      source: "firefox-system",
      path: joinPath("/usr/lib/mozilla/native-messaging-hosts", file),
    },
    {
      source: "firefox-system",
      path: joinPath("/usr/lib64/mozilla/native-messaging-hosts", file),
    },
  ];
}

function macCandidates({ hostName, homeDir }) {
  const file = manifestName(hostName);
  return [
    {
      source: "zen-user",
      path: joinPath(
        homeDir,
        "Library",
        "Application Support",
        "Zen",
        "NativeMessagingHosts",
        file
      ),
    },
    {
      source: "firefox-user",
      path: joinPath(
        homeDir,
        "Library",
        "Application Support",
        "Mozilla",
        "NativeMessagingHosts",
        file
      ),
    },
    {
      source: "firefox-system",
      path: joinPath(
        "/Library/Application Support/Mozilla/NativeMessagingHosts",
        file
      ),
    },
  ];
}

function windowsCandidates({ hostName, env }) {
  const file = manifestName(hostName);
  return [
    {
      source: "zen-user",
      path: joinPath(env.APPDATA, "Zen", "NativeMessagingHosts", file),
    },
    {
      source: "zen-local",
      path: joinPath(env.LOCALAPPDATA, "Zen", "NativeMessagingHosts", file),
    },
    {
      source: "firefox-user",
      path: joinPath(env.APPDATA, "Mozilla", "NativeMessagingHosts", file),
    },
  ].filter(candidate => !candidate.path.startsWith("undefined"));
}

export function getNativeMessagingManifestCandidates({
  hostName,
  platform,
  homeDir = "",
  env = {},
}) {
  switch (platform) {
    case "linux":
      return linuxCandidates({ hostName, homeDir });
    case "macos":
      return macCandidates({ hostName, homeDir });
    case "win":
    case "windows":
      return windowsCandidates({ hostName, env });
    default:
      throw new Error(`Unsupported native messaging platform: ${platform}`);
  }
}

export function redactNativeHostPath(path) {
  if (!path || typeof path !== "string") {
    return "";
  }
  return path.split(/[\\/]/).filter(Boolean).at(-1) ?? "";
}

function redactCandidatePath(path, homeDir) {
  if (homeDir && path.startsWith(homeDir)) {
    return path.replace(homeDir, "<home>");
  }
  return path;
}

export function sanitizeNativeMessagingManifest(manifest = {}) {
  return {
    name: manifest.name ?? "",
    description: manifest.description ?? "",
    path: redactNativeHostPath(manifest.path),
    type: manifest.type ?? "",
    allowedExtensionsCount: Array.isArray(manifest.allowed_extensions)
      ? manifest.allowed_extensions.length
      : 0,
  };
}

export function buildNativeMessagingDiagnostics({
  hostName,
  platform,
  homeDir = "",
  env = {},
  existingPaths = new Set(),
  manifest = null,
  redactPaths = false,
}) {
  const candidates = getNativeMessagingManifestCandidates({
    hostName,
    platform,
    homeDir,
    env,
  }).map(candidate => {
    const exists = existingPaths.has(candidate.path);
    return {
      ...candidate,
      exists,
      path: redactPaths ? redactCandidatePath(candidate.path, homeDir) : candidate.path,
    };
  });

  const selected = candidates.find(candidate => candidate.exists) ?? null;
  return {
    hostName,
    platform,
    status: selected ? "ok" : "missing",
    selected,
    candidates,
    manifest: manifest ? sanitizeNativeMessagingManifest(manifest) : null,
  };
}
