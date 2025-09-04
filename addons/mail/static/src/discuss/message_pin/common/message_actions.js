import { _t } from "@web/core/l10n/translation";
import { registerMessageAction } from "@mail/core/common/message_actions";

registerMessageAction("pin", {
    condition: ({ owner, store }) =>
        store.self_partner && owner.props.thread?.model === "discuss.channel",
    icon: "fa fa-thumb-tack",
    name: ({ owner }) => (owner.props.message.pinned_at ? _t("Unpin") : _t("Pin")),
    onSelected: ({ owner }) => owner.props.message.pin(),
    sequence: 65,
});
