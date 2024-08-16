from django.db import models
import uuid

class Room(models.Model):
    code = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

class Question(models.Model):
    room = models.ForeignKey(Room, related_name='questions', on_delete=models.CASCADE)
    text = models.TextField()
    is_live = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

class Option(models.Model):
    question = models.ForeignKey(Question, related_name='options', on_delete=models.CASCADE)
    text = models.CharField(max_length=255)
    votes = models.IntegerField(default=0)

class Vote(models.Model):
    option = models.ForeignKey(Option, related_name='votes', on_delete=models.CASCADE)
    voter_id = models.CharField(max_length=255)  # Can be used for tracking anonymous voters
    voted_at = models.DateTimeField(auto_now_add=True)
