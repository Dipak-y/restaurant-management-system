
from django.db import models
from django.contrib.auth.models import User


class StaffProfile(models.Model):

    ROLE_CHOICES = [
        ("MANAGER", "Manager"),
        ("WAITER", "Waiter"),
        ("KITCHEN", "Kitchen"),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="staff_profile")

    role = models.CharField(max_length=20, choices=ROLE_CHOICES)
    phone = models.CharField(max_length=20, blank=True)

    profile_image = models.ImageField(upload_to="staff/profile_images/", blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.role}"


class StaffDocument(models.Model):

    staff = models.ForeignKey(StaffProfile, on_delete=models.CASCADE, related_name="documents")
    title = models.CharField(max_length=150)
    file = models.FileField(upload_to="staff/documents/")

    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.staff.user.username} - {self.title}"
