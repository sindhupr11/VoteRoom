from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import RoomViewSet, QuestionViewSet, OptionViewSet, VoteViewSet

router = DefaultRouter()
router.register(r'rooms', RoomViewSet)
router.register(r'questions', QuestionViewSet)
router.register(r'options', OptionViewSet)
router.register(r'votes', VoteViewSet)

urlpatterns = [
    path('', include(router.urls)),
]

urlpatterns += [
    path('questions/<int:pk>/set_live/', QuestionViewSet.as_view({'post': 'set_live'})),
    path('questions/<int:pk>/set_unlive/', QuestionViewSet.as_view({'post': 'set_unlive'})),
]
