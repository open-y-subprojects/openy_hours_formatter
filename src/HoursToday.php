<?php

namespace Drupal\openy_hours_formatter;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Datetime\DrupalDateTime;
use Drupal\Core\Security\TrustedCallbackInterface;

/**
 * Contains HoursToday class.
 */
class HoursToday implements TrustedCallbackInterface {

  /**
   * Constructs a HoursToday object.
   *
   * @param \Drupal\Component\Datetime\TimeInterface $time
   *   The time service.
   * @param \Drupal\Core\Config\ConfigFactoryInterface $configFactory
   *   The config factory.
   */
  public function __construct(
    protected TimeInterface $time,
    protected ConfigFactoryInterface $configFactory,
  ) {
  }

  /**
   * Get today hours.
   *
   * @return array
   *   Renderable array of today hours.
   */
  public function generateHoursToday() {
    $request_time = $this->time->getRequestTime();
    $hours = func_get_args();
    $days = [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ];
    $timezone = new \DateTimeZone($this->configFactory->get('system.date')->get('timezone')['default']);
    $date = DrupalDateTime::createFromTimestamp($request_time, $timezone);
    $today = $date->format('l');

    return [
      '#markup' => '<span class="today">' . $hours[array_search($today, $days)] . '</span>',
    ];
  }

  /**
   * {@inheritdoc}
   */
  public static function trustedCallbacks() {
    return ['generateHoursToday'];
  }

}
