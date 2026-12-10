from rest_framework import serializers

from .models import Room, Question, Option, Vote

MAX_OPTIONS = 10


class OptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Option
        fields = ['id', 'text', 'votes_count']


class QuestionSerializer(serializers.ModelSerializer):
    """
    Context:
      is_host   -- the request carries the room's host token
      my_votes  -- {question_id: option_id} for the requesting voter
    Vote counts of a live question are hidden from voters who haven't voted yet,
    so early results don't sway them.
    """

    options = OptionSerializer(many=True, read_only=True)
    status = serializers.CharField(read_only=True)

    class Meta:
        model = Question
        fields = ['id', 'text', 'status', 'opened_at', 'created_at', 'options']

    def to_representation(self, question):
        data = super().to_representation(question)
        my_vote = self.context.get('my_votes', {}).get(question.id)
        visible = self.context.get('is_host') or question.status != 'live' or my_vote is not None
        data['my_vote'] = my_vote
        data['results_visible'] = bool(visible)
        data['total_votes'] = sum(o['votes_count'] for o in data['options'])
        if not visible:
            for o in data['options']:
                o['votes_count'] = None
        return data


class RoomSerializer(serializers.ModelSerializer):
    questions = serializers.SerializerMethodField()

    class Meta:
        model = Room
        fields = ['code', 'name', 'created_at', 'questions']

    def get_questions(self, room):
        questions = room.questions.all()
        if not self.context.get('is_host'):
            questions = [q for q in questions if q.status != 'draft']
        return QuestionSerializer(questions, many=True, context=self.context).data


class RoomCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Room
        fields = ['code', 'name', 'host_token', 'created_at']
        read_only_fields = ['code', 'host_token', 'created_at']
        extra_kwargs = {'name': {'required': False, 'allow_blank': True}}

    def validate_name(self, value):
        return value.strip()


class RoomUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Room
        fields = ['name']

    def validate_name(self, value):
        return value.strip()


class QuestionCreateSerializer(serializers.Serializer):
    text = serializers.CharField(max_length=500)
    options = serializers.ListField(child=serializers.CharField(max_length=255, allow_blank=True))

    def validate_text(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError('Write a question.')
        return value

    def validate_options(self, value):
        cleaned = [t.strip() for t in value if t.strip()]
        if len(cleaned) < 2:
            raise serializers.ValidationError('Add at least two options.')
        if len(cleaned) > MAX_OPTIONS:
            raise serializers.ValidationError(f'Use at most {MAX_OPTIONS} options.')
        if len({t.lower() for t in cleaned}) != len(cleaned):
            raise serializers.ValidationError('Options must be different from each other.')
        return cleaned


class VoteSerializer(serializers.Serializer):
    option = serializers.PrimaryKeyRelatedField(queryset=Option.objects.select_related('question'))
    voter_id = serializers.CharField(min_length=8, max_length=64)

    def validate_option(self, option):
        if not option.question.is_live:
            raise serializers.ValidationError('Voting on this question is closed.')
        return option
