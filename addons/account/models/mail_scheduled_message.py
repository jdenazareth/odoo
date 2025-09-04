import json
from markupsafe import Markup

from odoo import api, fields, models, _

import logging

_logger = logging.getLogger(__name__)


class MailScheduledMessage(models.Model):
    _inherit = 'mail.scheduled.message'

    from_account_move_send = fields.Boolean(compute='_compute_from_account_move_send', store=True)

    # ------------------------------------------------------
    # Compute Methods
    # ------------------------------------------------------

    @api.depends('notification_parameters')
    def _compute_from_account_move_send(self):
        for scheduled_message in self:
            notification_parameters = json.loads(scheduled_message.notification_parameters or '{}')
            scheduled_message.from_account_move_send = notification_parameters.get('from_account_move_send')

    # ------------------------------------------------------
    # Actions
    # ------------------------------------------------------

    def _post_message(self, raise_exception=True):
        # OVERRIDE
        # To handle scheduled messages from account.move.send.wizard specifically
        account_scheduled_messages = self.filtered(lambda s: (
            s.model == 'account.move' and
            s.from_account_move_send and
            json.loads(s.notification_parameters or '{}').get('scheduled_send_payload')
        ))
        remained_scheduled_messages = self - account_scheduled_messages
        scheduled_send_payload_whitelist = self._account_get_scheduled_send_payload_whitelist()

        for scheduled_message in account_scheduled_messages:
            payload = json.loads(scheduled_message.notification_parameters or '{}').get('scheduled_send_payload')
            move_id = self.env['account.move'].browse(scheduled_message.res_id)

            sending_settings = {
                **{k: v for k, v in payload.items() if k in scheduled_send_payload_whitelist},
                'pdf_report': self.env['ir.actions.report'].browse(payload['pdf_report']),
                'mail_template': self.env['mail.template'].browse(payload['mail_template']),
            }
            if 'email' in payload['sending_methods']:
                payload_attachments_widget = payload.get('mail_attachments_widget', [])
                attachments_name_from_payload = [d.get('name') for d in payload_attachments_widget]
                manual_attachments_widget_data = [
                    {
                        'id': attachment.id,
                        'name': attachment.name,
                        'mimetype': attachment.mimetype,
                        'placeholder': False,
                        'manual': True,
                    }
                    for attachment in scheduled_message.attachment_ids
                    if attachment.name not in attachments_name_from_payload
                ]
                sending_settings = {
                    **sending_settings,
                    'mail_partner_ids': scheduled_message.partner_ids.ids,
                    'mail_subject': scheduled_message.subject,
                    'mail_body': scheduled_message.body,
                    'mail_attachments_widget': payload_attachments_widget + manual_attachments_widget_data,
                }

            # The generate and send invoice logic (including any EDI sending methods) with extra manual attachment if any
            attachments = self.env['account.move.send']._generate_and_send_invoices(
                move_id,
                payload.get('allow_fallback_pdf'),
                **sending_settings,
            )
            if attachments and scheduled_message.from_account_move_send and scheduled_message.is_note:
                body = scheduled_message.body
                if edi_methods := payload.get('extra_edis', []):
                    all_extra_edis = self.env['account.move.send']._get_all_extra_edis()
                    edi_labels = ", ".join(
                        all_extra_edis.get(extra_edi, {}).get('label')
                        for extra_edi in edi_methods
                        if extra_edi in all_extra_edis and 'label' in all_extra_edis[extra_edi]
                    )
                    body = Markup("<p>%s</p>") % (_(
                        'The request for %s is sent.',
                        Markup("<strong>{}</strong>").format(edi_labels),
                    ))
                if other_sending_methods := set(payload.get('sending_methods', [])) - {'email'}:
                    methods = dict(self.env['ir.model.fields'].get_field_selection('res.partner', 'invoice_sending_method'))
                    methods_labels = ", ".join(
                        methods.get(sending_method, '')
                        for sending_method in other_sending_methods
                        if sending_method in methods
                    )
                    body = Markup("<p>%s</p>") % (_(
                        'The %s method is sent.',
                        Markup("<strong>{}</strong>").format(methods_labels),
                    ))
                move_id._message_log(
                    subject=scheduled_message.subject,
                    body=body,
                )
            scheduled_message.unlink()

        if remained_scheduled_messages:
            super(MailScheduledMessage, remained_scheduled_messages)._post_message(raise_exception)

    # ------------------------------------------------------
    # Business Methods
    # ------------------------------------------------------

    @api.model
    def _account_get_scheduled_send_payload_whitelist(self):
        """ Account specific scheduled_send_payload parameters which are used when generating and sending invoices.
        """
        return {
            'allow_fallback_pdf',
            'author_partner_id',
            'author_user_id',
            'extra_edis',
            'invoice_edi_format',
            'mail_attachments_widget',
            'mail_body',
            'mail_lang',
            'mail_partner_ids',
            'mail_subject',
            'mail_template',
            'pdf_report',
            'sending_methods',
        }

    def _account_get_sending_method_and_edi_data(self):
        """ Used to prevent the user from scheduling invoice messages,
            if there are any already scheduled to send with EDI or sending methods other than 'email'
            :return: A dict with the following keys:
                - sending_methods: A set of invoice sending methods for which the message is already scheduled
                - extra_edis:      A set of invoice EDI methods for which the message is already scheduled
        """
        payloads = []
        sending_methods = set()
        extra_edis = set()

        for scheduled_message in self:
            if scheduled_send_payload := json.loads(scheduled_message.notification_parameters or '{}').get('scheduled_send_payload'):
                payloads.append(scheduled_send_payload)

        for payload in payloads:
            # Exclude 'email' as it is necessary to allow scheduling multiple emails at once
            sending_methods.update(sending_method for sending_method in payload.get('sending_methods', []) if sending_method != 'email')
            extra_edis.update(payload.get('extra_edis', []))

        return {
            'sending_methods': sending_methods,
            'extra_edis': extra_edis,
        }

    def account_log_cancellation(self):
        """ Post a log note on the move when the scheduled messages with "EDI or by Post" methods are cancelled by user.
        """
        moves = self.env['account.move'].browse(self.mapped('res_id'))
        for scheduled_message in self.with_prefetch(moves).filtered(lambda s: (
            s.model == 'account.move' and
            s.from_account_move_send and
            s.is_note
        )):
            move_id = self.env['account.move'].browse(scheduled_message.res_id)
            payload = json.loads(scheduled_message.notification_parameters or '{}').get('scheduled_send_payload')
            body = scheduled_message.body

            if edi_methods := payload.get('extra_edis', []):
                all_extra_edis = self.env['account.move.send']._get_all_extra_edis()
                edi_labels = ", ".join(
                    all_extra_edis.get(extra_edi, {}).get('label')
                    for extra_edi in edi_methods
                    if extra_edi in all_extra_edis and 'label' in all_extra_edis[extra_edi]
                )
                body = Markup("<p>%s</p>") % _(
                    'The scheduled request for %(edi)s is cancelled by %(user)s.',
                    edi=Markup("<strong>{}</strong>").format(edi_labels),
                    user=self.env.user.name,
                )
            if other_sending_methods := set(payload.get('sending_methods', [])) - {'email'}:
                methods = dict(self.env['ir.model.fields'].get_field_selection('res.partner', 'invoice_sending_method'))
                methods_labels = ", ".join(
                    methods.get(sending_method, '')
                    for sending_method in other_sending_methods
                    if sending_method in methods
                )
                body = Markup("<p>%s</p>") % _(
                    'The scheduled %(other)s method is cancelled by %(user)s.',
                    other=Markup("<strong>{}</strong>").format(methods_labels),
                    user=self.env.user.name,
                )

            move_id._message_log(
                author_id=scheduled_message.author_id.id,
                body=body,
            )
