import { Component, useState, useEffect } from "@odoo/owl";
import { registry } from "@web/core/registry";
import { standardFieldProps } from "@web/views/fields/standard_field_props";
import { standardWidgetProps } from "@web/views/widgets/standard_widget_props";
import {Many2ManyTagsAvatarUserField} from "@mail/views/web/fields/many2many_avatar_user_field/many2many_avatar_user_field";
import { Field} from "@web/views/fields/field";


export class ProjectRoleLoadMoreWidget extends Component {
    static template = "ProjectRoleLoadMoreWidget";
    static props = {
        ...standardFieldProps,
    };
    static components = {
        Many2ManyTagsAvatarUserField,
        Field
    };

    setup() {
        this.state = useState({
            allRoleItems: [],
        });

        useEffect(
            () => {
                this.loadInitialData();
            },
            () => this.getLoadTemplatesDeps()
        );
    }

    getLoadTemplatesDeps() {
        return [this?.props?.record?.data?.role_to_users_ids?.records];
    }

    loadInitialData() {
        const allData = this.props.record.data.role_to_users_ids.records || [];
        this.state.allRoleItems = [...allData];
    }

}

registry.category("fields").add("project_role_load_more", {
    component: ProjectRoleLoadMoreWidget,
});
