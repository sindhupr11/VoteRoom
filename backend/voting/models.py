import secrets

from django.db import models

# No 0/O or 1/I, so codes are easy to read aloud and type on a phone.
CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
CODE_LENGTH = 6


def generate_code():
    return ''.join(secrets.choice(CODE_ALPHABET) for _ in range(CODE_LENGTH))


def generate_host_token():
    return secrets.token_urlsafe(24)


class Room(models.Model):
    code = models.CharField(max_length=8, unique=True, default=generate_code, editable=False)
    name = models.CharField(max_length=120, blank=True, default='')
    # Secret that lets its holder manage the room. Only returned when the room is created.
    host_token = models.CharField(max_length=64, default=generate_host_token, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if self._state.adding:
            while Room.objects.filter(code=self.code).exists():
                self.code = generate_code()
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.code} {self.name}'.strip()


class Question(models.Model):
    room = models.ForeignKey(Room, related_name='questions', on_delete=models.CASCADE)
    text = models.TextField()
    is_live = models.BooleanField(default=False)
    # Set the first time voting opens; distinguishes "draft" from "closed".
    opened_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at', 'id']

    @property
    def status(self):
        if self.is_live:
            return 'live'
        return 'closed' if self.opened_at else 'draft'

    def __str__(self):
        return self.text


class Option(models.Model):
    text = models.CharField(max_length=255)
    question = models.ForeignKey(Question, related_name='options', on_delete=models.CASCADE)
    votes_count = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['id']

    def __str__(self):
        return self.text


class Vote(models.Model):
    option = models.ForeignKey(Option, related_name='votes', on_delete=models.CASCADE)
    question = models.ForeignKey(Question, related_name='votes', on_delete=models.CASCADE)
    # Random id the voter's browser keeps; one vote per question per voter.
    voter_id = models.CharField(max_length=64, null=True, blank=True)
    voted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['question', 'voter_id'], name='one_vote_per_voter'),
        ]

    def save(self, *args, **kwargs):
        is_new = self._state.adding
        super().save(*args, **kwargs)
        if is_new:
            # Atomic increment so simultaneous votes don't overwrite each other.
            Option.objects.filter(pk=self.option_id).update(votes_count=models.F('votes_count') + 1)
