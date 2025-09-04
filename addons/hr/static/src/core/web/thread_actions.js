import { registerThreadAction } from "@mail/core/common/thread_actions";
import { _t } from "@web/core/l10n/translation";

registerThreadAction("open-hr-profile", {
    condition: ({ owner }) =>
        owner.thread?.channel_type === "chat" &&
        owner.props.chatWindow?.isOpen &&
        owner.thread.correspondent?.partner_id?.employeeId &&
        !owner.isDiscussSidebarChannelActions,
    icon: "fa fa-fw fa-id-card",
    name: _t("Open Profile"),
    open: async ({ owner, store }) =>
        store.env.services.action.doAction({
            type: "ir.actions.act_window",
            res_id: owner.thread.correspondent.partner_id?.employeeId,
            res_model: "hr.employee.public",
            views: [[false, "form"]],
        }),
    async setup({ owner }) {
        let employeeId;
        if (
            owner.thread?.correspondent?.partner_id &&
            !owner.thread.correspondent.partner_id.employeeId
        ) {
            const employees = await this.store.env.services.orm.silent.searchRead(
                "hr.employee",
                [["user_partner_id", "=", owner.thread.correspondent.partner_id.id]],
                ["id"]
            );
            employeeId = employees[0]?.id;
            if (employeeId) {
                owner.thread.correspondent.partner_id.employeeId = employeeId;
            }
        }
    },
    sequence: 16,
});
