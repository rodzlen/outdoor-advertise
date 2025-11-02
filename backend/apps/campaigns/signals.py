from django.db.models.signals import post_save
from django.dispatch import receiver

from apps.medias.models import Option


@receiver(post_save, sender=Option)
def update_campaignmedia_price(sender, instance, **kwargs):
    for co in instance.campaign_options.filter(campaign_media__campaign__status="문의중"):
        media = co.campaign_media
        total = sum(c.option.price for c in media.campaign_medias.all())
        media.price = total * media.period_value
        media.save()
