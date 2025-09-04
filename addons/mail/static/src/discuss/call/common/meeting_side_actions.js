import { ActionList } from "@mail/core/common/action_list";

import { Component, onWillRender, useSubEnv } from "@odoo/owl";

import { useService } from "@web/core/utils/hooks";

/** @typedef {"chat"|"invite"} MeetingPanel */

/**
 * @typedef {Object} Props
 * @property {import("@mail/core/common/thread_actions").UseThreadActions} threadActions
 * @extends {Component<Props, Env>}
 */
export class MeetingSideActions extends Component {
    static template = "mail.MeetingSideActions";
    static props = ["threadActions"];
    static components = { ActionList };

    setup() {
        this.store = useService("mail.store");
        useSubEnv({ inMeetingSideActions: true });
        onWillRender(() => {
            const quickThreadActionIds = ["invite-people", "meeting-chat"];
            const { quick, other, group } = this.props.threadActions.partition;
            const partitionedActions = {
                quick: quick.filter((action) => !quickThreadActionIds.includes(action.id)),
                other: other.filter((action) => !quickThreadActionIds.includes(action.id)),
                group: group
                    .map((group) =>
                        group.filter((action) => !quickThreadActionIds.includes(action.id))
                    )
                    .filter((g) => g.length > 0),
            };
            const actions = this.props.threadActions.actions.filter((action) =>
                quickThreadActionIds.includes(action.id)
            );
            actions.push(
                this.props.threadActions.more({
                    actions: [
                        partitionedActions.quick,
                        partitionedActions.other,
                        ...partitionedActions.group,
                    ],
                })
            );
            this.actions = actions;
        });
    }

    get thread() {
        return this.store.rtc.channel;
    }
}
