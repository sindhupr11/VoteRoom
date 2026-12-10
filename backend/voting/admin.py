from django.contrib import admin

from .models import Option, Question, Room, Vote


class OptionInline(admin.TabularInline):
    model = Option
    extra = 0
    readonly_fields = ['votes_count']


@admin.register(Room)
class RoomAdmin(admin.ModelAdmin):
    list_display = ['code', 'name', 'created_at']
    search_fields = ['code', 'name']
    readonly_fields = ['code', 'host_token', 'created_at']


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ['text', 'room', 'status', 'created_at']
    list_filter = ['is_live']
    inlines = [OptionInline]


admin.site.register(Vote)
