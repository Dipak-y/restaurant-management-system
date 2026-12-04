
from datetime import timedelta
from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from django.contrib.auth.password_validation import validate_password as validate_user_password
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import StaffProfile, StaffDocument, StaffAttendance, SecurityActivity, StaffWorkSession
from restaurant.models import OperatingHours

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

    def validate_password(self, value):
        validate_user_password(value)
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
            "must_change_password",
            "created_at",
            "documents",
        ]


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):

    def validate(self, attrs):
        username = attrs.get("username", "")
        request = self.context.get("request")
        ip_address = request.META.get("REMOTE_ADDR") if request else None
        recent_failures = SecurityActivity.objects.filter(
            username=username, action="LOGIN_FAILED",
            ip_address=ip_address,
            created_at__gte=timezone.now() - timedelta(minutes=15),
        ).count()
        if recent_failures >= 5:
            raise AuthenticationFailed("Too many failed attempts. Try again in 15 minutes.")
        try:
            data = super().validate(attrs)
        except Exception:
            SecurityActivity.objects.create(username=username, action="LOGIN_FAILED", ip_address=ip_address)
            raise
        user = self.user

        if user.is_superuser:
            data["role"] = "ADMIN"
            data["must_change_password"] = False
        else:
            profile = StaffProfile.objects.filter(
                user=user,
                is_active=True
            ).first()

            data["role"] = profile.role if profile else None
            data["must_change_password"] = bool(profile and profile.must_change_password)

        if user.is_active and data["role"]:
            today = timezone.localdate()
            start_status = "PRESENT"
            if not user.is_superuser:
                opening = OperatingHours.objects.filter(day=today.weekday(), is_closed=False).values_list("opening_time", flat=True).first()
                if opening and timezone.localtime().time().replace(tzinfo=None) > opening:
                    start_status = "LATE"
            attendance, _ = StaffAttendance.objects.get_or_create(
                user=user, date=today,
                defaults={"clock_in": timezone.now(), "status": start_status, "staff_name": user.get_full_name() or user.username, "staff_role": data["role"]},
            )
            from rest_framework_simplejwt.tokens import RefreshToken
            refresh_jti = RefreshToken(data["refresh"])["jti"]
            StaffWorkSession.objects.get_or_create(user=user, attendance=attendance, refresh_jti=refresh_jti)
            SecurityActivity.objects.create(user=user, username=user.username, action="LOGIN", ip_address=ip_address)

        return data
