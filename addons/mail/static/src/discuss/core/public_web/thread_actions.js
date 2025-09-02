import { registerThreadAction } from "@mail/core/common/thread_actions";
import { SubChannelList } from "@mail/discuss/core/public_web/sub_channel_list";
import { useChildSubEnv } from "@odoo/owl";
import { _t } from "@web/core/l10n/translation";
import { usePopover } from "@web/core/popover/popover_hook";
import { useService } from "@web/core/utils/hooks";

registerThreadAction("leave", {
    condition: (component) =>
        (component.thread?.canLeave || component.thread?.canUnpin) && !component.isDiscussContent,
    danger: true,
    icon: "fa fa-fw fa-sign-out",
    iconLarge: "fa fa-fw fa-lg fa-sign-out",
    name: (component) =>
        component.thread.canLeave ? _t("Leave Channel") : _t("Unpin Conversation"),
    open: (component) =>
        component.thread.canLeave ? component.thread.leaveChannel() : component.thread.unpin(),
    partition: (component) => component.env.inChatWindow,
    sequence: 10,
    sequenceGroup: 40,
    setup(component) {
        component.ui = useService("ui");
    },
});
registerThreadAction("show-threads", {
    actionPanelComponent: SubChannelList,
    actionPanelComponentProps(component, action) {
        return { close: () => action.close() };
    },
    close(component, action) {
        action.popover?.close();
    },
    condition: (component) =>
        (component.thread?.hasSubChannelFeature ||
            component.thread?.parent_channel_id?.hasSubChannelFeature) &&
        !component.isDiscussSidebarChannelActions,
    icon: "fa fa-fw fa-comments-o",
    iconLarge: "fa fa-fw fa-lg fa-comments-o",
    name: _t("Threads"),
    setup(component) {
        if (!component.props.chatWindow) {
            this.popover = usePopover(SubChannelList, {
                onClose: () => this.close(),
                fixedPosition: true,
                popoverClass: this.panelOuterClass,
            });
        }
        useChildSubEnv({
            subChannelMenu: {
                open: () => this.open(),
            },
        });
    },
    open: (component, action) => {
        const thread = component.thread?.parent_channel_id || component.thread;
        action.popover?.open(component.root.el.querySelector(`[name="${action.id}"]`), { thread });
    },
    panelOuterClass: "bg-100 border border-secondary",
    sequence: (comp) => (comp.props.chatWindow ? 40 : 5),
    sequenceGroup: 10,
    toggle: true,
});
