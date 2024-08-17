from rest_framework import serializers
from .models import Room, Question, Option, Vote

class OptionSerializer(serializers.ModelSerializer):
    votes_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Option
        fields = ['id', 'text', 'votes_count', 'question_id']

class QuestionSerializer(serializers.ModelSerializer):
    options = OptionSerializer(many=True, read_only=True)
    
    class Meta:
        model = Question
        fields = '__all__'

class RoomSerializer(serializers.ModelSerializer):
    questions = QuestionSerializer(many=True, read_only=True)

    class Meta:
        model = Room
        fields = '__all__'
class VoteSerializer(serializers.ModelSerializer):
    question_id = serializers.IntegerField(source='question.id', read_only=True)
    option_id = serializers.IntegerField(source='option.id', read_only=True)

    class Meta:
        model = Vote
        fields = ['question_id', 'option_id']

    def create(self, validated_data):
        question = Question.objects.get(id=validated_data['question_id'])
        option = Option.objects.get(id=validated_data['option_id'])

        if option.question != question:
            raise serializers.ValidationError("This option does not belong to the given question.")

        vote = Vote.objects.create(
            option=option,
            question=question
        )
        
        # Update the votes_count
        option.votes_count = option.votes.count()
        option.save()
        
        return vote
