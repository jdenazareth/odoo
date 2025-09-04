import { Message } from "@mail/core/common/message_model";
import { fields } from "@mail/core/common/record";

import { patch } from "@web/core/utils/patch";
import { user } from "@web/core/user";

/** @type {import("models").Message} */
const messagePatch = {
    async setup() {
        super.setup(...arguments);
        this.chatbotStep = fields.One("ChatbotStep", { inverse: "message" });
        this.isLivechatUser = await user.hasGroup("im_livechat.im_livechat_group_user");
    },
    canReplyTo(thread) {
        return (
            super.canReplyTo(thread) &&
            (thread?.channel_type !== "livechat" || !thread.composerDisabled)
        );
    },
    isTranslatable(thread) {
        return (
            super.isTranslatable(thread) ||
            (this.store.hasMessageTranslationFeature &&
                thread?.channel_type === "livechat" &&
                thread?.self_member_id?.partner_id?.main_user_id?.share === false)
        );
    },
    canAddReaction(thread) {
        return super.canAddReaction(thread) &&
            (this.thread.livechat_end_dt ? this.isLivechatUser : true);
    },
};
patch(Message.prototype, messagePatch);
