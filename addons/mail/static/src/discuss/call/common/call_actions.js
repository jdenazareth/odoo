import { Action, ACTION_TAGS, UseActions } from "@mail/core/common/action";
import { useComponent, useState } from "@odoo/owl";
import { isBrowserSafari, isMobileOS } from "@web/core/browser/feature_detection";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";

export const callActionsRegistry = registry.category("discuss.call/actions");

/** @typedef {import("@mail/core/common/action").ActionDefinition} ActionDefinition */

/**
 * @typedef {Object} CallActionSpecificDefinition
 * @property {boolean} [isTracked]
 */

/**
 * @typedef {ActionDefinition & CallActionSpecificDefinition} CallActionDefinition
 */

/**
 * @param {string} id
 * @param {ThreadActionDefinition} definition
 */
export function registerCallAction(id, definition) {
    callActionsRegistry.add(id, definition);
}

registerCallAction("mute", {
    condition: (component) => component.thread?.eq(component.rtc?.channel),
    name: (component) => (component.rtc.selfSession.isMute ? _t("Unmute") : _t("Mute")),
    isActive: (component) => component.rtc.selfSession?.isMute,
    isTracked: true,
    icon() {
        if (this.isActive) {
            return "fa fa-microphone-slash";
        }
        return "fa fa-microphone";
    },
    activeClass: "o-danger",
    hotkey: "shift+m",
    onSelected: (component) => component.rtc.toggleMicrophone(),
    sequence: 10,
    sequenceGroup: 100,
    tags() {
        if (this.isActive) {
            return ACTION_TAGS.DANGER;
        }
    },
});
registerCallAction("deafen", {
    condition: (component) => component.thread?.eq(component.rtc?.channel),
    name: (component) => (component.rtc.selfSession.is_deaf ? _t("Undeafen") : _t("Deafen")),
    isActive: (component) => component.rtc.selfSession?.is_deaf,
    isTracked: true,
    icon() {
        if (this.isActive) {
            return "fa fa-deaf";
        }
        return "fa fa-headphones";
    },
    activeClass: "o-danger",
    hotkey: "shift+d",
    onSelected: (component) => component.rtc.toggleDeafen(),
    sequence: 20,
    sequenceGroup: 100,
    tags() {
        if (this.isActive) {
            return ACTION_TAGS.DANGER;
        }
    },
});
registerCallAction("camera-on", {
    condition: (component) => component.thread?.eq(component.rtc?.channel),
    disabledCondition: (component) => component.rtc?.isRemote,
    name: (component) => {
        if (component.rtc?.isRemote) {
            return _t("Camera is unavailable outside the call tab.");
        }
        return component.rtc.selfSession.is_camera_on ? _t("Stop camera") : _t("Turn camera on");
    },
    isActive: (component) => component.rtc.selfSession?.is_camera_on,
    isTracked: true,
    icon: "fa fa-video-camera",
    activeClass: "o-success",
    onSelected: (component) => component.rtc.toggleVideo("camera", { env: component.env }),
    sequence: 30,
    sequenceGroup: 100,
    tags() {
        if (this.isActive) {
            return ACTION_TAGS.SUCCESS;
        }
    },
});
registerCallAction("switch-camera", {
    condition: (component) =>
        component.thread?.eq(component.rtc?.channel) &&
        isMobileOS() &&
        component.rtc.selfSession?.is_camera_on,
    name: _t("Switch Camera"),
    isActive: () => false,
    icon: "fa fa-refresh",
    onSelected: (component) => component.rtc.toggleCameraFacingMode(),
    sequence: 40,
    sequenceGroup: 100,
});
registerCallAction("raise-hand", {
    condition: (component) => component.thread?.eq(component.rtc?.channel),
    name: (component) =>
        component.rtc.selfSession.raisingHand ? _t("Lower Hand") : _t("Raise Hand"),
    isActive: (component) => component.rtc.selfSession?.raisingHand,
    isTracked: true,
    icon: "fa fa-hand-paper-o",
    onSelected: (component) => component.rtc.raiseHand(!component.rtc.selfSession.raisingHand),
    sequence: 50,
    sequenceGroup: 200,
});
registerCallAction("share-screen", {
    condition: (component) => component.thread?.eq(component.rtc?.channel) && !isMobileOS(),
    disabledCondition: (component) => component.rtc?.isRemote,
    name: (component) => {
        if (component.rtc?.isRemote) {
            return _t("Screen sharing is unavailable outside the call tab.");
        }
        return component.rtc.selfSession.is_screen_sharing_on
            ? _t("Stop Sharing Screen")
            : _t("Share Screen");
    },
    isTracked: true,
    isActive: (component) => component.rtc.selfSession?.is_screen_sharing_on,
    icon: "fa fa-desktop",
    activeClass: "o-success",
    onSelected: (component) => component.rtc.toggleVideo("screen", { env: component.env }),
    sequence: 40,
    sequenceGroup: 200,
    tags() {
        if (this.isActive) {
            return ACTION_TAGS.SUCCESS;
        }
    },
});
registerCallAction("auto-focus", {
    condition: (component) => component.thread?.eq(component.rtc?.channel),
    name: (component) =>
        component.store.settings.useCallAutoFocus
            ? _t("Disable speaker autofocus")
            : _t("Autofocus speaker"),
    isActive: (component) => component.store?.settings?.useCallAutoFocus,
    icon() {
        if (this.isActive) {
            return "fa fa-eye";
        }
        return "fa fa-eye-slash";
    },
    onSelected: (component) => {
        component.store.settings.useCallAutoFocus = !component.store.settings.useCallAutoFocus;
    },
    sequence: 50,
    sequenceGroup: 200,
});
registerCallAction("blur-background", {
    condition: (component) =>
        !isBrowserSafari() &&
        component.thread?.eq(component.rtc?.channel) &&
        component.rtc?.selfSession?.is_camera_on &&
        component.rtc?.isHost,
    name: (component) =>
        component.store.settings.useBlur ? _t("Remove Blur") : _t("Blur Background"),
    isActive: (component) => component.store?.settings?.useBlur,
    icon: "fa fa-photo",
    onSelected: (component) => {
        component.store.settings.useBlur = !component.store.settings.useBlur;
    },
    sequence: 60,
    sequenceGroup: 200,
});
registerCallAction("fullscreen", {
    condition: (component) => component.thread?.eq(component.rtc?.channel),
    name: (component) =>
        component.rtc.state.isFullscreen ? _t("Exit Fullscreen") : _t("Fullscreen"),
    isActive: (component) => component.rtc.state.isFullscreen,
    icon() {
        if (this.isActive) {
            return "fa fa-compress";
        }
        return "fa fa-expand";
    },
    onSelected: (component) => {
        if (component.rtc.state.isFullscreen) {
            component.rtc.exitFullscreen();
        } else {
            component.rtc.closePip();
            component.rtc.enterFullscreen();
        }
    },
    sequence: 80,
    tags: ACTION_TAGS.CALL_LAYOUT,
});
registerCallAction("picture-in-picture", {
    condition: (component) =>
        component.thread?.eq(component.rtc?.channel) &&
        component.env?.services["discuss.pip_service"] &&
        !component.env?.isSmall,
    disabledCondition: (component) => component.rtc?.isRemote,
    name: (component) => {
        if (component.rtc?.state.isPipMode) {
            return _t("Exit Picture in Picture");
        } else {
            return _t("Picture in Picture");
        }
    },
    isActive: (component) => component.rtc?.state.isPipMode,
    icon: "oi oi-launch",
    onSelected: (component) => {
        const isPipMode = component.rtc?.state.isPipMode;
        if (isPipMode) {
            component.rtc.closePip();
        } else {
            component.rtc.openPip({ context: component });
        }
    },
    sequence: 70,
    tags: ACTION_TAGS.CALL_LAYOUT,
});
registerCallAction("accept-with-camera", {
    condition: (component) =>
        !component.thread?.eq(component.rtc?.channel) &&
        component.thread?.self_member_id?.rtc_inviting_session_id?.is_camera_on,
    disabledCondition: (component) => component.rtc?.state.hasPendingRequest,
    name: _t("Accept with camera"),
    icon: "fa fa-video-camera",
    onSelected: (component, ev) => component.onClickToggleAudioCall(ev, { camera: true }),
    sequence: 100,
    sequenceGroup: 300,
    tags: [ACTION_TAGS.THREAD_CALL, ACTION_TAGS.CALL_JOIN_LEAVE, ACTION_TAGS.SUCCESS],
});
registerCallAction("reject", {
    condition: (component) =>
        component.thread?.useCameraByDefault !== null &&
        component.thread?.self_member_id?.rtc_inviting_session_id,
    disabledCondition: (component) => component.rtc?.state.hasPendingRequest,
    icon: "oi oi-close",
    inlineName: 1,
    name: _t("Reject"),
    onSelected: (component, ev) => component.onClickRejectCall(ev),
    sequence: 110,
    tags: [ACTION_TAGS.THREAD_CALL, ACTION_TAGS.CALL_JOIN_LEAVE, ACTION_TAGS.DANGER],
});
registerCallAction("join-back", {
    btnClass: "text-nowrap",
    condition: (component) =>
        !component.thread?.eq(component.rtc?.channel) &&
        component.thread?.useCameraByDefault !== null,
    disabledCondition: (component) => component.rtc?.state.hasPendingRequest,
    icon: (component) =>
        component.thread.useCameraByDefault ? "fa fa-video-camera" : "fa fa-phone",
    inlineName: _t("Join"),
    name: (component) =>
        component.thread.useCameraByDefault ? _t("Join Video Call") : _t("Join Call"),
    onSelected: (component, ev) =>
        component.onClickToggleAudioCall(ev, { camera: component.thread.useCameraByDefault }),
    sequence: 120,
    sequenceGroup: 300,
    tags: [ACTION_TAGS.THREAD_CALL, ACTION_TAGS.CALL_JOIN_LEAVE, ACTION_TAGS.SUCCESS],
});
registerCallAction("reject-2", {
    condition: (component) =>
        !component.thread?.eq(component.rtc?.channel) &&
        component.thread?.useCameraByDefault === null &&
        component.thread?.self_member_id?.rtc_inviting_session_id,
    disabledCondition: (component) => component.rtc?.state.hasPendingRequest,
    icon: "oi oi-close",
    name: _t("Reject"),
    onSelected: (component, ev) => component.onClickRejectCall(ev),
    sequence: 130,
    sequenceGroup: 300,
    tags: [ACTION_TAGS.THREAD_CALL, ACTION_TAGS.CALL_JOIN_LEAVE, ACTION_TAGS.DANGER],
});
registerCallAction("join-with-camera", {
    btnClass: "text-nowrap",
    condition: (component) =>
        !component.thread?.eq(component.rtc?.channel) &&
        component.thread?.useCameraByDefault === null,
    disabledCondition: (component) => component.rtc?.state.hasPendingRequest,
    name: _t("Join Video Call"),
    icon: "fa fa-video-camera",
    onSelected: (component, ev) => component.onClickToggleAudioCall(ev, { camera: true }),
    sequence: 140,
    sequenceGroup: 300,
    tags: [ACTION_TAGS.THREAD_CALL, ACTION_TAGS.CALL_JOIN_LEAVE, ACTION_TAGS.SUCCESS],
});
registerCallAction("join", {
    condition: (component) =>
        !component.thread?.eq(component.rtc?.channel) &&
        component.thread?.useCameraByDefault === null,
    disabledCondition: (component) => component.rtc?.state.hasPendingRequest,
    name: _t("Join Call"),
    icon: "fa fa-phone",
    onSelected: (component, ev) => component.onClickToggleAudioCall(ev),
    sequence: 150,
    sequenceGroup: 300,
    tags: [ACTION_TAGS.THREAD_CALL, ACTION_TAGS.CALL_JOIN_LEAVE, ACTION_TAGS.SUCCESS],
});
registerCallAction("disconnect", {
    condition: (component) =>
        component.thread?.eq(component.rtc?.channel) &&
        !component.thread?.self_member_id?.rtc_inviting_session_id,
    disabledCondition: (component) => component.rtc?.state.hasPendingRequest,
    name: _t("Disconnect"),
    icon: "fa fa-phone",
    onSelected: (component, ev) => component.onClickToggleAudioCall(ev),
    sequence: 150,
    sequenceGroup: 300,
    tags: [ACTION_TAGS.THREAD_CALL, ACTION_TAGS.CALL_JOIN_LEAVE, ACTION_TAGS.DANGER],
});

export class CallAction extends Action {
    get condition() {
        return this.explicitDefinition.condition(this._component, this.id, this.explicitDefinition);
    }

    get isTracked() {
        return this.explicitDefinition.isTracked;
    }
}

class UseCallActions extends UseActions {
    ActionClass = CallAction;
}

export function useCallActions() {
    const component = useComponent();
    const transformedActions = callActionsRegistry
        .getEntries()
        .map(([id, action]) => new CallAction(component, id, action));
    return useState(new UseCallActions(component, transformedActions));
}
