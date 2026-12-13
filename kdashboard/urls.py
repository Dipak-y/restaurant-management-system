from django.urls import path

from .views import OrdersView, MyDocumentView, MyProfileView

urlpatterns = [
    path("overview/", OrdersView.as_view(), name="kitchen-overview"),
    path("me/", MyProfileView.as_view(), name="kitchen-me"),
    path("me/documents/", MyDocumentView.as_view(), name="kitchen-document-upload"),
    path("me/documents/<int:pk>/", MyDocumentView.as_view(), name="kitchen-document-download"),
]