import { ACTION_TAGS } from "@mail/core/common/action";
import { registerThreadAction } from "@mail/core/common/thread_actions";
import { CallSettings } from "@mail/discuss/call/common/call_settings";

import { _t } from "@web/core/l10n/translation";

registerThreadAction("call", {
    condition: ({ owner, store }) =>
        owner.thread?.allowCalls && !owner.thread?.eq(store.rtc.channel),
    icon: "fa fa-fw fa-phone",
    name: ({ owner }) =>
        owner.thread.rtc_session_ids.length > 0 ? _t("Join the Call") : _t("Start Call"),
    open: ({ owner, store }) => store.rtc.toggleCall(owner.thread),
    sequence: 10,
    sequenceQuick: 30,
    tags: [ACTION_TAGS.SUCCESS, ACTION_TAGS.THREAD_CALL],
});
registerThreadAction("camera-call", {
    condition: ({ owner, store }) =>
        owner.thread?.allowCalls && !owner.thread?.eq(store.rtc.channel),
    icon: "fa fa-fw fa-video-camera",
    name: ({ owner }) =>
        owner.thread.rtc_session_ids.length > 0
            ? _t("Join the Call with Camera")
            : _t("Start Video Call"),
    open: ({ owner, store }) => store.rtc.toggleCall(owner.thread, { camera: true }),
    sequence: 5,
    sequenceQuick: ({ owner }) => (owner.env.inDiscussApp ? 25 : 35),
    tags: [ACTION_TAGS.SUCCESS, ACTION_TAGS.THREAD_CALL],
});
registerThreadAction("call-settings", {
    actionPanelComponent: CallSettings,
    actionPanelComponentProps: () => ({ isCompact: true }),
    condition: ({ owner, store }) =>
        owner.thread?.allowCalls &&
        (owner.props.chatWindow?.isOpen || store.inPublicPage) &&
        !owner.isDiscussSidebarChannelActions,
    icon: "fa fa-fw fa-gear",
    name: _t("Call Settings"),
    sequence: 20,
    sequenceGroup: 30,
    toggle: true,
});
registerThreadAction("disconnect", {
    condition: ({ owner, store }) =>
        store.rtc.selfSession?.in(owner.thread?.rtc_session_ids) &&
        owner.isDiscussSidebarChannelActions,
    open: ({ owner, store }) => store.rtc.toggleCall(owner.thread),
    icon: "fa fa-fw fa-phone",
    name: _t("Disconnect"),
    sequence: 30,
    sequenceGroup: 10,
    tags: ACTION_TAGS.DANGER,
});
