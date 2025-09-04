import { threadActionsRegistry } from "@mail/core/common/thread_actions";
import { patch } from "@web/core/utils/patch";

patch(threadActionsRegistry.get("invite-people"), {
    condition({ owner }) {
        if (owner.thread?.channel_type === "livechat") {
            return super.condition(...arguments) && !owner.thread.livechat_end_dt;
        }
        return super.condition(...arguments);
    },
});

patch(threadActionsRegistry.get("notification-settings"), {
    condition({ owner }) {
        if (owner.thread?.channel_type === "livechat") {
            return super.condition(...arguments) && !owner.thread.livechat_end_dt;
        }
        return super.condition(...arguments);
    },
});

patch(threadActionsRegistry.get("camera-call"), {
    condition({ owner }) {
        if (owner.thread?.channel_type === "livechat") {
            return super.condition(...arguments) && !owner.thread.livechat_end_dt;
        }
        return super.condition(...arguments);
    },
});

patch(threadActionsRegistry.get("call"), {
    condition({ owner }) {
        if (owner.thread?.channel_type === "livechat") {
            return super.condition(...arguments) && !owner.thread.livechat_end_dt;
        }
        return super.condition(...arguments);
    },
});
