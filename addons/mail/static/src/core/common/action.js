import { isRecord, STORE_SYM } from "@mail/model/misc";
import { toRaw } from "@odoo/owl";
import { useService } from "@web/core/utils/hooks";
import { Reactive } from "@web/core/utils/reactive";

export const ACTION_TAGS = Object.freeze({
    DANGER: "DANGER",
    SUCCESS: "SUCCESS",
    CALL_JOIN_LEAVE: "CALL_JOIN_LEAVE",
    CALL_LAYOUT: "CALL_LAYOUT",
    THREAD_CALL: "THREAD_CALL",
});

/** @typedef {import("@odoo/owl").Component} Component */
/** @typedef {import("@mail/model/record").Record} Record */
/** @typedef {Component|Record} ActionOwner */

/**
 * @typedef {Object} ActionDefinition
 * @property {string|(action: Action) => string} [activeClass]
 * @property {Object|(action: Action) => Object} [btnAttrs]
 * @property {string|(action: Action) => string} [btnClass]
 * @property {Component} [component]
 * @property {boolean|(action: Action) => boolean} [componentCondition=true]
 * @property {(action: Action) => Component<Props, Env>} [componentProps]
 * @property {boolean|(action: Action) => boolean} [disabledCondition]
 * @property {boolean} [dropdown]
 * @property {string|(action: Action) => string} [dropdownMenuClass]
 * @property {string|(action: Action) => string} [dropdownPosition]
 * @property {string|(action: Action) => string} [dropdownTemplate]
 * @property {Object|(action: Action) => Object} [dropdownTemplateParams]
 * @property {string|(action: Action) => string} [hotkey]
 * @property {string|(action: Action) => string} [icon]
 * @property {boolean|(action: Action) => boolean} [inlineName=false]
 * @property {boolean|(action: Action) => boolean} [isActive]
 * @property {string|(action: Action) => string} [name]
 * @property {(action: Action, ev: Event) => void} [onSelected]
 * @property {number|(action: Action) => number} [sequence]
 * @property {boolean|(action: Action) => boolean} [sequenceGroup]
 * @property {boolean|(action: Action) => boolean} [sequenceQuick]
 * @property {() => void} [setup]
 * @property {string|string[]|(action: Action) => string|string[]} [tags]
 */

export class Action {
    /** @type {ActionDefinition}  User-defined explicit definition of this action */
    explicitDefinition;
    /** @type {ActionOwner} Entity that is using this action */
    owner;
    /** @type {string} Unique id of this action. */
    id;
    /** @type {import("models").Store} */
    store;

    /** param `store` is required for actions made with new Action() by hand in components and outside component.setup() */
    constructor(owner, id, explicitDefinition, store) {
        this.explicitDefinition = explicitDefinition;
        this.id = id;
        this.owner = owner;
        const rawOwner = toRaw(owner);
        this.store =
            store ?? rawOwner[STORE_SYM]
                ? owner
                : isRecord(owner)
                ? owner.store
                : useService("mail.store");
    }

    get activeClass() {
        return typeof this.explicitDefinition.activeClass === "function"
            ? this.explicitDefinition.activeClass.call(this, this)
            : this.explicitDefinition.activeClass;
    }

    get btnAttrs() {
        return typeof this.explicitDefinition.btnAttrs === "function"
            ? this.explicitDefinition.btnAttrs.call(this, this)
            : this.explicitDefinition.btnAttrs;
    }

    get btnClass() {
        return typeof this.explicitDefinition.btnClass === "function"
            ? this.explicitDefinition.btnClass.call(this, this)
            : this.explicitDefinition.btnClass;
    }

    /** When provided, this component is mounted for this action. UI/UX of action is fully managed by the component */
    get component() {
        return this.explicitDefinition.component;
    }

    /** When provided, action.component is conditionally picked based on this condition. When condition is false, the usual UI/UX of action from other explicit definitions is chosen */
    get componentCondition() {
        return typeof this.explicitDefinition.componentCondition === "function"
            ? this.explicitDefinition.componentCondition.call(this, this)
            : this.explicitDefinition.componentCondition ?? true;
    }

    /** Props to pass to the component of this action. */
    get componentProps() {
        return this.explicitDefinition.componentProps?.call(this, this);
    }

    /** Condition to disable the button of this action (but still display it). */
    get disabledCondition() {
        return this.explicitDefinition.disabledCondition?.call(this, this);
    }

    /** Determines whether this action opens a dropdown on selection. Value is shaped { template, menuClass } */
    get dropdown() {
        return this.explicitDefinition.dropdown;
    }

    /** When action is a dropdown @see dropdown, this determines an optional menu class for the dropdown, in addition to default dropdown menu classes */
    get dropdownMenuClass() {
        return typeof this.explicitDefinition.dropdownMenuClass === "function"
            ? this.explicitDefinition.dropdownMenuClass.call(this, this)
            : this.explicitDefinition.dropdownMenuClass;
    }

    /** When action is a dropdown @see dropdown, this determines the preferred position of the dropdown */
    get dropdownPosition() {
        return typeof this.explicitDefinition.dropdownPosition === "function"
            ? this.explicitDefinition.dropdownPosition.call(this, this)
            : this.explicitDefinition.dropdownPosition;
    }

    /** When action is a dropdown @see dropdown, this determines an optional template to use for the content slot */
    get dropdownTemplate() {
        return typeof this.explicitDefinition.dropdownTemplate === "function"
            ? this.explicitDefinition.dropdownTemplate.call(this, this)
            : this.explicitDefinition.dropdownTemplate;
    }

    /**
     * When action is a dropdown @see dropdown, this determines optional params to pass to template of the content slot of dropdown.
     * The params are provided to template in object `templateParams` with named parameters as given by explicit definition.
     * For example: `{ myParam1: 1 }` is retrieved in template with `templateParams.myParam1`.
     */
    get dropdownTemplateParams() {
        return typeof this.explicitDefinition.dropdownTemplateParams === "function"
            ? this.explicitDefinition.dropdownTemplateParams.call(this, this)
            : this.explicitDefinition.dropdownTemplateParams;
    }

    /** Determines whether this action has a keyboard hotkey to trigger the onSelected */
    get hotkey() {
        return typeof this.explicitDefinition.hotkey === "function"
            ? this.explicitDefinition.hotkey.call(this, this)
            : this.explicitDefinition.hotkey;
    }

    /**
     * Icon for the button this action.
     * - When a string, this is considered an icon as classname (.fa and .oi).
     * - When an object with property `template`, this is an icon rendered in template.
     *   Template params are provided in `params` and passed to template as a `t-set="templateParams"`
     */
    get icon() {
        return typeof this.explicitDefinition.icon === "function"
            ? this.explicitDefinition.icon.call(this, this)
            : this.explicitDefinition.icon;
    }

    /** If set, when action is used in inline, shows action name in addition to icon. */
    get inlineName() {
        return (
            (typeof this.explicitDefinition.inlineName === "function"
                ? this.explicitDefinition.inlineName.call(this, this)
                : this.explicitDefinition.inlineName) ?? false
        );
    }

    /** States whether this action is currently active. */
    get isActive() {
        return typeof this.explicitDefinition.isActive === "function"
            ? this.explicitDefinition.isActive.call(this, this)
            : this.explicitDefinition.isActive;
    }

    /** Name of this action, displayed to the user. */
    get name() {
        return typeof this.explicitDefinition.name === "function"
            ? this.explicitDefinition.name.call(this, this)
            : this.explicitDefinition.name;
    }

    /** Action to execute when this action is selected */
    onSelected(ev) {
        return this.explicitDefinition.onSelected?.call(this, this, ev);
    }

    /** Determines the order of this action (smaller first). */
    get sequence() {
        return typeof this.explicitDefinition.sequence === "function"
            ? this.explicitDefinition.sequence.call(this, this)
            : this.explicitDefinition.sequence;
    }

    get sequenceGroup() {
        return typeof this.explicitDefinition.sequenceGroup === "function"
            ? this.explicitDefinition.sequenceGroup(this)
            : this.explicitDefinition.sequenceGroup;
    }

    get sequenceQuick() {
        return typeof this.explicitDefinition.sequenceQuick === "function"
            ? this.explicitDefinition.sequenceQuick(this)
            : this.explicitDefinition.sequenceQuick;
    }

    /** setup is executed when the owner is being setup. */
    setup() {
        return this.explicitDefinition.setup?.call(this, this);
    }

    /** If set, list of tags of this action. */
    get tags() {
        const res =
            typeof this.explicitDefinition.tags === "function"
                ? this.explicitDefinition.tags.call(this, this)
                : this.explicitDefinition.tags;
        return Array.isArray(res) ? res : [res];
    }

    get tagClassNames() {
        return this.tags.map((tag) => `o-tag-${tag}`).join(" ");
    }
}

export class UseActions extends Reactive {
    ActionClass = Action;
    /** @type {Component} */
    component;
    /** @type {Map<string, Action>} */
    moreActions = new Map();
    /** @type {Action[]} */
    transformedActions;
    /** @type {import("models").Store} */
    store;

    constructor(component, transformedActions, store) {
        super();
        this.component = component;
        this.transformedActions = transformedActions;
        this.store = store;
    }

    /**
     * @typedef {Object} MoreActionSpecificDefinition
     * @property {Action[]|Array<Action[]>} actions
     */
    /** @typedef {ActionDefinition & MoreActionSpecificDefinition} MoreActionDefinition */
    /** @param {MoreActionDefinition} [data] */
    more(data = {}, id) {
        let moreAction = this.moreActions.get(id);
        if (moreAction) {
            moreAction.explicitDefinition.actions = data.actions;
        } else {
            moreAction = new this.ActionClass(
                this.component,
                `more-action:${id}`,
                {
                    ...data,
                    dropdown: 1,
                    icon: data?.icon ?? "oi oi-ellipsis-v",
                    isMoreAction: true,
                    sequence: data.sequence ?? 1000,
                },
                this.store
            );
            toRaw(this).moreActions.set(data.id, moreAction);
        }
        return moreAction;
    }

    get actions() {
        const actions = this.transformedActions
            .filter((action) => action.condition)
            .sort((a1, a2) => a1.sequence - a2.sequence);
        if (actions.length > 0) {
            actions.at(0).isFirst = true;
            actions.at(-1).isLast = true;
        }
        return actions;
    }

    get partition() {
        const actions = this.transformedActions.filter((action) => action.condition);
        const quick = actions
            .filter((a) => a.sequenceQuick)
            .sort((a1, a2) => a1.sequenceQuick - a2.sequenceQuick);
        const grouped = actions.filter((a) => a.sequenceGroup);
        const groups = {};
        for (const a of grouped) {
            if (!(a.sequenceGroup in groups)) {
                groups[a.sequenceGroup] = [];
            }
            groups[a.sequenceGroup].push(a);
        }
        const sortedGroups = Object.entries(groups).sort(
            ([groupId1], [groupId2]) => groupId1 - groupId2
        );
        for (const [, actions] of sortedGroups) {
            actions.sort((a1, a2) => a1.sequence - a2.sequence);
        }
        const group = sortedGroups.map(([groupId, actions]) => actions);
        const other = actions
            .filter((a) => !a.sequenceQuick && !a.sequenceGroup)
            .sort((a1, a2) => a1.sequence - a2.sequence);
        return { quick, group, other };
    }
}
