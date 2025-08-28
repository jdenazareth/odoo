import { Action, UseActions } from "@mail/core/common/action";
import { useComponent, useState } from "@odoo/owl";
import { isBrowserSafari, isMobileOS } from "@web/core/browser/feature_detection";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";

export const callActionsRegistry = registry.category("discuss.call/actions");

export const layoutCallActionIds = ["picture-in-picture", "fullscreen"];

callActionsRegistry
    .add("mute", {
        condition: (component) => component.rtc,
        name: (component) => (component.rtc.selfSession.isMute ? _t("Unmute") : _t("Mute")),
        isActive: (component) => component.rtc.selfSession?.isMute,
        isTracked: true,
        icon() {
            if (this.isActive) {
                return "fa fa-microphone-slash";
            }
            return "fa fa-microphone";
        },
        iconLarge() {
            if (this.isActive) {
                return "fa fa-lg fa-microphone-slash";
            }
            return "fa fa-lg fa-microphone";
        },
        activeClass: "o-danger",
        hotkey: "shift+m",
        onSelected: (component) => component.rtc.toggleMicrophone(),
        sequence: 10,
    })
    .add("deafen", {
        condition: (component) => component.rtc,
        name: (component) => (component.rtc.selfSession.is_deaf ? _t("Undeafen") : _t("Deafen")),
        isActive: (component) => component.rtc.selfSession?.is_deaf,
        isTracked: true,
        icon() {
            if (this.isActive) {
                return "fa fa-deaf";
            }
            return "fa fa-headphones";
        },
        iconLarge() {
            if (this.isActive) {
                return "fa fa-lg fa-deaf";
            }
            return "fa fa-lg fa-headphones";
        },
        activeClass: "o-danger",
        hotkey: "shift+d",
        onSelected: (component) => component.rtc.toggleDeafen(),
        sequence: 20,
    })
    .add("camera-on", {
        condition: (component) => component.rtc,
        disabledCondition: (component) => component.rtc?.isRemote,
        name: (component) => {
            if (component.rtc?.isRemote) {
                return _t("Camera is unavailable outside the call tab.");
            }
            return component.rtc.selfSession.is_camera_on
                ? _t("Stop camera")
                : _t("Turn camera on");
        },
        isActive: (component) => component.rtc.selfSession?.is_camera_on,
        isTracked: true,
        icon: "fa fa-video-camera",
        iconLarge: "fa fa-lg fa-video-camera",
        activeClass: "o-success",
        onSelected: (component) => component.rtc.toggleVideo("camera", { env: component.env }),
        sequence: 30,
    })
    .add("switch-camera", {
        condition: (component) => isMobileOS() && component.rtc.selfSession?.is_camera_on,
        name: _t("Switch Camera"),
        isActive: () => false,
        icon: "fa fa-refresh",
        iconLarge: "fa fa-lg fa-refresh",
        onSelected: (component) => component.rtc.toggleCameraFacingMode(),
        sequence: 40,
    })
    .add("raise-hand", {
        condition: (component) => component.rtc,
        name: (component) =>
            component.rtc.selfSession.raisingHand ? _t("Lower Hand") : _t("Raise Hand"),
        isActive: (component) => component.rtc.selfSession?.raisingHand,
        isTracked: true,
        icon: "fa fa-hand-paper-o",
        iconLarge: "fa fa-lg fa-hand-paper-o",
        onSelected: (component) => component.rtc.raiseHand(!component.rtc.selfSession.raisingHand),
        sequence: 50,
    })
    .add("share-screen", {
        condition: (component) => component.rtc && !isMobileOS(),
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
        iconLarge: "fa fa-lg fa-desktop",
        activeClass: "o-success",
        onSelected: (component) => component.rtc.toggleVideo("screen", { env: component.env }),
        sequence: 40,
    })
    .add("auto-focus", {
        condition: (component) => component.rtc,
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
        iconLarge() {
            if (this.isActive) {
                return "fa fa-lg fa-eye";
            }
            return "fa fa-lg fa-eye-slash";
        },
        onSelected: (component) => {
            component.store.settings.useCallAutoFocus = !component.store.settings.useCallAutoFocus;
        },
        sequence: 50,
    })
    .add("blur-background", {
        condition: (component) =>
            !isBrowserSafari() &&
            component.rtc &&
            component.rtc.selfSession?.is_camera_on &&
            component.rtc?.isHost,
        name: (component) =>
            component.store.settings.useBlur ? _t("Remove Blur") : _t("Blur Background"),
        isActive: (component) => component.store?.settings?.useBlur,
        icon: "fa fa-photo",
        iconLarge: "fa fa-lg fa-photo",
        onSelected: (component) => {
            component.store.settings.useBlur = !component.store.settings.useBlur;
        },
        sequence: 60,
    })
    .add("fullscreen", {
        condition: (component) => Boolean(component.rtc),
        name: (component) =>
            component.rtc.state.isFullscreen ? _t("Exit Fullscreen") : _t("Fullscreen"),
        isActive: (component) => component.rtc.state.isFullscreen,
        icon() {
            if (this.isActive) {
                return "fa fa-compress";
            }
            return "fa fa-expand";
        },
        iconLarge() {
            if (this.isActive) {
                return "fa fa-lg fa-compress";
            }
            return "fa fa-lg fa-expand";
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
    })
    .add("picture-in-picture", {
        condition: (component) =>
            component.env?.services["discuss.pip_service"] &&
            component.rtc &&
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
        iconLarge: "oi fa-lg oi-launch",
        onSelected: (component) => {
            const isPipMode = component.rtc?.state.isPipMode;
            if (isPipMode) {
                component.rtc.closePip();
            } else {
                component.rtc.openPip({ context: component });
            }
        },
        sequence: 70,
    });

export class CallAction extends Action {
    get activeClass() {
        return this.explicitDefinition.activeClass;
    }

    get condition() {
        return this.explicitDefinition.condition(this._component, this.id, this.explicitDefinition);
    }

    get isTracked() {
        return this.explicitDefinition.isTracked;
    }
}

class UseCallActions extends UseActions {
    get actions() {
        return this.transformedActions
            .filter((action) => action.condition)
            .sort((a1, a2) => a1.sequence - a2.sequence);
    }
}

export function useCallActions() {
    const component = useComponent();
    const transformedActions = callActionsRegistry
        .getEntries()
        .map(([id, action]) => new CallAction(component, id, action));
    return useState(new UseCallActions(component, transformedActions));
}
