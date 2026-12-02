
from rest_framework import generics
from rest_framework.permissions import AllowAny

from .models import DinningTable
from .serializers import (
    DinningTableSerializer,
    PublicTableSerializer,
)
from accounts.permissions import IsAdminOrManager


# Admin: List all tables and create new tables
class DinningTableListView(generics.ListCreateAPIView):
    serializer_class = DinningTableSerializer
    permission_classes = [IsAdminOrManager]

    def get_queryset(self):
        return DinningTable.objects.all().order_by("table_number")


# Admin: View, edit and delete individual tables
class DinningTableDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = DinningTableSerializer
    permission_classes = [IsAdminOrManager]

    def get_queryset(self):
        return DinningTable.objects.all()


# Customer: Look up a table using its QR token
class TableQRLookupView(generics.RetrieveAPIView):
    serializer_class = PublicTableSerializer
    lookup_field = "qr_token"
    lookup_url_kwarg = "qr_token"
    permission_classes = [AllowAny]

    def get_queryset(self):
        return DinningTable.objects.filter(is_active=True)
