from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("restaurant", "0002_alter_restaurant_options_and_more")]

    operations = [
        migrations.AddField(model_name="restaurantsettings", name="online_ordering_enabled", field=models.BooleanField(default=True)),
        migrations.AddField(model_name="restaurantsettings", name="customer_ordering_available", field=models.BooleanField(default=True)),
        migrations.AddField(model_name="restaurantsettings", name="new_order_sound", field=models.BooleanField(default=True)),
        migrations.AddField(model_name="restaurantsettings", name="waiter_call_alerts", field=models.BooleanField(default=True)),
        migrations.AddField(model_name="restaurantsettings", name="kitchen_notifications", field=models.BooleanField(default=True)),
        migrations.AddField(model_name="restaurantsettings", name="reservation_notifications", field=models.BooleanField(default=True)),
    ]
