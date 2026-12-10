import secrets

from django.db import migrations, models

import voting.models

ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'


def fill_room_codes(apps, schema_editor):
    Room = apps.get_model('voting', 'Room')
    used = set()
    for room in Room.objects.all():
        code = ''.join(secrets.choice(ALPHABET) for _ in range(6))
        while code in used:
            code = ''.join(secrets.choice(ALPHABET) for _ in range(6))
        used.add(code)
        room.short_code = code
        room.host_token = secrets.token_urlsafe(24)
        room.save(update_fields=['short_code', 'host_token'])


def fill_opened_at(apps, schema_editor):
    Question = apps.get_model('voting', 'Question')
    for q in Question.objects.all():
        if q.is_live or q.votes.exists():
            q.opened_at = q.created_at
            q.save(update_fields=['opened_at'])


class Migration(migrations.Migration):

    dependencies = [
        ('voting', '0005_alter_option_votes_count'),
    ]

    operations = [
        # Room: UUID code -> short code, plus name and host token.
        migrations.AddField('room', 'short_code', models.CharField(max_length=8, null=True)),
        migrations.AddField('room', 'host_token', models.CharField(max_length=64, null=True)),
        migrations.AddField('room', 'name', models.CharField(blank=True, default='', max_length=120)),
        migrations.RunPython(fill_room_codes, migrations.RunPython.noop),
        migrations.RemoveField('room', 'code'),
        migrations.RenameField('room', 'short_code', 'code'),
        migrations.AlterField(
            'room', 'code',
            models.CharField(default=voting.models.generate_code, editable=False, max_length=8, unique=True),
        ),
        migrations.AlterField(
            'room', 'host_token',
            models.CharField(default=voting.models.generate_host_token, editable=False, max_length=64),
        ),
        # Question: opened_at for draft/live/closed states.
        migrations.AddField('question', 'opened_at', models.DateTimeField(blank=True, null=True)),
        migrations.RunPython(fill_opened_at, migrations.RunPython.noop),
        migrations.AlterModelOptions('question', {'ordering': ['created_at', 'id']}),
        migrations.AlterModelOptions('option', {'ordering': ['id']}),
        # Vote: one vote per voter per question.
        migrations.AddField('vote', 'voter_id', models.CharField(blank=True, max_length=64, null=True)),
        migrations.AddConstraint(
            'vote',
            models.UniqueConstraint(fields=('question', 'voter_id'), name='one_vote_per_voter'),
        ),
    ]
