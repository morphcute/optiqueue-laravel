<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class AnalyticsController
{
    public function daily(Request $request): JsonResponse
    {
        $tz = 'Asia/Manila';
        $offset = '+08:00';
        $nowManila = now($tz);

        $year = (int) $request->query('year', $nowManila->year);
        $week = (int) $request->query('week', $nowManila->isoWeek());
        $week = max(1, min(53, $week));

        $mondayManila = $nowManila
            ->copy()
            ->setISODate($year, $week)
            ->startOfWeek(Carbon::MONDAY)
            ->startOfDay();

        $sundayManila = $mondayManila
            ->copy()
            ->endOfWeek(Carbon::SUNDAY)
            ->endOfDay();

        $startUtc = $mondayManila->copy()->timezone('UTC');
        $endUtc = $sundayManila->copy()->timezone('UTC');

        $queueDayExpr = "DATE(CONVERT_TZ(created_datetime, '+00:00', '{$offset}'))";
        $calledDayExpr = "DATE(CONVERT_TZ(c.called_datetime, '+00:00', '{$offset}'))";

        $totals = DB::table('queues')
            ->whereBetween('created_datetime', [$startUtc, $endUtc])
            ->selectRaw("{$queueDayExpr} as d, COUNT(*) as total")
            ->groupBy('d')
            ->pluck('total', 'd')
            ->all();

        $served = DB::table('queues')
            ->whereBetween('created_datetime', [$startUtc, $endUtc])
            ->where('called', 1)
            ->selectRaw("{$queueDayExpr} as d, COUNT(*) as total")
            ->groupBy('d')
            ->pluck('total', 'd')
            ->all();

        $missed = DB::table('queues')
            ->whereBetween('created_datetime', [$startUtc, $endUtc])
            ->where('missed', 1)
            ->selectRaw("{$queueDayExpr} as d, COUNT(*) as total")
            ->groupBy('d')
            ->pluck('total', 'd')
            ->all();

        $avgWait = DB::table('calls as c')
            ->join('queues as q', 'q.id', '=', 'c.queue_id')
            ->whereBetween('c.called_datetime', [$startUtc, $endUtc])
            ->selectRaw("{$calledDayExpr} as d, AVG(TIMESTAMPDIFF(SECOND, q.created_datetime, c.called_datetime)) as avgSeconds")
            ->groupBy('d')
            ->pluck('avgSeconds', 'd')
            ->all();

        $peakBuckets = DB::table('queues')
            ->whereBetween('created_datetime', [$startUtc, $endUtc])
            ->selectRaw("{$queueDayExpr} as d, FLOOR(HOUR(CONVERT_TZ(created_datetime, '+00:00', '{$offset}')) / 2) * 2 as h, COUNT(*) as total")
            ->groupBy('d', 'h')
            ->get();

        $peakByDay = [];
        foreach ($peakBuckets as $row) {
            $d = (string) $row->d;
            $h = (int) $row->h;
            $total = (int) $row->total;
            if (!isset($peakByDay[$d]) || $total > $peakByDay[$d]['total']) {
                $peakByDay[$d] = ['h' => $h, 'total' => $total];
            }
        }

        $data = [];
        for ($i = 0; $i < 7; $i += 1) {
            $date = $mondayManila->copy()->addDays($i);
            $d = $date->toDateString();
            $count = (int) ($totals[$d] ?? 0);
            $servedCount = (int) ($served[$d] ?? 0);
            $missedCount = (int) ($missed[$d] ?? 0);
            $avgWaitMinutes = $count > 0 ? (int) round(((float) ($avgWait[$d] ?? 0)) / 60) : 0;
            $successRate = $count > 0 ? (int) round(($servedCount / $count) * 100) : 0;
            $peakHour = $count > 0 && isset($peakByDay[$d])
                ? $this->formatHourRange((int) $peakByDay[$d]['h'], $tz)
                : '—';

            $data[] = [
                'day' => $date->format('D'),
                'date' => $d,
                'count' => $count,
                'served' => $servedCount,
                'missed' => $missedCount,
                'successRate' => $successRate,
                'avgWaitMinutes' => $avgWaitMinutes,
                'peakHour' => $peakHour,
            ];
        }

        $legacyDays = array_map(fn ($r) => [
            'date' => $r['date'],
            'totalTickets' => $r['count'],
            'served' => $r['served'],
            'missed' => $r['missed'],
            'avgWaitMinutes' => $r['avgWaitMinutes'],
        ], $data);

        return response()->json([
            'status' => 'success',
            'data' => $data,
            'days' => $legacyDays,
            'meta' => [
                'year' => $year,
                'week' => $week,
                'start' => $mondayManila->toDateString(),
                'end' => $sundayManila->toDateString(),
            ],
        ]);
    }

    public function monthly(Request $request): JsonResponse
    {
        $tz = 'Asia/Manila';
        $offset = '+08:00';
        $nowManila = now($tz);
        $year = (int) $request->query('year', $nowManila->year);

        $startManila = $nowManila->copy()->setYear($year)->startOfYear()->startOfDay();
        $endManila = $startManila->copy()->endOfYear()->endOfDay();

        $startUtc = $startManila->copy()->timezone('UTC');
        $endUtc = $endManila->copy()->timezone('UTC');

        $queueMonthExpr = "MONTH(CONVERT_TZ(created_datetime, '+00:00', '{$offset}'))";
        $calledMonthExpr = "MONTH(CONVERT_TZ(c.called_datetime, '+00:00', '{$offset}'))";

        $totals = DB::table('queues')
            ->whereBetween('created_datetime', [$startUtc, $endUtc])
            ->selectRaw("{$queueMonthExpr} as m, COUNT(*) as total")
            ->groupBy('m')
            ->pluck('total', 'm')
            ->all();

        $served = DB::table('queues')
            ->whereBetween('created_datetime', [$startUtc, $endUtc])
            ->where('called', 1)
            ->selectRaw("{$queueMonthExpr} as m, COUNT(*) as total")
            ->groupBy('m')
            ->pluck('total', 'm')
            ->all();

        $missed = DB::table('queues')
            ->whereBetween('created_datetime', [$startUtc, $endUtc])
            ->where('missed', 1)
            ->selectRaw("{$queueMonthExpr} as m, COUNT(*) as total")
            ->groupBy('m')
            ->pluck('total', 'm')
            ->all();

        $avgWait = DB::table('calls as c')
            ->join('queues as q', 'q.id', '=', 'c.queue_id')
            ->whereBetween('c.called_datetime', [$startUtc, $endUtc])
            ->selectRaw("{$calledMonthExpr} as m, AVG(TIMESTAMPDIFF(SECOND, q.created_datetime, c.called_datetime)) as avgSeconds")
            ->groupBy('m')
            ->pluck('avgSeconds', 'm')
            ->all();

        $peakBuckets = DB::table('queues')
            ->whereBetween('created_datetime', [$startUtc, $endUtc])
            ->selectRaw("{$queueMonthExpr} as m, FLOOR(HOUR(CONVERT_TZ(created_datetime, '+00:00', '{$offset}')) / 2) * 2 as h, COUNT(*) as total")
            ->groupBy('m', 'h')
            ->get();

        $peakByMonth = [];
        foreach ($peakBuckets as $row) {
            $m = (int) $row->m;
            $h = (int) $row->h;
            $total = (int) $row->total;
            if (!isset($peakByMonth[$m]) || $total > $peakByMonth[$m]['total']) {
                $peakByMonth[$m] = ['h' => $h, 'total' => $total];
            }
        }

        $data = [];
        for ($m = 1; $m <= 12; $m += 1) {
            $count = (int) ($totals[$m] ?? 0);
            $servedCount = (int) ($served[$m] ?? 0);
            $missedCount = (int) ($missed[$m] ?? 0);
            $avgWaitMinutes = $count > 0 ? (int) round(((float) ($avgWait[$m] ?? 0)) / 60) : 0;
            $successRate = $count > 0 ? (int) round(($servedCount / $count) * 100) : 0;
            $peakHour = $count > 0 && isset($peakByMonth[$m])
                ? $this->formatHourRange((int) $peakByMonth[$m]['h'], $tz)
                : '—';

            $monthName = $startManila->copy()->setMonth($m)->format('F');

            $data[] = [
                'month' => $monthName,
                'month_num' => $m,
                'count' => $count,
                'served' => $servedCount,
                'missed' => $missedCount,
                'successRate' => $successRate,
                'avgWaitMinutes' => $avgWaitMinutes,
                'peakHour' => $peakHour,
            ];
        }

        $legacyMonths = array_map(fn ($r) => [
            'month' => sprintf('%04d-%02d', $year, (int) $r['month_num']),
            'totalTickets' => $r['count'],
            'served' => $r['served'],
            'missed' => $r['missed'],
            'avgWaitMinutes' => $r['avgWaitMinutes'],
        ], $data);

        return response()->json([
            'status' => 'success',
            'data' => $data,
            'months' => $legacyMonths,
            'meta' => [
                'year' => $year,
            ],
        ]);
    }

    private function formatHourRange(int $startHour, string $tz): string
    {
        $s = now($tz)->copy()->setTime($startHour, 0, 0);
        $e = $s->copy()->addHours(2);
        return $s->format('g A').'-'.$e->format('g A');
    }
}
