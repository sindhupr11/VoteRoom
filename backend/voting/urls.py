from django.urls import path, re_path

from . import views

urlpatterns = [
    path('rooms/', views.create_room),
    path('rooms/<str:code>/', views.room_detail),
    path('rooms/<str:code>/questions/', views.add_question),
    path('questions/<int:pk>/', views.question_detail),
    re_path(r'^questions/(?P<pk>\d+)/(?P<action>open|close|reset)/$', views.question_action),
    path('votes/', views.cast_vote),
]
