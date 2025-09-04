import { toRaw, useComponent, useState } from "@odoo/owl";

import { _t } from "@web/core/l10n/translation";
import { download } from "@web/core/network/download";
import { registry } from "@web/core/registry";
import { discussComponentRegistry } from "./discuss_component_registry";
import { Deferred } from "@web/core/utils/concurrency";
import { useEmojiPicker } from "@web/core/emoji_picker/emoji_picker";
import { QuickReactionMenu } from "@mail/core/common/quick_reaction_menu";
import { isMobileOS } from "@web/core/browser/feature_detection";
import { Action, ACTION_TAGS, UseActions } from "./action";
import { useService } from "@web/core/utils/hooks";

const { DateTime } = luxon;

export const messageActionsRegistry = registry.category("mail.message/actions");

/** @typedef {import("@odoo/owl").Component} Component */

/** @typedef {import("@mail/core/common/action").ActionDefinition} ActionDefinition */

/**
 * @typedef {Object} MessageActionSpecificDefinition
 * @property {boolean|(comp: Component) => boolean} [condition=true]
 */

/**
 * @typedef {ActionDefinition & MessageActionSpecificDefinition} MessageActionDefinition
 */

/**
 * @param {string} id
 * @param {MessageActionDefinition} definition
 */
export function registerMessageAction(id, definition) {
    messageActionsRegistry.add(id, definition);
}

registerMessageAction("reaction", {
    component: QuickReactionMenu,
    componentProps: ({ owner }) => ({
        message: owner.props.message,
        action: messageActionsRegistry.get("reaction"),
        messageActive: owner.isActive,
    }),
    componentCondition: () => !isMobileOS(),
    condition: ({ owner }) => owner.props.message.canAddReaction(owner.props.thread),
    icon: "oi oi-smile-add",
    name: _t("Add a Reaction"),
    onSelected({ owner }) {
        return owner.reactionPicker.open({
            el: owner.root?.el?.querySelector(`[name="${this.id}"]`),
        });
    },
    setup: ({ owner }) =>
        (owner.reactionPicker = useEmojiPicker(undefined, {
            onSelect: (emoji) => {
                const reaction = owner.props.message.reactions.find(
                    ({ content, personas }) =>
                        content === emoji && owner.props.thread.effectiveSelf.in(personas)
                );
                if (!reaction) {
                    owner.props.message.react(emoji);
                }
            },
        })),
    sequence: 10,
});
registerMessageAction("reply-to", {
    condition: ({ owner }) => owner.props.message.canReplyTo(owner.props.thread),
    icon: "fa fa-reply",
    name: _t("Reply"),
    onSelected: ({ owner }) => {
        const message = toRaw(owner.props.message);
        const thread = toRaw(owner.props.thread);
        if (message.eq(thread.composer.replyToMessage)) {
            thread.composer.replyToMessage = undefined;
        } else {
            thread.composer.replyToMessage = message;
        }
    },
    sequence: ({ owner, store }) =>
        owner.props.thread?.eq(store.inbox) || owner.props.message.isSelfAuthored ? 55 : 20,
});
registerMessageAction("toggle-star", {
    condition: ({ owner }) => owner.props.message.canToggleStar,
    icon: ({ owner }) =>
        owner.props.message.starred ? "fa fa-star o-mail-Message-starred" : "fa fa-star-o",
    name: _t("Mark as Todo"),
    onSelected: ({ owner }) => owner.props.message.toggleStar(),
    sequence: 30,
});
registerMessageAction("mark-as-read", {
    condition: ({ owner, store }) => owner.props.thread?.eq(store.inbox),
    icon: "fa fa-check",
    name: _t("Mark as Read"),
    onSelected: ({ owner }) => owner.props.message.setDone(),
    sequence: 40,
});
registerMessageAction("reactions", {
    condition: ({ owner }) => owner.message.reactions.length,
    icon: "fa fa-smile-o",
    name: _t("View Reactions"),
    onSelected: ({ owner }) => owner.openReactionMenu(),
    sequence: 50,
});
registerMessageAction("unfollow", {
    condition: ({ owner }) => owner.props.message.canUnfollow(owner.props.thread),
    icon: "fa fa-user-times",
    name: _t("Unfollow"),
    onSelected: ({ owner }) => owner.props.message.unfollow(),
    sequence: 60,
});
registerMessageAction("edit", {
    condition: ({ owner }) => owner.props.message.editable,
    icon: "fa fa-pencil",
    name: _t("Edit"),
    onSelected: ({ owner }) => {
        owner.props.message.enterEditMode(owner.props.thread);
        owner.optionsDropdown?.close();
    },
    sequence: ({ owner }) => (owner.props.message.isSelfAuthored ? 20 : 55),
});
registerMessageAction("delete", {
    condition: ({ owner }) => owner.props.message.editable,
    icon: "fa fa-trash",
    name: _t("Delete"),
    onSelected: async ({ owner, store }) => {
        const message = toRaw(owner.message);
        const def = new Deferred();
        store.env.services.dialog.add(
            discussComponentRegistry.get("MessageConfirmDialog"),
            {
                message,
                prompt: _t("Are you sure you want to bid farewell to this message forever?"),
                onConfirm: () => {
                    def.resolve(true);
                    message.remove({
                        removeFromThread: owner.shouldHideFromMessageListOnDelete,
                    });
                },
            },
            { context: owner, onClose: () => def.resolve(false) }
        );
        return def;
    },
    sequence: 120,
    tags: ACTION_TAGS.DANGER,
});
registerMessageAction("download_files", {
    condition: ({ owner, store }) =>
        owner.message.attachment_ids.length > 1 && store.self.main_user_id?.share === false,
    icon: "fa fa-download",
    name: _t("Download Files"),
    onSelected: ({ owner }) =>
        download({
            data: {
                file_ids: owner.message.attachment_ids.map((rec) => rec.id),
                zip_name: `attachments_${DateTime.local().toFormat("HHmmddMMyyyy")}.zip`,
            },
            url: "/mail/attachment/zip",
        }),
    sequence: 55,
});
registerMessageAction("toggle-translation", {
    condition: ({ owner }) => owner.props.message.isTranslatable(owner.props.thread),
    icon: ({ owner }) =>
        `fa fa-language ${owner.state.showTranslation ? "o-mail-Message-translated" : ""}`,
    name: ({ owner }) => (owner.state.showTranslation ? _t("Revert") : _t("Translate")),
    onSelected: ({ owner }) => owner.onClickToggleTranslation(),
    sequence: 100,
});
registerMessageAction("copy-message", {
    condition: ({ owner }) => isMobileOS() && !owner.message.isBodyEmpty,
    onSelected: ({ owner }) => owner.message.copyMessageText(),
    name: _t("Copy to Clipboard"),
    icon: "fa fa-copy",
    sequence: 30,
});
registerMessageAction("copy-link", {
    condition: ({ owner }) =>
        owner.message.message_type &&
        owner.message.message_type !== "user_notification" &&
        owner.props.thread &&
        (!owner.props.thread.access_token || owner.props.thread.hasReadAccess),
    icon: "fa fa-link",
    name: _t("Copy Link"),
    onSelected: ({ owner }) => owner.message.copyLink(),
    sequence: 110,
});

class MessageAction extends Action {
    /** Condition to display this action. */
    get condition() {
        return messageActionsInternal.condition.call(this, this);
    }
}

export const messageActionsInternal = {
    condition() {
        if (!this.explicitDefinition.condition) {
            return true;
        }
        return typeof this.explicitDefinition.condition === "function"
            ? this.explicitDefinition.condition.call(this, this)
            : this.explicitDefinition.condition;
    },
    sequence() {
        typeof this.explicitDefinition.sequence === "function"
            ? this.explicitDefinition.sequence.call(this, this)
            : this.explicitDefinition.sequence;
    },
};

class UseMessageActions extends UseActions {
    ActionClass = MessageAction;
}

export function useMessageActions() {
    const component = useComponent();
    const transformedActions = messageActionsRegistry
        .getEntries()
        .map(([id, definition]) => new MessageAction(component, id, definition));
    for (const action of transformedActions) {
        action.setup();
    }
    const state = useState(
        new UseMessageActions(component, transformedActions, useService("mail.store"))
    );
    return state;
}
