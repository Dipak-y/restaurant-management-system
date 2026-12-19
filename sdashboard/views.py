
import os
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework import serializers
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from accounts.models import SecurityActivity, StaffDocument, StaffProfile
from accounts.permissions import IsManagerOrWaiter
from reservation.models import Reservation
from table.models import DinningTable
from .models import WaiterCall
from .realtime import notify_waiters

MAX_BYTES = 5 * 1024 * 1024
DOCUMENT_TYPES = {".pdf", ".jpg", ".jpeg", ".png", ".doc", ".docx"}


class FloorView(APIView):
    """Tables, the chosen day's reservations and open waiter calls."""
    permission_classes = [IsManagerOrWaiter]

    def get(self, request):
        day = parse_date(request.query_params.get("date", "") or "") or timezone.localdate()
        reservations = Reservation.objects.filter(
            reservation_date=day, status__in=["PENDING", "CONFIRMED"], table__isnull=False
        ).order_by("reservation_time")
        calls = WaiterCall.objects.filter(resolved_at__isnull=True).select_related("table")
        return Response({
            "tables": list(DinningTable.objects.values("id", "table_number", "capacity", "section", "status", "is_active")),
            "reservations": list(reservations.values("id", "table_id", "customer_name", "reservation_time", "number_of_guests", "status")),
            "calls": [{
                "id": c.id,
                "table_number": c.table.table_number,
                "section": c.table.section,
                "created_at": c.created_at,
            } for c in calls],
        })


class ResolveCallView(APIView):
    permission_classes = [IsManagerOrWaiter]

    def post(self, request, pk):
        WaiterCall.objects.filter(pk=pk, resolved_at__isnull=True).update(resolved_at=timezone.now(), resolved_by=request.user)
        notify_waiters({"type": "waiter_call_resolved", "call_id": pk})
        return Response({"detail": "Call marked as attended."})


class ProfileSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    profile_image = serializers.ImageField(required=False)

    def validate_profile_image(self, image):
        if image.size > MAX_BYTES:
            raise serializers.ValidationError("Photo must be 5 MB or smaller.")
        return image


def my_profile(request):
    return get_object_or_404(StaffProfile, user=request.user, is_active=True)


def profile_data(request, profile):
    user = profile.user
    logs = SecurityActivity.objects.filter(user=user, action__in=["LOGIN", "LOGOUT", "LOGOUT_ALL_DEVICES", "PASSWORD_CHANGED"])
    return {
        "username": user.username, "first_name": user.first_name, "last_name": user.last_name,
        "email": user.email, "phone": profile.phone, "role": profile.role,
        "profile_image": request.build_absolute_uri(profile.profile_image.url) if profile.profile_image else None,
        "documents": list(profile.documents.order_by("-uploaded_at").values("id", "title", "uploaded_at")),
        "logs": list(logs.values("id", "action", "ip_address", "created_at")[:50]),
    }


class MyProfileView(APIView):
    permission_classes = [IsManagerOrWaiter]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        return Response(profile_data(request, my_profile(request)))

    def patch(self, request):
        profile = my_profile(request)
        serializer = ProfileSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        for field, value in serializer.validated_data.items():
            setattr(profile if field in ("phone", "profile_image") else profile.user, field, value)
        profile.user.save()
        profile.save()
        return Response(profile_data(request, profile))


class MyDocumentView(APIView):
    permission_classes = [IsManagerOrWaiter]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        profile = my_profile(request)
        title = request.data.get("title", "").strip()[:150]
        file = request.FILES.get("file")
        if not title or not file:
            return Response({"detail": "Add a title and choose a file."}, status=400)
        if os.path.splitext(file.name)[1].lower() not in DOCUMENT_TYPES or file.size > MAX_BYTES:
            return Response({"detail": "Use a PDF, Word or image file up to 5 MB."}, status=400)
        StaffDocument.objects.create(staff=profile, title=title, file=file)
        return Response(profile_data(request, profile), status=201)

    def get(self, request, pk):
        document = get_object_or_404(StaffDocument, pk=pk, staff=my_profile(request))
        return FileResponse(document.file.open("rb"), as_attachment=True, filename=os.path.basename(document.file.name))
