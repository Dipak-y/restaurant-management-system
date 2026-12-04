
from rest_framework import generics
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from django.contrib.auth.password_validation import validate_password
from django.utils import timezone
from datetime import timedelta
from django.db.models import Q
from rest_framework_simplejwt.views import TokenBlacklistView, TokenRefreshView
from rest_framework_simplejwt.views import TokenObtainPairView
from django.shortcuts import get_object_or_404

from .models import StaffProfile, StaffDocument, StaffAttendance, SecurityActivity, StaffWorkSession
from .permissions import IsAdminOrManager, IsAdmin
from .serializers import (
    StaffRegistrationSerializer,
    StaffProfileSerializer,
    StaffDocumentSerializer,
    CustomTokenObtainPairSerializer,
)


# Register new staff
class StaffRegistrationView(generics.CreateAPIView):
    serializer_class = StaffRegistrationSerializer
    permission_classes = [IsAdminOrManager]
    parser_classes = [MultiPartParser, FormParser]
    def perform_create(self, serializer):
        profile = serializer.save()
        SecurityActivity.objects.create(user=self.request.user, username=self.request.user.username, action="STAFF_CREATED", details={"staff_id": profile.pk, "role": profile.role})


# List all staff
class StaffListView(generics.ListAPIView):
    serializer_class = StaffProfileSerializer
    permission_classes = [IsAdminOrManager]

    def get_queryset(self):
        return (
            StaffProfile.objects
            .select_related("user")
            .prefetch_related("documents")
            .order_by("-created_at")
        )


# View and edit individual staff
class StaffDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = StaffProfileSerializer
    permission_classes = [IsAdminOrManager]
    parser_classes = [MultiPartParser, FormParser]
    def perform_update(self, serializer):
        profile = serializer.save()
        SecurityActivity.objects.create(user=self.request.user, username=self.request.user.username, action="STAFF_UPDATED", details={"staff_id": profile.pk})

    def get_queryset(self):
        return (
            StaffProfile.objects
            .select_related("user")
            .prefetch_related("documents")
        )


# Delete complete staff account
class StaffDeleteView(generics.DestroyAPIView):
    permission_classes = [IsAdminOrManager]
    queryset = StaffProfile.objects.select_related("user")

    def perform_destroy(self, instance):
        SecurityActivity.objects.create(user=self.request.user, username=self.request.user.username, action="STAFF_DELETED", details={"staff_id": instance.pk})
        instance.user.delete()


# Upload staff document
class StaffDocumentUploadView(generics.CreateAPIView):
    serializer_class = StaffDocumentSerializer
    permission_classes = [IsAdminOrManager]
    parser_classes = [MultiPartParser, FormParser]

    def perform_create(self, serializer):
        staff = get_object_or_404(
            StaffProfile,
            pk=self.kwargs["staff_id"]
        )
        serializer.save(staff=staff)


# Delete individual staff document
class StaffDocumentDeleteView(generics.DestroyAPIView):
    serializer_class = StaffDocumentSerializer
    permission_classes = [IsAdminOrManager]
    lookup_url_kwarg = "document_id"

    def get_queryset(self):
        return StaffDocument.objects.all()


# Activate or deactivate staff
class StaffActivateDeactivateView(generics.UpdateAPIView):
    serializer_class = StaffProfileSerializer
    permission_classes = [IsAdminOrManager]
    http_method_names = ["patch"]

    def get_queryset(self):
        return StaffProfile.objects.all()
    def perform_update(self, serializer):
        profile = serializer.save()
        profile.user.is_active = profile.is_active
        profile.user.save(update_fields=["is_active"])
        SecurityActivity.objects.create(user=self.request.user, username=self.request.user.username, action="STAFF_STATUS_CHANGED", details={"staff_id": profile.pk, "is_active": profile.is_active})


# Staff login
class CustomLoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class StaffTokenRefreshView(TokenRefreshView):
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        new_refresh = response.data.get("refresh")
        old_refresh = request.data.get("refresh")
        if response.status_code < 400 and new_refresh and old_refresh:
            from rest_framework_simplejwt.tokens import RefreshToken
            try:
                old_jti, new_jti = RefreshToken(old_refresh)["jti"], RefreshToken(new_refresh)["jti"]
                StaffWorkSession.objects.filter(refresh_jti=old_jti, logout_at__isnull=True).update(refresh_jti=new_jti, login_at=timezone.now())
            except Exception:
                pass
        return response


class StaffLogoutView(TokenBlacklistView):
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if request.user.is_authenticated:
            from rest_framework_simplejwt.tokens import RefreshToken
            token = request.data.get("refresh", "")
            try: jti = RefreshToken(token)["jti"]
            except Exception: jti = None
            session = StaffWorkSession.objects.filter(user=request.user, refresh_jti=jti, logout_at__isnull=True).select_related("attendance").first() if jti else None
            attendance = session.attendance if session else None
            if session:
                session.logout_at = timezone.now()
                session.save(update_fields=["logout_at"])
            if attendance and not attendance.sessions.filter(logout_at__isnull=True).exists():
                attendance.clock_out = timezone.now()
                attendance.save(update_fields=["clock_out"])
            SecurityActivity.objects.create(user=request.user, username=request.user.username, action="LOGOUT")
        return response


class LogoutAllDevicesView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        from rest_framework_simplejwt.token_blacklist.models import OutstandingToken, BlacklistedToken
        now = timezone.now()
        for token in OutstandingToken.objects.filter(user=request.user):
            BlacklistedToken.objects.get_or_create(token=token)
        sessions = StaffWorkSession.objects.filter(user=request.user, logout_at__isnull=True).select_related("attendance")
        attendance_ids = list(sessions.values_list("attendance_id", flat=True).distinct())
        sessions.update(logout_at=now)
        StaffAttendance.objects.filter(id__in=attendance_ids, clock_out__isnull=True).update(clock_out=now)
        SecurityActivity.objects.create(user=request.user, username=request.user.username, action="LOGOUT_ALL_DEVICES")
        return Response({"detail": "Refresh tokens revoked and active work sessions closed. Sign in again."})


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        old = request.data.get("current_password", "")
        new = request.data.get("new_password", "")
        if not request.user.check_password(old):
            return Response({"detail": "Current password is incorrect."}, status=400)
        try:
            validate_password(new, request.user)
        except Exception as exc:
            return Response({"new_password": list(exc.messages)}, status=400)
        request.user.set_password(new)
        request.user.save(update_fields=["password"])
        StaffProfile.objects.filter(user=request.user).update(must_change_password=False)
        SecurityActivity.objects.create(user=request.user, username=request.user.username, action="PASSWORD_CHANGED")
        return Response({"detail": "Password changed. Sign in again on other devices."})


class AdminResetPasswordView(APIView):
    permission_classes = [IsAdmin]
    def post(self, request, pk):
        profile = get_object_or_404(StaffProfile.objects.select_related("user"), pk=pk)
        password = request.data.get("new_password", "")
        try:
            validate_password(password, profile.user)
        except Exception as exc:
            return Response({"new_password": list(exc.messages)}, status=400)
        profile.user.set_password(password)
        profile.user.save(update_fields=["password"])
        profile.must_change_password = True
        profile.save(update_fields=["must_change_password"])
        SecurityActivity.objects.create(user=request.user, username=request.user.username, action="STAFF_PASSWORD_RESET", details={"staff_id": pk})
        return Response({"detail": "Staff password reset successfully."})


class AttendanceView(APIView):
    permission_classes = [IsAdmin]
    def get(self, request):
        rows = StaffAttendance.objects.select_related("user", "user__staff_profile").prefetch_related("sessions")
        staff_id = request.query_params.get("staff_id")
        query = request.query_params.get("search")
        role = request.query_params.get("role")
        status_filter = request.query_params.get("status")
        start, end = request.query_params.get("start"), request.query_params.get("end")
        if staff_id and staff_id != "all": rows = rows.filter(user__staff_profile__id=staff_id)
        if query: rows = rows.filter(Q(user__username__icontains=query) | Q(user__first_name__icontains=query) | Q(user__last_name__icontains=query) | Q(user__staff_profile__id__icontains=query))
        if role: rows = rows.filter(user__staff_profile__role=role)
        if status_filter == "MISSED_CLOCK_OUT": rows = rows.filter(clock_out__isnull=True)
        elif status_filter: rows = rows.filter(status=status_filter)
        if start: rows = rows.filter(date__gte=start)
        if end: rows = rows.filter(date__lte=end)
        review_after = timezone.now() - timedelta(days=1)
        result = []
        for r in rows:
            active_session = any(s.logout_at is None and s.login_at >= review_after for s in r.sessions.all())
            result.append({"id": r.id, "staff_id": getattr(getattr(r.user, "staff_profile", None), "id", r.user_id), "name": r.staff_name or r.user.get_full_name() or r.user.username, "role": r.staff_role or ("ADMIN" if r.user.is_superuser else getattr(getattr(r.user, "staff_profile", None), "role", "-")), "date": r.date, "clock_in": r.clock_in, "clock_out": r.clock_out, "hours": round((r.clock_out-r.clock_in).total_seconds()/3600, 2) if r.clock_out else None, "status": r.status if r.clock_out or active_session else "MISSED_CLOCK_OUT"})
        return Response(result)


class SecurityActivityView(generics.ListAPIView):
    permission_classes = [IsAdmin]
    def get(self, request):
        return Response(list(SecurityActivity.objects.values("id", "username", "action", "ip_address", "created_at", "details")[:300]))


class ActiveSessionsView(APIView):
    permission_classes = [IsAdmin]
    def get(self, request):
        sessions = StaffWorkSession.objects.filter(logout_at__isnull=True, login_at__gte=timezone.now() - timedelta(days=1)).select_related("user", "attendance")
        return Response([{"id": s.id, "staff_id": getattr(getattr(s.user, "staff_profile", None), "id", s.user_id), "username": s.user.username, "role": "ADMIN" if s.user.is_superuser else getattr(getattr(s.user, "staff_profile", None), "role", "-"), "login_at": s.login_at, "attendance_date": s.attendance.date} for s in sessions])
