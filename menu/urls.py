
from django.urls import path

from .views import (
    CategoryListView,
    MenuItemListView,
    MenuItemDetailView,
    AdminCategoryListCreateView,
    AdminCategoryDetailView,
    AdminMenuItemListCreateView,
    AdminMenuItemDetailView,
)

urlpatterns = [
    # Public customer APIs
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path("items/", MenuItemListView.as_view(), name="menu-item-list"),
    path("items/<int:pk>/", MenuItemDetailView.as_view(), name="menu-item-detail"),

    # Admin and manager APIs
    path("admin/categories/", AdminCategoryListCreateView.as_view(), name="admin-category-list"),
    path("admin/categories/<int:pk>/", AdminCategoryDetailView.as_view(), name="admin-category-detail"),

    path("admin/items/", AdminMenuItemListCreateView.as_view(), name="admin-menu-item-list"),
    path("admin/items/<int:pk>/", AdminMenuItemDetailView.as_view(), name="admin-menu-item-detail"),
]
