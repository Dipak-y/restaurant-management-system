
from django.db import models
from django.core.exceptions import ValidationError
from table.models import DinningTable


class Reservation(models.Model):

    STATUS_CHOICES = [
        ("PENDING", "Pending"),
        ("CONFIRMED", "Confirmed"),
        ("REJECTED", "Rejected"),
        ("CANCELLED", "Cancelled"),
        ("COMPLETED", "Completed"),
    ]

    customer_name = models.CharField(max_length=100)
    customer_phone = models.CharField(max_length=20)
    customer_email = models.EmailField(blank=True)

    reservation_date = models.DateField()
    reservation_time = models.TimeField()
    number_of_guests = models.PositiveIntegerField()

    table = models.ForeignKey(
        DinningTable,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reservations"
    )

    special_requests = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="PENDING"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["reservation_date", "reservation_time"]

    def clean(self):
        if self.table and self.status in ["PENDING", "CONFIRMED"]:

            if not self.table.is_active or self.table.status == "INACTIVE":
                raise ValidationError({
                    "table": "This table is not available."
                })

            if self.number_of_guests > self.table.capacity:
                raise ValidationError({
                    "number_of_guests": "Guest count exceeds table capacity."
                })

            conflict = Reservation.objects.filter(
                table=self.table,
                reservation_date=self.reservation_date,
                status__in=["PENDING", "CONFIRMED"]
            ).exclude(pk=self.pk)

            if conflict.exists():
                raise ValidationError({
                    "table": "This table already has an active reservation for this date."
                })

    def __str__(self):
        return f"{self.customer_name} - {self.reservation_date}"
