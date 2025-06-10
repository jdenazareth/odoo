import { BuilderAction } from "@html_builder/core/builder_action";
import { Plugin } from "@html_editor/plugin";
import { withSequence } from "@html_editor/utils/resource";
import { reactive } from "@odoo/owl";
import { _t } from "@web/core/l10n/translation";
import { rpc } from "@web/core/network/rpc";
import { registry } from "@web/core/registry";
import { uniqueId } from "@web/core/utils/functions";
import { TranslateWebpageOption } from "./translate_webpage_option";

export class CustomizeTranslationTabPlugin extends Plugin {
    static id = "customizeTranslationTab";
    static shared = ["getTranslationState"];

    translationState = reactive({
        isTranslating: undefined,
    });

    resources = {
        builder_actions: {
            TranslateToAction,
        },
        translate_options: [
            withSequence(
                1,
                this.getTranslationOptionBlock("translate-webpage", _t("Translation"), {
                    OptionComponent: TranslateWebpageOption,
                    props: {
                        getTranslationState: () => this.translationState,
                    },
                })
            ),
        ],
    };

    getTranslationState() {
        return this.translationState;
    }

    /**
     * Prepare and return a translation option block for the sidebar.
     *
     * @param {string} id - Unique identifier for the block
     * @param {string} name - Display name for the block
     * @param {Object} options - Configuration options for the block
     */
    getTranslationOptionBlock(id, name, options) {
        this.document.body.dataset.name = name;

        options.selector = "*";
        return {
            id: id,
            snippetModel: {},
            element: this.document.body,
            options: [options],
            isRemovable: false,
            isClonable: false,
            containerTopButtons: [],
        };
    }
}

class TranslateToAction extends BuilderAction {
    static id = "translateWebpageAI";
    static dependencies = ["customizeTranslationTab"];

    async apply({ editingElement: bodyEl }) {
        const translationState = this.dependencies.customizeTranslationTab.getTranslationState();
        try {
            translationState.isTranslating = true;
            const language = this.services.website.currentWebsite.metadata.langName;
            const { translationChunks, translationMap } = this.generateTranslationChunks(bodyEl);
            if (translationChunks) {
                const responses = await this.runTranslationChunks(translationChunks, language);
                const failedNodeCount = this.applyTranslationsToDOM(translationMap, responses);
                if (failedNodeCount > 0) {
                    this.showNotification(
                        _t(
                            "%s text blocks were skipped during translation. Please try again.",
                            failedNodeCount
                        ),
                        _t("Translation Error"),
                        "danger"
                    );
                }
            }
        } finally {
            translationState.isTranslating = false;
        }
    }

    /**
     * Determine if a text node should be skipped for translation.
     * Skip if it contains no letters/numbers or is likely an email, phone number or URL.
     *
     * @param {Node} el - Text node to evaluate
     * @return {boolean} True if the node should be skipped
     */
    shouldSkipTranslation(el) {
        const text = el.textContent.replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
        const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const PHONE_REGEX = /^[+\d][\d\s\-().]{6,}$/;
        const URL_REGEX = /^(https?:\/\/)?([\w-]+\.)+[\w-]+(:\d+)?(\/[\w\-./?%&=]*)?(#\S*)?$/i;
        const LETTER_OR_NUMBER_REGEX = /\p{L}|\p{N}/u;
        return (
            !LETTER_OR_NUMBER_REGEX.test(text) ||
            EMAIL_REGEX.test(text) ||
            PHONE_REGEX.test(text) ||
            URL_REGEX.test(text)
        );
    }

    /**
     * Collect translatable text nodes in the DOM and group them into chunks.
     * Each chunk is limited in size to avoid overloading the translation API.
     *
     * @param {HTMLElement} containerEl - Root element
     * @param {number} limit - Max characters per chunk
     * @return {Object} { List of chunks, Map of original nodes by their IDs }
     */
    generateTranslationChunks(containerEl, limit = 2000) {
        const elements = Array.from(
            containerEl.querySelectorAll("[data-oe-translation-state='to_translate']")
        ).filter(
            (el) =>
                // TODO: fix `o_frontend_to_backend_buttons` to have no attribute `data-oe-translation-state`
                !el.closest(".o_not_editable, .o_frontend_to_backend_buttons") &&
                // For now skip attribute translations, will be handled in follow up task
                !el.classList.contains("o_translatable_attribute")
        );
        if (!elements.length) {
            this.showNotification(
                _t("No translatable content found in the current webpage."),
                _t("Translation Info"),
                "info"
            );
            return {};
        }

        const translationChunks = [];
        const translationMap = new Map();
        let currentChunk = [];
        let currentChunkLength = 0;
        const WRAPPER_TEMPLATE = '<generatedtext id=""></generatedtext>\n';
        const WRAPPER_LENGTH = WRAPPER_TEMPLATE.length;

        for (const el of elements) {
            const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
                const nodeId = uniqueId("t_");
                const node = walker.currentNode;
                if (this.shouldSkipTranslation(node)) {
                    continue;
                }
                const text = node.textContent.trim();
                const wrappedTextSize = nodeId.length + text.length + WRAPPER_LENGTH;
                if (currentChunkLength + wrappedTextSize > limit && currentChunk.length) {
                    translationChunks.push(currentChunk);
                    currentChunk = [];
                    currentChunkLength = 0;
                }
                currentChunk.push({ el: node, id: nodeId, originalText: text });
                translationMap.set(nodeId, node);
                currentChunkLength += wrappedTextSize;
            }
        }
        if (currentChunk.length) {
            translationChunks.push(currentChunk);
        }
        return { translationChunks, translationMap };
    }

    /**
     * Translate each chunk with limited concurrency.
     *
     * @param {Array} translationChunks - List of chunks to translate
     * @param {string} language - Target language code
     * @return {Promise<Array>} Server responses for each chunk
     */
    async runTranslationChunks(translationChunks, language) {
        const systemMessage = {
            role: "system",
            content:
                "You are a translation assistant. Your goal is to translate multiple blocks of text.\n" +
                "Instructions:\n" +
                '- Each block is wrapped with <generatedtext id="X">...</generatedtext>\n' +
                "- Return all blocks translated using the same format.\n" +
                "- Do not add HTML or comments.",
        };
        const tasks = translationChunks.map((chunk) => async () => {
            const prompt = chunk
                .map((c) => `<generatedtext id="${c.id}">${c.originalText}</generatedtext>`)
                .join("\n");
            const conversation = [
                systemMessage,
                { role: "user", content: `Translate the following to ${language}:\n\n${prompt}` },
            ];
            return rpc(
                "/html_editor/generate_text",
                {
                    prompt,
                    conversation_history: conversation,
                },
                { silent: true }
            );
        });

        // Limit concurrency to avoid
        // "Oops, it looks like our AI is unreachable!" error
        // when too many requests are sent in a short time.
        const concurrencyLimit = 5;
        const allResults = [];
        const executing = new Set();
        for (const task of tasks) {
            if (executing.size >= concurrencyLimit) {
                await Promise.race(executing);
            }
            const promise = task().finally(() => executing.delete(promise));
            executing.add(promise);
            allResults.push(promise);
        }
        return Promise.all(allResults);
    }

    /**
     * Parse translation responses and update DOM nodes in-place.
     * return the failed translation nodes count.
     *
     * @param {Map<string, Object} translationMap - Original Nodes mapped by their IDs
     * @param {Array} responses - Translated text responses
     * @return {Number} Count of failed translation nodes
     */
    applyTranslationsToDOM(translationMap, responses) {
        let numOfFailedTranslationNodes = 0;
        const parser = new DOMParser();
        for (const response of responses) {
            const doc = parser.parseFromString(response, "text/html");
            const generatedTexts = doc.querySelectorAll("generatedtext");
            for (const genText of generatedTexts) {
                const id = genText.getAttribute("id");
                const translated = genText.textContent || "";
                const node = translationMap.get(id);
                if (node && !translated.trim()) {
                    numOfFailedTranslationNodes++;
                    continue;
                }
                node.textContent = translated.trim();
                const parentEl = node.parentElement?.closest("[data-oe-translation-state]");
                if (parentEl) {
                    parentEl.dataset.oeTranslationState = "translated";
                }
            }
        }
        return numOfFailedTranslationNodes;
    }

    showNotification(message, title, type) {
        this.services.notification.add(message, {
            title: title,
            type,
            sticky: true,
        });
    }
}

registry
    .category("translation-plugins")
    .add(CustomizeTranslationTabPlugin.id, CustomizeTranslationTabPlugin);
