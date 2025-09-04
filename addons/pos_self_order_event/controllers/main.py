# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo import http
from odoo.http import request


class SelfOrderEventController(http.Controller):

    @http.route('/pos-self-order/get_order_registrations', type='jsonrpc', auth='public')
    def get_order_registrations(self, order_id=None, event_ticket_id=None, **kwargs):
        if not order_id or not event_ticket_id:
            return False

        registrations = request.env['event.registration'].sudo().search([
            ('pos_order_id', '=', int(order_id)),
            ('event_ticket_id', '=', int(event_ticket_id)),
        ])
        if not registrations:
            return False

        event = registrations[0].event_id.sudo()
        registration_ids = registrations.ids
        tickets_hash = event._get_tickets_access_hash(registration_ids)

        return {
            "event_id": event.id,
            "registration_ids": registration_ids,
            "tickets_hash": tickets_hash,
        }
