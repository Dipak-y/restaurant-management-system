
from django.urls import path
from rest_framework_simplejwt.views import TokenBlacklistView

from accounts.views import StaffRegistrationView, StaffListView, StaffDetailView, StaffDocumentUploadView, StaffDocumentDeleteView, StaffActivateDeactivateView, CustomLoginView, StaffLogoutView, StaffTokenRefreshView, LogoutAllDevicesView, ChangePasswordView, AdminResetPasswordView, AttendanceView, SecurityActivityView, ActiveSessionsView

urlpatterns = [
    
    path("login/", CustomLoginView.as_view(), name="login"),
    path("token/refresh/", StaffTokenRefreshView.as_view(), name="token-refresh"),
    path("logout/", StaffLogoutView.as_view(), name="logout"),
    path("logout/all/", LogoutAllDevicesView.as_view(), name="logout-all"),
    path("password/change/", ChangePasswordView.as_view(), name="password-change"),
    path("staff/<int:pk>/reset-password/", AdminResetPasswordView.as_view(), name="staff-password-reset"),
    path("attendance/", AttendanceView.as_view(), name="attendance"),
    path("security/activity/", SecurityActivityView.as_view(), name="security-activity"),
    path("security/sessions/", ActiveSessionsView.as_view(), name="security-sessions"),

    path("register/", StaffRegistrationView.as_view(), name="staff-register"),
    path("staff/", StaffListView.as_view(), name="staff-list"),
    path("staff/<int:pk>/", StaffDetailView.as_view(), name="staff-detail"),
    path("staff/<int:pk>/status/", StaffActivateDeactivateView.as_view(), name="staff-status"),

    path("staff/<int:staff_id>/documents/", StaffDocumentUploadView.as_view(), name="staff-document-upload"),
    path("documents/<int:document_id>/", StaffDocumentDeleteView.as_view(), name="staff-document-delete"),
]
