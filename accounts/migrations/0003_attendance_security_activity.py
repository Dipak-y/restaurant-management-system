import django.utils.timezone
from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("accounts", "0002_staffprofile_profile_image_alter_staffprofile_role_and_more"),
    ]

    operations = [
        migrations.AddField(model_name="staffprofile", name="must_change_password", field=models.BooleanField(default=False)),
        migrations.CreateModel(
            name="StaffAttendance",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("date", models.DateField(default=django.utils.timezone.localdate)),
                ("staff_name", models.CharField(blank=True, max_length=300)),
                ("staff_role", models.CharField(blank=True, max_length=20)),
                ("clock_in", models.DateTimeField()),
                ("clock_out", models.DateTimeField(blank=True, null=True)),
                ("status", models.CharField(choices=[("PRESENT", "Present"), ("LATE", "Late"), ("MISSED_CLOCK_OUT", "Missed clock-out")], default="PRESENT", max_length=20)),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="attendance_records", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["-clock_in"]},
        ),
        migrations.AddConstraint(
            model_name="staffattendance",
            constraint=models.UniqueConstraint(fields=("user", "date"), name="one_attendance_per_staff_day"),
        ),
        migrations.CreateModel(
            name="SecurityActivity",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("username", models.CharField(blank=True, max_length=150)),
                ("action", models.CharField(max_length=40)),
                ("ip_address", models.GenericIPAddressField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("details", models.JSONField(blank=True, default=dict)),
                ("user", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="security_activity", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["-created_at"]},
        ),
        migrations.CreateModel(
            name="StaffWorkSession",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("refresh_jti", models.CharField(max_length=255, unique=True)),
                ("login_at", models.DateTimeField(auto_now_add=True)),
                ("logout_at", models.DateTimeField(blank=True, null=True)),
                ("attendance", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="sessions", to="accounts.staffattendance")),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="work_sessions", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["-login_at"]},
        ),
    ]
