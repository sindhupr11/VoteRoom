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
    text = models.CharField(max_length=255)
    question = models.ForeignKey(Question, related_name='options', on_delete=models.CASCADE)
    votes_count = models.PositiveIntegerField(default=0)

class Vote(models.Model):
    option = models.ForeignKey(Option, related_name='votes', on_delete=models.CASCADE)
    question = models.ForeignKey(Question, related_name='votes', on_delete=models.CASCADE)
    voted_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        # Update the votes_count of the option
        self.option.votes_count = self.option.votes.count()
        self.option.save()


