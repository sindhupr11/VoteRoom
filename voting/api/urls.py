from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import RoomViewSet, QuestionViewSet, VoteViewSet

router = DefaultRouter()
router.register(r'rooms', RoomViewSet)
router.register(r'questions', QuestionViewSet)
router.register(r'votes', VoteViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
