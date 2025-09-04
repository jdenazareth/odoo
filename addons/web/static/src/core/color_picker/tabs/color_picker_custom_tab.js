import { Component } from "@odoo/owl";
import { CustomColorPicker } from "../custom_color_picker/custom_color_picker";

export class ColorPickerCustomTab extends Component {
    static template = "web.ColorPickerCustomTab";
    static components = { CustomColorPicker };
    static props = {
        parent: Object,
    };
}
