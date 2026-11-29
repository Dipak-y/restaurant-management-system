
from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAuthenticated

from .models import Reservation
from .serializers import ReservationSerializer


# Customer creates a reservation
class ReservationCreateView(generics.CreateAPIView):
    queryset = Reservation.objects.all()
    serializer_class = ReservationSerializer
    permission_classes = [AllowAny]


# Show only active reservations
class ReservationListView(generics.ListAPIView):
    serializer_class = ReservationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Reservation.objects
            .filter(status__in=["PENDING", "CONFIRMED"])
            .select_related("table")
            .order_by("reservation_date", "reservation_time")
        )


# View and update a reservation
class ReservationDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = ReservationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Reservation.objects.select_related("table").all()
