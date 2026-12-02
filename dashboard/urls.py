from django.urls import path
from dashboard.views import DashboardOverviewView, OrdersView


urlpatterns = [
    path("overview/", DashboardOverviewView.as_view(), name="dashboard-overview"),
    path("orders/", OrdersView.as_view(), name="dashboard-orders"),
]