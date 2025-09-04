import { threadActionsInternal } from "@mail/core/common/thread_actions";

import { patch } from "@web/core/utils/patch";

patch(threadActionsInternal, {
    condition(action) {
        if (
            action.id === "create-lead" &&
            action.owner.thread?.channel_type === "livechat" &&
            action.store.has_access_create_lead &&
            !action.owner.isDiscussSidebarChannelActions
        ) {
            return true;
        }
        return super.condition(...arguments);
    },
});
