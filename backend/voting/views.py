from rest_framework import viewsets
from .models import Room, Question, Option, Vote
from .serializers import RoomSerializer, QuestionSerializer, OptionSerializer, VoteSerializer
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework import status

class RoomViewSet(viewsets.ModelViewSet):
    queryset = Room.objects.all()
    serializer_class = RoomSerializer

class OptionViewSet(viewsets.ModelViewSet):
    queryset = Option.objects.all()
    serializer_class = OptionSerializer

    def list(self, request, *args, **kwargs):
        options = self.get_queryset()
        serializer = self.get_serializer(options, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'], url_path='votes-count/(?P<question_id>\d+)')
    def get_votes_count(self, request, question_id=None):
        options = Option.objects.filter(question_id=question_id)
        data = [
            {'option_id': option.id, 'votes_count': option.votes_count}
            for option in options
        ]
        return Response(data)

class VoteViewSet(viewsets.ModelViewSet):
    queryset = Vote.objects.all()
    serializer_class = VoteSerializer

    class Meta:
        model = Vote
        fields = ['question_id', 'option_id']

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response({"message": "Vote has been recorded"}, status=201)

    @action(detail=False, methods=['get'], url_path='(?P<question_id>\d+)')
    def get_votes_by_question(self, request, question_id=None):
        votes = Vote.objects.filter(question_id=question_id)
        serializer = VoteSerializer(votes, many=True)
        return Response(serializer.data)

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
