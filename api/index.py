"""Vercel Python function that serves the Django app (API + admin)."""
import logging
import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent / 'backend'
sys.path.insert(0, str(BACKEND_DIR))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')

from django.core.wsgi import get_wsgi_application  # noqa: E402

app = get_wsgi_application()

# There is no shell on Vercel, so apply pending migrations on cold start.
# It's a quick no-op once the schema is up to date. Set DJANGO_AUTO_MIGRATE=0 to turn it off.
if os.environ.get('DJANGO_AUTO_MIGRATE', '1') == '1':
    from django.core.management import call_command

    try:
        call_command('migrate', interactive=False, verbosity=0)
    except Exception:  # another instance may be migrating at the same moment
        logging.exception('Automatic migration failed')
