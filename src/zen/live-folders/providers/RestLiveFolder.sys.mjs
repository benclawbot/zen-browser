// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

import { nsZenLiveFolderProvider } from "resource:///modules/zen/ZenLiveFolder.sys.mjs";
import { serializeLiveFolderState } from "resource:///modules/zen/ZenLiveFoldersPersistence.mjs";
import { normalizeRestLiveFolderItems } from "resource:///modules/zen/RestLiveFolderSchema.mjs";

const REST_LIVE_FOLDER_ICON = "chrome://browser/skin/zen-icons/nucleo/link.svg";
const lazy = {};
ChromeUtils.defineLazyGetter(
  lazy,
  "l10n",
  () => new Localization(["browser/zen-live-folders.ftl"])
);

export class nsRestLiveFolderProvider extends nsZenLiveFolderProvider {
  static type = "rest";

  constructor({ id, state, manager }) {
    super({ id, state, manager });

    this.state.url = state.url;
    this.state.mapping = state.mapping ?? {};
    this.state.maxItems = state.maxItems ?? 100;
  }

  async fetchItems() {
    try {
      const { text } = await this.fetch(this.state.url, {
        maxContentLength: 1024 * 1024,
        headers: {
          Accept: "application/json",
        },
      });
      const payload = JSON.parse(text);

      return normalizeRestLiveFolderItems(payload, {
        url: this.state.url,
        mapping: this.state.mapping,
        maxItems: this.state.maxItems,
      });
    } catch (error) {
      console.error("Error fetching or parsing REST Live Folder:", error);
      return "zen-live-folder-failed-fetch";
    }
  }

  serialize() {
    return serializeLiveFolderState(this.state);
  }

  get options() {
    return [
      {
        l10nId: "zen-live-folder-rest-option-endpoint-url",
        key: "endpointURL",
      },
    ];
  }

  static async getMetadata(url, window) {
    try {
      const parsed = new URL(url);
      return {
        label: parsed.hostname,
        icon: REST_LIVE_FOLDER_ICON,
      };
    } catch {
      return {
        label: "",
        icon: REST_LIVE_FOLDER_ICON,
      };
    }
  }

  static async promptForFeedUrl(window, initialUrl = "") {
    const input = { value: initialUrl };
    const [prompt] = await lazy.l10n.formatValues([
      "zen-live-folder-rest-prompt-endpoint-url",
    ]);
    const promptOk = Services.prompt.prompt(window, prompt, null, input, null, {
      value: null,
    });

    if (!promptOk) {
      return null;
    }

    try {
      const raw = (input.value ?? "").trim();
      const parsed = new URL(raw);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error();
      }
      return parsed.href;
    } catch {
      window.gZenUIManager.showToast("zen-live-folder-rest-invalid-url-title", {
        descriptionId: "zen-live-folder-rest-invalid-url-description",
        timeout: 6000,
      });
    }

    return null;
  }
}
