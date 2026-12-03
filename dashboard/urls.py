from django.urls import path
from dashboard.views import DashboardOverviewView, OrdersView, DashboardSalesView


urlpatterns = [
    path("overview/", DashboardOverviewView.as_view(), name="dashboard-overview"),
    path("orders/", OrdersView.as_view(), name="dashboard-orders"),
    path("sales/", DashboardSalesView.as_view(), name="dashboard-sales"),
]