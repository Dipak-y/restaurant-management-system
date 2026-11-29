
from rest_framework import serializers
from .models import Reservation


class ReservationSerializer(serializers.ModelSerializer):

    table_number = serializers.CharField(
        source="table.table_number",
        read_only=True
    )

    class Meta:
        model = Reservation
        fields = [
            "id",
            "customer_name",
            "customer_phone",
            "customer_email",
            "reservation_date",
            "reservation_time",
            "number_of_guests",
            "table",
            "table_number",
            "special_requests",
            "status",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "status",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        table = attrs.get(
            "table",
            getattr(self.instance, "table", None)
        )

        reservation_date = attrs.get(
            "reservation_date",
            getattr(self.instance, "reservation_date", None)
        )

        guests = attrs.get(
            "number_of_guests",
            getattr(self.instance, "number_of_guests", 0)
        )

        if table:
            if not table.is_active or table.status == "INACTIVE":
                raise serializers.ValidationError({
                    "table": "This table is not available for reservations."
                })

            if guests > table.capacity:
                raise serializers.ValidationError({
                    "number_of_guests": "Guest count exceeds table capacity."
                })

            conflicting_reservations = Reservation.objects.filter(
                table=table,
                reservation_date=reservation_date,
                status__in=["PENDING", "CONFIRMED"]
            )

            if self.instance:
                conflicting_reservations = conflicting_reservations.exclude(
                    pk=self.instance.pk
                )

            if conflicting_reservations.exists():
                raise serializers.ValidationError({
                    "table": "This table already has an active reservation for this date."
                })

        return attrs
