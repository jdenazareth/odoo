import { registerThreadAction } from "@mail/core/common/thread_actions";
import { _t } from "@web/core/l10n/translation";
import { ACTION_TAGS } from "../common/action";

registerThreadAction("leave", {
    condition: ({ owner }) =>
        (owner.thread?.canLeave || owner.thread?.canUnpin) && !owner.isDiscussContent,
    icon: "fa fa-fw fa-sign-out",
    name: ({ owner }) => (owner.thread.canLeave ? _t("Leave Channel") : _t("Unpin Conversation")),
    open: ({ owner }) =>
        owner.thread.canLeave ? owner.thread.leaveChannel() : owner.thread.unpin(),
    partition: ({ owner }) => owner.env.inChatWindow,
    sequence: 10,
    sequenceGroup: 40,
    tags: ACTION_TAGS.DANGER,
});
