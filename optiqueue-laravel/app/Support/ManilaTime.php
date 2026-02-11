<?php

namespace App\Support;

use Carbon\CarbonImmutable;

class ManilaTime
{
    public static function now(): CarbonImmutable
    {
        return CarbonImmutable::now('Asia/Manila');
    }

    /**
     * @return array{0: CarbonImmutable, 1: CarbonImmutable}
     */
    public static function dayBoundsUtc(?CarbonImmutable $at = null): array
    {
        $manila = ($at ?? self::now())->setTimezone('Asia/Manila');

        $startManila = $manila->startOfDay();
        $endManila = $manila->endOfDay();

        return [$startManila->setTimezone('UTC'), $endManila->setTimezone('UTC')];
    }
}

