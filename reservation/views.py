
from rest_framework import generics
from rest_framework.permissions import AllowAny

from accounts.permissions import IsAdminOrManager
from .models import Reservation
from .serializers import ReservationSerializer


# Customer creates a reservation
class ReservationCreateView(generics.CreateAPIView):
    queryset = Reservation.objects.all()
    serializer_class = ReservationSerializer
    permission_classes = [AllowAny]


# Admin/Manager views all reservations
class ReservationListView(generics.ListAPIView):
    serializer_class = ReservationSerializer
    permission_classes = [IsAdminOrManager]

    def get_queryset(self):
        return (
            Reservation.objects
            .select_related("table")
            .order_by("-reservation_date", "-reservation_time")
        )


# Admin/Manager views and updates reservations
class ReservationDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = ReservationSerializer
    permission_classes = [IsAdminOrManager]

    def get_queryset(self):
        return Reservation.objects.select_related("table").all()
