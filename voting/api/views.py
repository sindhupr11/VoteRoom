from rest_framework import viewsets
from rest_framework.response import Response
from rest_framework.decorators import action
from .models import Room, Question, Vote
from .serializers import RoomSerializer, QuestionSerializer, VoteSerializer
from django.utils.crypto import get_random_string
from django.utils import timezone

class RoomViewSet(viewsets.ModelViewSet):
    queryset = Room.objects.all()
    serializer_class = RoomSerializer

    def create(self, request, *args, **kwargs):
        code = get_random_string(length=8)
        room = Room.objects.create(code=code)
        return Response(RoomSerializer(room).data)

class QuestionViewSet(viewsets.ModelViewSet):
    queryset = Question.objects.all()
    serializer_class = QuestionSerializer

    @action(detail=False, methods=['get'])
    def live(self, request, pk=None):
        room_code = request.query_params.get('room_code')
        room = Room.objects.get(code=room_code)
        questions = Question.objects.filter(room=room, live_time__lte=timezone.now())
        return Response(QuestionSerializer(questions, many=True).data)

class VoteViewSet(viewsets.ModelViewSet):
    queryset = Vote.objects.all()
    serializer_class = VoteSerializer
