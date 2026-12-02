
from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView, TokenBlacklistView

from accounts.views import StaffRegistrationView, StaffListView, StaffDetailView, StaffDocumentUploadView, StaffDocumentDeleteView, StaffActivateDeactivateView, CustomLoginView

urlpatterns = [
    
    path("login/", CustomLoginView.as_view(), name="login"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("logout/", TokenBlacklistView.as_view(), name="logout"),

    path("register/", StaffRegistrationView.as_view(), name="staff-register"),
    path("staff/", StaffListView.as_view(), name="staff-list"),
    path("staff/<int:pk>/", StaffDetailView.as_view(), name="staff-detail"),
    path("staff/<int:pk>/status/", StaffActivateDeactivateView.as_view(), name="staff-status"),

    path("staff/<int:staff_id>/documents/", StaffDocumentUploadView.as_view(), name="staff-document-upload"),
    path("documents/<int:document_id>/", StaffDocumentDeleteView.as_view(), name="staff-document-delete"),
]
