
from rest_framework import serializers
from .models import DinningTable


class DinningTableSerializer(serializers.ModelSerializer):

    class Meta:
        model = DinningTable
        fields = [
            "id",
            "table_number",
            "capacity",
            "section",
            "location_note",
            "qr_token",
            "status",
            "is_active",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "qr_token",
            "created_at",
            "updated_at",
        ]

    def validate_capacity(self, value):
        if value < 1:
            raise serializers.ValidationError(
                "Table capacity must be at least 1."
            )
        return value


class PublicTableSerializer(serializers.ModelSerializer):

    class Meta:
        model = DinningTable
        fields = [
            "table_number",
            "capacity",
            "section",
            "location_note",
        ]
