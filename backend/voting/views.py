import secrets

from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .models import Option, Question, Room, Vote
from .serializers import (
    QuestionCreateSerializer,
    QuestionSerializer,
    RoomCreateSerializer,
    RoomSerializer,
    RoomUpdateSerializer,
    VoteSerializer,
)

HOST_HEADER = 'X-Host-Token'


def is_host(request, room):
    token = request.headers.get(HOST_HEADER, '')
    return bool(token) and secrets.compare_digest(token, room.host_token)


def require_host(request, room):
    if not is_host(request, room):
        raise PermissionDenied('Only the host of this room can do that.')


def get_room(code):
    return get_object_or_404(Room.objects.prefetch_related('questions__options'), code=code.upper())


def room_response(request, room, status_code=status.HTTP_200_OK):
    host = is_host(request, room)
    voter = request.query_params.get('voter')
    my_votes = (
        dict(Vote.objects.filter(question__room=room, voter_id=voter).values_list('question_id', 'option_id'))
        if voter
        else {}
    )
    data = RoomSerializer(room, context={'is_host': host, 'my_votes': my_votes}).data
    data['is_host'] = host
    return Response(data, status=status_code)


@api_view(['POST'])
def create_room(request):
    """POST /api/rooms/ {name?} -> room including its host_token (shown only once)."""
    serializer = RoomCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    room = serializer.save()
    return Response(RoomCreateSerializer(room).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PATCH', 'DELETE'])
def room_detail(request, code):
    """
    GET    /api/rooms/<code>/?voter=<id>  room, questions and (where allowed) results
    PATCH  /api/rooms/<code>/ {name}      host only
    DELETE /api/rooms/<code>/             host only
    """
    room = get_room(code)
    if request.method == 'GET':
        return room_response(request, room)

    require_host(request, room)
    if request.method == 'DELETE':
        room.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    serializer = RoomUpdateSerializer(room, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return room_response(request, get_room(code))


@api_view(['POST'])
def add_question(request, code):
    """POST /api/rooms/<code>/questions/ {text, options: [...]} (host only)."""
    room = get_room(code)
    require_host(request, room)
    serializer = QuestionCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    with transaction.atomic():
        question = Question.objects.create(room=room, text=serializer.validated_data['text'])
        Option.objects.bulk_create(Option(question=question, text=t) for t in serializer.validated_data['options'])
    return Response(
        QuestionSerializer(question, context={'is_host': True}).data,
        status=status.HTTP_201_CREATED,
    )


@api_view(['POST'])
def room_questions_action(request, code, action):
    """POST /api/rooms/<code>/questions/<open-all|close-all>/ (host only): every question at once."""
    room = get_room(code)
    require_host(request, room)
    questions = Question.objects.filter(room=room)
    with transaction.atomic():
        if action == 'open-all':
            questions.filter(opened_at__isnull=True).update(opened_at=timezone.now())
            questions.update(is_live=True)
        else:
            questions.update(is_live=False)
    return room_response(request, get_room(code))


def get_hosted_question(request, pk):
    question = get_object_or_404(Question.objects.select_related('room'), pk=pk)
    require_host(request, question.room)
    return question


@api_view(['DELETE'])
def question_detail(request, pk):
    """DELETE /api/questions/<id>/ (host only)."""
    get_hosted_question(request, pk).delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
def question_action(request, pk, action):
    """POST /api/questions/<id>/<open|close|reset>/ (host only)."""
    question = get_hosted_question(request, pk)
    if action == 'open':
        question.is_live = True
        question.opened_at = question.opened_at or timezone.now()
        question.save(update_fields=['is_live', 'opened_at'])
    elif action == 'close':
        question.is_live = False
        question.save(update_fields=['is_live'])
    elif action == 'reset':
        with transaction.atomic():
            question.votes.all().delete()
            question.options.update(votes_count=0)
    question = Question.objects.prefetch_related('options').get(pk=question.pk)
    return Response(QuestionSerializer(question, context={'is_host': True}).data)


@api_view(['POST'])
def cast_vote(request):
    """POST /api/votes/ {option, voter_id}: one vote per voter per question."""
    serializer = VoteSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    option = serializer.validated_data['option']
    try:
        with transaction.atomic():
            Vote.objects.create(
                option=option,
                question=option.question,
                voter_id=serializer.validated_data['voter_id'],
            )
    except IntegrityError:
        return Response({'detail': 'You already voted on this question.'}, status=status.HTTP_409_CONFLICT)
    return Response({'question': option.question_id, 'option': option.id}, status=status.HTTP_201_CREATED)
