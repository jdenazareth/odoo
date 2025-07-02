import { registry } from "@web/core/registry";
import {
    CopyClipboardButtonField,
    copyClipboardButtonField,
} from "@web/views/fields/copy_clipboard/copy_clipboard_field";

export class EmailAliasCopyClipboardButtonField extends CopyClipboardButtonField {
    static template = "web.EmailAliasCopyClipboardButtonField";

    get copyButtonClassName() {
        return `o_btn_${this.type}_copy btn-${this.props.btnClass} p-0`;
    }
}

export const emailAliasCopyClipboardButtonField = {
    ...copyClipboardButtonField,
    component: EmailAliasCopyClipboardButtonField,
};

registry
    .category("fields")
    .add("EmailAliasCopyClipboardButtonField", emailAliasCopyClipboardButtonField);
