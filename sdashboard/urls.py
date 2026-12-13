from django.urls import path

from .views import FloorView, MyDocumentView, MyProfileView, ResolveCallView

urlpatterns = [
    path("floor/", FloorView.as_view(), name="staff-floor"),
    path("calls/<int:pk>/resolve/", ResolveCallView.as_view(), name="staff-call-resolve"),
    path("me/", MyProfileView.as_view(), name="staff-me"),
    path("me/documents/", MyDocumentView.as_view(), name="staff-document-upload"),
    path("me/documents/<int:pk>/", MyDocumentView.as_view(), name="staff-document-download"),
]