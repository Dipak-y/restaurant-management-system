
from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone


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
    must_change_password = models.BooleanField(default=False)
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


class StaffAttendance(models.Model):
    STATUS_CHOICES = [("PRESENT", "Present"), ("LATE", "Late"), ("MISSED_CLOCK_OUT", "Missed clock-out")]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="attendance_records")
    staff_name = models.CharField(max_length=300, blank=True)
    staff_role = models.CharField(max_length=20, blank=True)
    date = models.DateField(default=timezone.localdate)
    clock_in = models.DateTimeField()
    clock_out = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="PRESENT")
    class Meta:
        ordering = ["-clock_in"]
        constraints = [models.UniqueConstraint(fields=["user", "date"], name="one_attendance_per_staff_day")]


class SecurityActivity(models.Model):
    user = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name="security_activity")
    username = models.CharField(max_length=150, blank=True)
    action = models.CharField(max_length=40)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    details = models.JSONField(default=dict, blank=True)
    class Meta:
        ordering = ["-created_at"]


class StaffWorkSession(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="work_sessions")
    attendance = models.ForeignKey(StaffAttendance, on_delete=models.CASCADE, related_name="sessions")
    refresh_jti = models.CharField(max_length=255, unique=True)
    login_at = models.DateTimeField(auto_now_add=True)
    logout_at = models.DateTimeField(null=True, blank=True)
    class Meta:
        ordering = ["-login_at"]
