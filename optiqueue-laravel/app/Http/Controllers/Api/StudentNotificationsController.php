<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ChatConversation;
use App\Models\ChatMessage;
use App\Models\StudentTicket;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Throwable;

class StudentNotificationsController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['error' => 'Unauthorized', 'notifications' => []], 401);
        }
        $notifications = [];

        try {
            // 1. Unread Chat Messages
            $conversations = ChatConversation::where('student_id', $user->id)->pluck('id');
            
            $unreadMessages = ChatMessage::whereIn('conversation_id', $conversations)
                ->where('sender_type', 'staff')
                ->where('is_read', false)
                ->with(['conversation.service', 'sender'])
                ->orderByDesc('created_at')
                ->take(5)
                ->get();

            foreach ($unreadMessages as $msg) {
                $notifications[] = [
                    'id' => 'chat-' . $msg->id,
                    'type' => 'chat',
                    'title' => 'New Message from Support',
                    'message' => $msg->message,
                    'link' => '/student/dashboard?chat=open&id=' . $msg->conversation_id,
                    'time' => $msg->created_at->toIso8601String(),
                    'priority' => 'normal',
                ];
            }
        } catch (Throwable $e) {
            // Ignore chat notification errors so dashboard doesn't break
        }

        // 2. Queue Updates (Called or Missed recently)
        // Check tickets updated in the last hour
        try {
            $recentTickets = StudentTicket::where('user_id', $user->id)
                ->whereIn('status', ['Called', 'Missed', 'Completed'])
                ->where('updated_at', '>=', now()->subHour())
                ->orderByDesc('updated_at')
                ->take(5)
                ->get();

            foreach ($recentTickets as $ticket) {
                $priority = $ticket->status === 'Missed' ? 'high' : 'normal';
                $title = "Ticket #{$ticket->ticket_number} Updated";
                $message = "Your ticket status is now: {$ticket->status}";
                
                if ($ticket->status === 'Called') {
                    $message = "Your ticket #{$ticket->ticket_number} is being called now!";
                    $priority = 'high';
                }

                $notifications[] = [
                    'id' => 'queue-' . $ticket->id,
                    'type' => 'queue',
                    'title' => $title,
                    'message' => $message,
                    'link' => '/ticket',
                    'time' => $ticket->updated_at->toIso8601String(),
                    'priority' => $priority,
                ];
            }
        } catch (Throwable $e) {
            // Ignore ticket notification errors
        }

        // Sort combined notifications by time desc
        usort($notifications, function ($a, $b) {
            return strtotime($b['time']) - strtotime($a['time']);
        });

        return response()->json([
            'notifications' => array_slice($notifications, 0, 10) // Limit to 10 total
        ]);
    }
}
