from django.conf import settings
from django.db import models

from table.models import DinningTable


class WaiterCall(models.Model):
    table = models.ForeignKey(DinningTable, on_delete=models.CASCADE, related_name="waiter_calls")
    created_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    resolved_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)

    class Meta:
        ordering = ["created_at"]