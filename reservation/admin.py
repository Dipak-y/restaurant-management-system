from django.contrib import admin
from .models import Reservation

# Register your models here.


@admin.register(Reservation)
class ReservationAdmin(admin.ModelAdmin):
    list_display = ("customer_name", "customer_phone", "customer_email","reservation_date","reservation_time","number_of_guests","table", "status")
    list_filter = ("reservation_date", "table", "number_of_guests", "status")
    search_fields = ("customer_name", "customer_phone", "customer_email")
    list_editable = ["status"]

    readonly_fields = ("created_at", "updated_at")
    ordering = ("reservation_date", "reservation_time")