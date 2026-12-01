# Odoo TechLab Voice Assistant — Odoo 20 web import

This data-only addon uses OWL 3 and existing Odoo ORM RPCs. No server Python, pip, Ollama, API key or model download is required. The language interpreter is rule-based, not an LLM. Voice recognition uses the browser Web Speech API; audio may be processed remotely by the browser provider. Use only test data when testing on public Runbot.

## Configuration and installation (Runbot)

1. Open an Odoo 20 Runbot database with administrator access. Install the standard Sales, Inventory, Purchase, Invoicing, Manufacturing or CRM apps needed for your tests.
2. Activate developer mode and ensure the technical module `base_import_module` is installed (Apps, remove Apps filter, search technical name). If Runbot disallows installing/importing modules, use a different test database.
3. Build the ZIP by downloading this branch, opening the `addons` directory and compressing only the `odoo_ai_assistant_web` folder. The ZIP must contain `odoo_ai_assistant_web/__manifest__.py` at that exact path, not a repository wrapper folder. Alternatively use the package script at the repository root.
4. Apps > Import Module > upload the ZIP > Import. If already imported, reimport using the update option if presented.
5. Refresh the browser (hard refresh if assets are cached), open **Voice Assistant** from the app menu. It is available to internal users.
6. Select English or Tamil. Click Speak, grant microphone permission, review the transcript, then click Ask. Typing works without microphone support. Chrome/Edge speech recognition availability depends on browser, network and policies.

## Try

- How many confirmed sales orders today?
- This month sales total
- Show open quotations
- Stock for Laptop
- Show overdue customer invoices
- Total overdue vendor bills
- How many manufacturing orders this week?
- இந்த மாதம் sales total எவ்வளவு?
- Laptop stock evlo irukku?

## Safety and limitations

Only predefined models, fields and query patterns are used by the UI. The existing Odoo ORM enforces access rights and record rules; the client is not a separate security boundary. No sudo, raw SQL, eval, writes or arbitrary model access. Results follow the current user and active companies, including model-specific Odoo sharing rules. Missing apps or missing permissions cause a normal ORM error. Date ranges use the browser timezone, not necessarily Odoo's configured timezone. Sales amounts are order totals, not revenue or profit. Totals are separated by currency and rejected above 1,000 records; lists show up to 50. No chat history persistence or model training. No full natural-language reasoning, financial accounting logic, or offline speech guarantee.

Live Odoo 20/Runbot installation has not been verified. Test with a disposable database and compare counts and amounts against standard Odoo list views before relying on results. For microphone failures, use typed input. For asset errors, verify Odoo 20 branch and rebuild assets.

Official documentation: https://www.odoo.com/documentation/20.0/developer/tutorials/importable_modules.html
