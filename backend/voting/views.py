from rest_framework import viewsets
from .models import Room, Question, Option, Vote
from .serializers import RoomSerializer, QuestionSerializer, OptionSerializer
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework import status

class RoomViewSet(viewsets.ModelViewSet):
    queryset = Room.objects.all()
    serializer_class = RoomSerializer

class OptionViewSet(viewsets.ModelViewSet):
    queryset = Option.objects.all()
    serializer_class = OptionSerializer

class VoteViewSet(viewsets.ModelViewSet):
    queryset = Vote.objects.all()
    serializer_class = OptionSerializer

class QuestionViewSet(viewsets.ModelViewSet):
    queryset = Question.objects.all()
    serializer_class = QuestionSerializer

    @action(detail=True, methods=['post'])
    def set_live(self, request, pk=None):
        question = self.get_object()
        question.is_live = True
        question.save()
        return Response({'status': 'Question is now live'})

    @action(detail=True, methods=['post'])
    def set_unlive(self, request, pk=None):
        question = self.get_object()
        question.is_live = False
        question.save()
        return Response({'status': 'Question is no longer live'})
