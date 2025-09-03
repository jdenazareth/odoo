# -*- coding: utf-8 -*-

from odoo.tests import tagged

from odoo.addons.project.tests.test_project_base import TestProjectCommon
from odoo.addons.test_mail.tests.test_mail_gateway import MAIL_TEMPLATE


@tagged('-at_install', 'post_install')
class TestTaskTracking(TestProjectCommon):

    def flush_tracking(self):
        """ Force the creation of tracking values. """
        self.env.flush_all()
        self.cr.precommit.run()

    def test_many2many_tracking(self):
        # Basic test
        # Assign new user
        self.cr.precommit.clear()
        self.task_1.user_ids += self.user_projectmanager
        self.flush_tracking()
        self.assertEqual(len(self.task_1.message_ids), 1,
            "Assigning a new user should log a message.")
        # No change
        self.task_1.user_ids += self.user_projectmanager
        self.flush_tracking()
        self.assertEqual(len(self.task_1.message_ids), 1,
            "Assigning an already assigned user should not log a message.")
        # Removing assigness
        self.task_1.user_ids = False
        self.flush_tracking()
        self.assertEqual(len(self.task_1.message_ids), 2,
            "Removing both assignees should only log one message.")

    def test_many2many_tracking_context(self):
        # Test that the many2many tracking does not throw an error when using
        #  default values for fields that exists both on tasks and on messages
        # Using an invalid value for this test
        self.task_1.with_context(default_parent_id=-1).user_ids += self.user_projectmanager

    def test_task_creation_from_mail(self):
        server = self.env['fetchmail.server'].create({
            'name': 'Test server',
            'user': 'test@example.com',
            'password': '',
        })
        task_id = self.env["mail.thread"].with_context(
            default_fetchmail_server_id=server.id
        ).message_process(
            server.object_id.model,
            MAIL_TEMPLATE.format(
                return_path="chell@gladys.portal",
                email_from="chell@gladys.portal",
                to="project+pigs@example.com",
                cc="",
                subject="In a cage",
                msg_id="<on.antibiotics@example.com>",
                extra="",
            ),
            save_original=server.original,
            strip_attachments=not server.attach,
        )
        task = self.env['project.task'].browse(task_id)
        self.assertEqual(task.name, "In a cage")
        self.assertEqual(task.project_id, self.project_pigs)
