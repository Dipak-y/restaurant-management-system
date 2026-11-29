
from django.contrib import admin
from django.contrib.auth.models import User
from django.contrib.auth.admin import UserAdmin

from .models import StaffProfile


@admin.register(StaffProfile)
class StaffProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "role", "phone", "is_active", "created_at",)
    list_filter = ("role", "is_active")
    search_fields = ("user__username", "user__first_name", "user__last_name", "phone",)
    autocomplete_fields = ("user",)

admin.site.unregister(User)

@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ("username", "first_name", "last_name", "email", "is_staff", "is_active",)
    list_filter = ("is_staff", "is_active", "is_superuser")
