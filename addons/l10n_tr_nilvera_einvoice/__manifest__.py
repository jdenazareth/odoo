{
    'name': 'Türkiye - Nilvera E-Invoice',
    'version': '1.0',
    'category': 'Accounting/Accounting',
    'description': """
For sending and receiving electronic invoices to Nilvera.
    """,
    'depends': ['l10n_tr_nilvera', 'account_edi_ubl_cii'],
    'data': [
        'data/cron.xml',
<<<<<<< 308e75bd5c03da4c0ba1e45731515b75cdd22bf0
||||||| 79b07d61c59bbf8605728de25055113f72950828
        'data/ubl_tr_templates.xml',
=======
        'data/ubl_tr_templates.xml',
        'data/res_partner_category_data.xml',
>>>>>>> 63d8124c9aaf0bdb6e592936d30272aa76ef1cb3
        'views/account_move_views.xml',
    ],
    'auto_install': ['l10n_tr_nilvera'],
    'author': 'Odoo S.A.',
    'license': 'LGPL-3',
}
