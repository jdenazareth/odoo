import { Action, ACTION_TAGS, UseActions } from "@mail/core/common/action";
import { useComponent, useState } from "@odoo/owl";
import { isBrowserSafari, isMobileOS } from "@web/core/browser/feature_detection";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";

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
 * @param {CallActionDefinition} definition
 */
export function registerCallAction(id, definition) {
    callActionsRegistry.add(id, definition);
}

registerCallAction("mute", {
    condition: ({ owner, store }) => owner.thread?.eq(store.rtc?.channel),
    name: ({ store }) => (store.rtc.selfSession.isMute ? _t("Unmute") : _t("Mute")),
    isActive: ({ store }) => store.rtc.selfSession?.isMute,
    isTracked: true,
    icon: (action) => (action.isActive ? "fa fa-microphone-slash" : "fa fa-microphone"),
    activeClass: "o-danger",
    hotkey: "shift+m",
    onSelected: ({ store }) => store.rtc.toggleMicrophone(),
    sequence: 10,
    sequenceGroup: 100,
    tags: (action) => (action.isActive ? ACTION_TAGS.DANGER : undefined),
});
registerCallAction("deafen", {
    condition: ({ owner, store }) => owner.thread?.eq(store.rtc?.channel),
    name: ({ store }) => (store.rtc.selfSession.is_deaf ? _t("Undeafen") : _t("Deafen")),
    isActive: ({ store }) => store.rtc.selfSession?.is_deaf,
    isTracked: true,
    icon: (action) => (action.isActive ? "fa fa-deaf" : "fa fa-headphones"),
    activeClass: "o-danger",
    hotkey: "shift+d",
    onSelected: ({ store }) => store.rtc.toggleDeafen(),
    sequence: 20,
    sequenceGroup: 100,
    tags: (action) => (action.isActive ? ACTION_TAGS.DANGER : undefined),
});
registerCallAction("camera-on", {
    condition: ({ owner, store }) => owner.thread?.eq(store.rtc?.channel),
    disabledCondition: ({ store }) => store.rtc?.isRemote,
    name: ({ store }) =>
        store.rtc?.isRemote
            ? _t("Camera is unavailable outside the call tab.")
            : store.rtc.selfSession.is_camera_on
            ? _t("Stop camera")
            : _t("Turn camera on"),
    isActive: ({ store }) => store.rtc.selfSession?.is_camera_on,
    isTracked: true,
    icon: "fa fa-video-camera",
    activeClass: "o-success",
    onSelected: ({ owner, store }) => store.rtc.toggleVideo("camera", { env: owner.env }),
    sequence: 30,
    sequenceGroup: 100,
    tags: (action) => (action.isActive ? ACTION_TAGS.SUCCESS : undefined),
});
registerCallAction("switch-camera", {
    condition: ({ owner, store }) =>
        owner.thread?.eq(store.rtc?.channel) && isMobileOS() && store.rtc.selfSession?.is_camera_on,
    name: _t("Switch Camera"),
    isActive: false,
    icon: "fa fa-refresh",
    onSelected: ({ store }) => store.rtc.toggleCameraFacingMode(),
    sequence: 40,
    sequenceGroup: 100,
});
registerCallAction("raise-hand", {
    condition: ({ owner, store }) => owner.thread?.eq(store.rtc?.channel),
    name: ({ store }) => (store.rtc.selfSession.raisingHand ? _t("Lower Hand") : _t("Raise Hand")),
    isActive: ({ store }) => store.rtc.selfSession?.raisingHand,
    isTracked: true,
    icon: "fa fa-hand-paper-o",
    onSelected: ({ store }) => store.rtc.raiseHand(!store.rtc.selfSession.raisingHand),
    sequence: 50,
    sequenceGroup: 200,
});
registerCallAction("share-screen", {
    condition: ({ owner, store }) => owner.thread?.eq(store.rtc?.channel) && !isMobileOS(),
    disabledCondition: ({ store }) => store.rtc?.isRemote,
    name: ({ store }) =>
        store.rtc?.isRemote
            ? _t("Screen sharing is unavailable outside the call tab.")
            : store.rtc.selfSession.is_screen_sharing_on
            ? _t("Stop Sharing Screen")
            : _t("Share Screen"),
    isTracked: true,
    isActive: ({ store }) => store.rtc.selfSession?.is_screen_sharing_on,
    icon: "fa fa-desktop",
    activeClass: "o-success",
    onSelected: ({ owner, store }) => store.rtc.toggleVideo("screen", { env: owner.env }),
    sequence: 40,
    sequenceGroup: 200,
    tags: (action) => (action.isActive ? ACTION_TAGS.SUCCESS : undefined),
});
registerCallAction("auto-focus", {
    condition: ({ owner, store }) => owner.thread?.eq(store.rtc?.channel),
    name: ({ store }) =>
        store.settings.useCallAutoFocus ? _t("Disable speaker autofocus") : _t("Autofocus speaker"),
    isActive: ({ store }) => store.settings?.useCallAutoFocus,
    icon: (action) => (action.isActive ? "fa fa-eye" : "fa fa-eye-slash"),
    onSelected: ({ store }) => (store.settings.useCallAutoFocus = !store.settings.useCallAutoFocus),
    sequence: 50,
    sequenceGroup: 200,
});
registerCallAction("blur-background", {
    condition: ({ owner, store }) =>
        !isBrowserSafari() &&
        owner.thread?.eq(store.rtc?.channel) &&
        store.rtc?.selfSession?.is_camera_on &&
        store.rtc?.isHost,
    name: ({ store }) => (store.settings.useBlur ? _t("Remove Blur") : _t("Blur Background")),
    isActive: ({ store }) => store?.settings?.useBlur,
    icon: "fa fa-photo",
    onSelected: ({ store }) => (store.settings.useBlur = !store.settings.useBlur),
    sequence: 60,
    sequenceGroup: 200,
});
registerCallAction("fullscreen", {
    condition: ({ owner, store }) => owner.thread?.eq(store.rtc?.channel),
    name: ({ store }) => (store.rtc.state.isFullscreen ? _t("Exit Fullscreen") : _t("Fullscreen")),
    isActive: ({ store }) => store.rtc.state.isFullscreen,
    icon: (action) => (action.isActive ? "fa fa-compress" : "fa fa-expand"),
    onSelected: ({ store }) => {
        if (store.rtc.state.isFullscreen) {
            store.rtc.exitFullscreen();
        } else {
            store.rtc.closePip();
            store.rtc.enterFullscreen();
        }
    },
    sequence: 80,
    tags: ACTION_TAGS.CALL_LAYOUT,
});
registerCallAction("picture-in-picture", {
    condition: ({ owner, store }) =>
        owner.thread?.eq(store.rtc?.channel) &&
        store.env.services["discuss.pip_service"] &&
        !store.env?.isSmall,
    disabledCondition: ({ store }) => store.rtc?.isRemote,
    name: ({ store }) =>
        store.rtc?.state.isPipMode ? _t("Exit Picture in Picture") : _t("Picture in Picture"),
    isActive: ({ store }) => store.rtc?.state.isPipMode,
    icon: "oi oi-launch",
    onSelected: ({ owner, store }) => {
        const isPipMode = store.rtc?.state.isPipMode;
        if (isPipMode) {
            store.rtc.closePip();
        } else {
            store.rtc.openPip({ context: owner });
        }
    },
    sequence: 70,
    tags: ACTION_TAGS.CALL_LAYOUT,
});
registerCallAction("accept-with-camera", {
    condition: ({ owner, store }) =>
        !owner.thread?.eq(store.rtc?.channel) &&
        owner.thread?.self_member_id?.rtc_inviting_session_id?.is_camera_on,
    disabledCondition: ({ store }) => store.rtc?.state.hasPendingRequest,
    name: _t("Accept with camera"),
    icon: "fa fa-video-camera",
    onSelected: ({ owner }, ev) => owner.onClickToggleAudioCall(ev, { camera: true }),
    sequence: 100,
    sequenceGroup: 300,
    tags: [ACTION_TAGS.THREAD_CALL, ACTION_TAGS.CALL_JOIN_LEAVE, ACTION_TAGS.SUCCESS],
});
registerCallAction("reject", {
    condition: ({ owner, store }) =>
        owner.thread?.useCameraByDefault !== null &&
        owner.thread?.self_member_id?.rtc_inviting_session_id,
    disabledCondition: ({ store }) => store.rtc?.state.hasPendingRequest,
    icon: "oi oi-close",
    inlineName: 1,
    name: _t("Reject"),
    onSelected: ({ owner }, ev) => owner.onClickRejectCall(ev),
    sequence: 110,
    tags: [ACTION_TAGS.THREAD_CALL, ACTION_TAGS.CALL_JOIN_LEAVE, ACTION_TAGS.DANGER],
});
registerCallAction("join-back", {
    btnClass: "text-nowrap",
    condition: ({ owner, store }) =>
        !owner.thread?.eq(store.rtc?.channel) && owner.thread?.useCameraByDefault !== null,
    disabledCondition: ({ store }) => store.rtc?.state.hasPendingRequest,
    icon: ({ owner }) => (owner.thread.useCameraByDefault ? "fa fa-video-camera" : "fa fa-phone"),
    inlineName: _t("Join"),
    name: ({ owner }) =>
        owner.thread.useCameraByDefault ? _t("Join Video Call") : _t("Join Call"),
    onSelected: ({ owner }, ev) =>
        owner.onClickToggleAudioCall(ev, { camera: owner.thread.useCameraByDefault }),
    sequence: 120,
    sequenceGroup: 300,
    tags: [ACTION_TAGS.THREAD_CALL, ACTION_TAGS.CALL_JOIN_LEAVE, ACTION_TAGS.SUCCESS],
});
registerCallAction("reject-2", {
    condition: ({ owner, store }) =>
        !owner.thread?.eq(store.rtc?.channel) &&
        owner.thread?.useCameraByDefault === null &&
        owner.thread?.self_member_id?.rtc_inviting_session_id,
    disabledCondition: ({ store }) => store.rtc?.state.hasPendingRequest,
    icon: "oi oi-close",
    name: _t("Reject"),
    onSelected: ({ owner }, ev) => owner.onClickRejectCall(ev),
    sequence: 130,
    sequenceGroup: 300,
    tags: [ACTION_TAGS.THREAD_CALL, ACTION_TAGS.CALL_JOIN_LEAVE, ACTION_TAGS.DANGER],
});
registerCallAction("join-with-camera", {
    btnClass: "text-nowrap",
    condition: ({ owner, store }) =>
        !owner.thread?.eq(store.rtc?.channel) && owner.thread?.useCameraByDefault === null,
    disabledCondition: ({ store }) => store.rtc?.state.hasPendingRequest,
    name: _t("Join Video Call"),
    icon: "fa fa-video-camera",
    onSelected: ({ owner }, ev) => owner.onClickToggleAudioCall(ev, { camera: true }),
    sequence: 140,
    sequenceGroup: 300,
    tags: [ACTION_TAGS.THREAD_CALL, ACTION_TAGS.CALL_JOIN_LEAVE, ACTION_TAGS.SUCCESS],
});
registerCallAction("join", {
    condition: ({ owner, store }) =>
        !owner.thread?.eq(store.rtc?.channel) && owner.thread?.useCameraByDefault === null,
    disabledCondition: ({ store }) => store.rtc?.state.hasPendingRequest,
    name: _t("Join Call"),
    icon: "fa fa-phone",
    onSelected: ({ owner }, ev) => owner.onClickToggleAudioCall(ev),
    sequence: 150,
    sequenceGroup: 300,
    tags: [ACTION_TAGS.THREAD_CALL, ACTION_TAGS.CALL_JOIN_LEAVE, ACTION_TAGS.SUCCESS],
});
registerCallAction("disconnect", {
    condition: ({ owner, store }) =>
        owner.thread?.eq(store.rtc?.channel) &&
        !owner.thread?.self_member_id?.rtc_inviting_session_id,
    disabledCondition: ({ store }) => store.rtc?.state.hasPendingRequest,
    name: _t("Disconnect"),
    icon: "fa fa-phone",
    onSelected: ({ owner }, ev) => owner.onClickToggleAudioCall(ev),
    sequence: 150,
    sequenceGroup: 300,
    tags: [ACTION_TAGS.THREAD_CALL, ACTION_TAGS.CALL_JOIN_LEAVE, ACTION_TAGS.DANGER],
});

export class CallAction extends Action {
    get condition() {
        return this.explicitDefinition.condition.call(this, this);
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
        .map(([id, definition]) => new CallAction(component, id, definition));
    return useState(new UseCallActions(component, transformedActions, useService("mail.store")));
}
