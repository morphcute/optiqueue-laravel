<?php

namespace App\Http\Controllers\Api;

use App\Models\LoginSetting;
use App\Models\NewsFlashItem;
use App\Models\Video;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class QueueDisplaySseController
{
    public function __invoke(
        Request $request,
        QueueDisplayCallsController $callsController,
        QueueDepartmentTicketsController $ticketsController
    ): StreamedResponse {
        @set_time_limit(0);
        @ini_set('zlib.output_compression', '0');
        @ini_set('output_buffering', 'off');
        @ini_set('implicit_flush', '1');
        @ob_end_flush();
        @ob_implicit_flush(true);

        $response = new StreamedResponse(function () use ($request, $callsController, $ticketsController) {
            $lastCallsAt = 0;
            $lastTicketsAt = 0;
            $lastVideosAt = 0;
            $lastNewsAt = 0;
            $lastSettingsAt = 0;
            $lastBreakStatusAt = 0;

            while (true) {
                if (connection_aborted()) {
                    break;
                }

                $now = time();

                if ($now - $lastCallsAt >= 1) {
                    $payload = $callsController($request)->getData(true);
                    $this->sendEvent('calls', $payload);
                    $lastCallsAt = $now;
                }

                if ($now - $lastTicketsAt >= 2) {
                    $payload = $ticketsController()->getData(true);
                    $this->sendEvent('department_tickets', $payload);
                    $lastTicketsAt = $now;
                }

                if ($now - $lastBreakStatusAt >= 2) {
                    $counters = \App\Models\Counter::query()
                        ->orderBy('name')
                        ->get(['id', 'name', 'is_on_break', 'break_start_time', 'break_end_time', 'break_reason']);
                    
                    $breakStatus = [];
                    foreach ($counters as $counter) {
                        $isOnBreak = (bool) $counter->is_on_break;
                        $breakTimeRemaining = '';
                        
                        if ($isOnBreak && $counter->break_end_time) {
                            $nowUtc = now('UTC');
                            if ($counter->break_end_time->gt($nowUtc)) {
                                $diff = $counter->break_end_time->diff($nowUtc);
                                $mins = $diff->i + ($diff->h * 60);
                                $secs = $diff->s;
                                $breakTimeRemaining = sprintf('%d:%02d', $mins, $secs);
                            }
                        }
                        
                        $breakStatus[] = [
                            'counterId' => $counter->id,
                            'counterName' => $counter->name,
                            'isOnBreak' => $isOnBreak,
                            'breakReason' => null, // Don't send database break reason
                            'breakEndTime' => $counter->break_end_time?->toISOString(),
                        ];
                    }
                    
                    $this->sendEvent('break_status', [
                        'status' => 'success',
                        'breaks' => $breakStatus,
                    ]);
                    $lastBreakStatusAt = $now;
                }

                if ($now - $lastVideosAt >= 3) {
                    $videos = Video::query()->orderByDesc('id')->get();
                    $this->sendEvent('videos', [
                        'videos' => $videos->map(fn (Video $v) => [
                            'id' => (int) $v->id,
                            'title' => (string) $v->title,
                            'url' => (string) $v->url,
                            'isLoop' => $v->is_loop ? 1 : 0,
                            'isSelected' => $v->is_selected ? 1 : 0,
                        ])->values()->all(),
                    ]);
                    $lastVideosAt = $now;
                }

                if ($now - $lastNewsAt >= 3) {
                    $settings = LoginSetting::query()->find(1)?->settings ?? [];
                    $enabled = (bool) ($settings['newsFlashEnabled'] ?? false);
                    $items = NewsFlashItem::query()->orderBy('order')->orderByDesc('created_at')->get();
                    $this->sendEvent('news', [
                        'enabled' => $enabled,
                        'items' => $items,
                    ]);
                    $lastNewsAt = $now;
                }

                if ($now - $lastSettingsAt >= 5) {
                    $settings = LoginSetting::query()->find(1)?->settings ?? [];
                    $layoutRaw = (string) ($settings['displayLayout'] ?? 'design1');
                    $layout = match (true) {
                        in_array($layoutRaw, ['design1', 'design2', 'design3', 'design4'], true) => $layoutRaw,
                        in_array($layoutRaw, ['1', '2', '3', '4'], true) => 'design'.$layoutRaw,
                        default => 'design1',
                    };
                    $voice = (string) ($settings['announcementVoice'] ?? '');
                    $volumeStored = (float) ($settings['videoVolume'] ?? 0.7);
                    $volumePercent = (int) round(max(0, min(1, $volumeStored)) * 100);

                    $this->sendEvent('settings', [
                        'displayLayout' => $layout,
                        'announcementVoice' => $voice,
                        'videoVolume' => $volumePercent,
                    ]);
                    $lastSettingsAt = $now;
                }

                echo ": ping\n\n";
                flush();
                usleep(250000);
            }
        });

        $response->headers->set('Content-Type', 'text/event-stream');
        $response->headers->set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        $response->headers->set('Connection', 'keep-alive');

        return $response;
    }

    private function sendEvent(string $event, mixed $data): void
    {
        echo "event: {$event}\n";
        echo 'data: '.json_encode($data)."\n\n";
        flush();
    }
}
