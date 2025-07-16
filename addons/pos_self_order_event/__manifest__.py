# Part of Odoo. See LICENSE file for full copyright and licensing details.

{
    'name': "POS Self Order - Event",
    'category': "Technical",
    'version': "1.0",
    'summary': 'Link module between PoS Self Order and Event',
    'depends': ['pos_self_order', 'pos_event'],
    'installable': True,
    'auto_install': True,
    'assets': {
        'pos_self_order.assets': [
            'pos_self_order_event/static/src/**/*',
        ],
    },
    'author': 'Odoo S.A.',
    'license': 'LGPL-3',
}
