
from django.contrib.auth.models import User
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import StaffProfile, StaffDocument

class StaffDocumentSerializer(serializers.ModelSerializer):

    class Meta:
        model = StaffDocument
        fields = ["id", "title", "file", "uploaded_at",]
        read_only_fields = ["id", "uploaded_at"]


class StaffRegistrationSerializer(serializers.ModelSerializer):

    username = serializers.CharField(source="user.username")
    password = serializers.CharField(write_only=True)

    first_name = serializers.CharField(source="user.first_name", required=False, allow_blank=True)
    last_name = serializers.CharField(source="user.last_name", required=False, allow_blank=True)
    email = serializers.EmailField(source="user.email", required=False, allow_blank=True)

    class Meta:
        model = StaffProfile
        fields = [
            "id",
            "username",
            "password",
            "first_name",
            "last_name",
            "email",
            "role",
            "phone",
            "profile_image",
        ]
        read_only_fields = ["id"]

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError(
                "This username is already taken."
            )
        return value

    @transaction.atomic
    def create(self, validated_data):

        user_data = validated_data.pop("user")
        password = validated_data.pop("password")
        user = User.objects.create_user(password=password, **user_data)
        staff_profile = StaffProfile.objects.create(user=user, **validated_data)
        return staff_profile


class StaffProfileSerializer(serializers.ModelSerializer):

    username = serializers.CharField(source="user.username", read_only=True)
    first_name = serializers.CharField(source="user.first_name", read_only=True)
    last_name = serializers.CharField(source="user.last_name", read_only=True)
    email = serializers.EmailField( source="user.email", read_only=True)
    documents = StaffDocumentSerializer(many=True, read_only=True)

    class Meta:
        model = StaffProfile
        fields = [
            "id",
            "username",
            "first_name",
            "last_name",
            "email",
            "role",
            "phone",
            "profile_image",
            "is_active",
            "created_at",
            "documents",
        ]


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):

    def validate(self, attrs):

        data = super().validate(attrs)
        user = self.user

        if user.is_superuser:
            data["role"] = "ADMIN"
        else:
            profile = StaffProfile.objects.filter(
                user=user,
                is_active=True
            ).first()

            data["role"] = profile.role if profile else None

        return data
