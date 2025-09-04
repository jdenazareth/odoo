import { registerMessageAction } from "@mail/core/common/message_actions";
import { _t } from "@web/core/l10n/translation";

registerMessageAction("create-or-view-thread", {
    condition: ({ owner, store }) =>
        owner.message.thread?.eq(owner.props.thread) &&
        owner.message.thread.hasSubChannelFeature &&
        store.self.main_user_id?.share === false,
    icon: "fa fa-comments-o",
    onSelected: ({ owner }) => {
        if (owner.message.linkedSubChannel) {
            owner.message.linkedSubChannel.open({ focus: true });
        } else {
            owner.message.thread.createSubChannel({ initialMessage: owner.message });
        }
    },
    name: ({ owner }) => (owner.message.linkedSubChannel ? _t("View Thread") : _t("Create Thread")),
    sequence: 75,
});
