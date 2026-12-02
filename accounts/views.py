
from rest_framework import generics
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from django.shortcuts import get_object_or_404

from .models import StaffProfile, StaffDocument
from .permissions import IsAdminOrManager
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


# Staff login
class CustomLoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
