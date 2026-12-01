{
    'name': 'Odoo TechLab Voice Assistant (Web Import)',
    'version': '20.0.1.0.0',
    'category': 'Productivity',
    'summary': 'Browser voice and read-only ERP queries',
    'license': 'LGPL-3',
    'depends': ['web'],
    'data': ['views/assistant.xml'],
    'assets': {'web.assets_backend': [
        'odoo_ai_assistant_web/static/src/query.js',
        'odoo_ai_assistant_web/static/src/assistant.js',
        'odoo_ai_assistant_web/static/src/assistant.xml',
    ]},
    'application': True,
    'installable': True,
}
