from django.db import models

class Room(models.Model):
    code = models.CharField(max_length=8, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

class Question(models.Model):
    room = models.ForeignKey(Room, on_delete=models.CASCADE)
    text = models.CharField(max_length=255)
    options = models.JSONField()  # Stores options as a list
    live_time = models.DateTimeField()

class Vote(models.Model):
    question = models.ForeignKey(Question, on_delete=models.CASCADE)
    option = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)
