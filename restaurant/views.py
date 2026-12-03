
from rest_framework import generics
from rest_framework.permissions import AllowAny

from accounts.permissions import IsAdminOrManager

from .models import Restaurant, OperatingHours, RestaurantSettings
from .serializers import RestaurantSerializer, OperatingHoursSerializer, RestaurantSettingsSerializer


class AdminUpdatePermissionMixin:
    def get_permissions(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return [AllowAny()]

        return [IsAdminOrManager()]


class RestaurantDetailView(
    AdminUpdatePermissionMixin,
    generics.RetrieveUpdateAPIView
):
    queryset = Restaurant.objects.filter(is_active=True)
    serializer_class = RestaurantSerializer


class OperatingHoursListView(generics.ListAPIView):
    queryset = OperatingHours.objects.all()
    serializer_class = OperatingHoursSerializer


class RestaurantSettingsView(
    AdminUpdatePermissionMixin,
    generics.RetrieveUpdateAPIView
):
    queryset = RestaurantSettings.objects.select_related("restaurant").filter(
        restaurant__is_active=True
    )
    serializer_class = RestaurantSettingsSerializer




class OperatingHoursDetailView(
    AdminUpdatePermissionMixin,
    generics.RetrieveUpdateAPIView
):
    queryset = OperatingHours.objects.all()
    serializer_class = OperatingHoursSerializer
