<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ChatConversation;
use App\Models\ChatMessage;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ChatController extends Controller
{
    private function touchUserPresence($user): void
    {
        if (! $user) return;
        try {
            if (! Schema::hasColumn('users', 'last_seen_at')) return;
            $user->last_seen_at = now();
            $user->save();
        } catch (QueryException) {
        }
    }

    public function index()
    {
        // This is for the Inertia page load
        return Inertia::render('Chat/Index');
    }

    public function conversations(Request $request): JsonResponse
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        $unreadSenderType = $user->role === 'Student' ? 'staff' : 'student';
        $query = ChatConversation::query()
            ->with(['student:id,name,email,last_seen_at', 'service:id,name,prefix'])
            ->withCount(['messages as unread_count' => function ($q) use ($unreadSenderType) {
                $q->where('is_read', false)->where('sender_type', $unreadSenderType);
            }])
            ->orderByDesc('last_message_at');

        if ($user->role === 'Student') {
            $query->where('student_id', $user->id);
        }

        // Filter by status
        if ($request->has('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        // Search functionality
        if ($request->has('search') && $request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->whereHas('student', function ($sq) use ($search) {
                    $sq->where('name', 'like', "%{$search}%")
                       ->orWhere('email', 'like', "%{$search}%");
                })
                ->orWhereHas('service', function ($sq) use ($search) {
                    $sq->where('name', 'like', "%{$search}%");
                })
                ->orWhere('subject', 'like', "%{$search}%")
                ->orWhereHas('messages', function ($sq) use ($search) {
                    $sq->where('message', 'like', "%{$search}%");
                });
            });
        }

        $conversations = $query->limit(50)->get()->map(function ($conv) {
            // Get the last message
            $lastMsg = $conv->messages()->latest()->first();
            $preview = null;
            $previewAttachments = [];
            if ($lastMsg) {
                $preview = trim((string) ($lastMsg->message ?? ''));
                $previewAttachments = $lastMsg->attachments ?? [];
                if ($preview === '' && is_array($previewAttachments) && count($previewAttachments) > 0) {
                    $firstType = $previewAttachments[0]['type'] ?? null;
                    if ($firstType === 'voice') {
                        $preview = 'Voice message';
                    } elseif ($firstType === 'image') {
                        $preview = 'Image';
                    } else {
                        $preview = 'Attachment';
                    }
                }
            }

            return [
                'id' => $conv->id,
                'serviceId' => $conv->service_id,
                'subject' => $conv->subject,
                'status' => $conv->status,
                'lastMessageAt' => $conv->last_message_at?->toISOString(),
                'createdAt' => $conv->created_at?->toISOString(),
                'service' => [
                    'Name' => $conv->service ? $conv->service->name : null,
                    'Prefix' => $conv->service ? $conv->service->prefix : null,
                ],
                'student' => [
                    'Id' => $conv->student ? $conv->student->id : null,
                    'Name' => $conv->student ? $conv->student->name : null,
                    'Email' => $conv->student ? $conv->student->email : null,
                    'LastSeenAt' => $conv->student?->last_seen_at?->toISOString(),
                ],
                'messages' => $lastMsg ? [[
                    'message' => $preview,
                    'createdAt' => $lastMsg->created_at?->toISOString(),
                    'attachments' => $previewAttachments,
                ]] : [],
                '_count' => [
                    'messages' => $conv->unread_count
                ]
            ];
        });

        return response()->json($conversations);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        $unreadSenderType = $user->role === 'Student' ? 'staff' : 'student';

        $q = ChatMessage::query()
            ->where('is_read', false)
            ->where('sender_type', $unreadSenderType);

        if ($user->role === 'Student') {
            $q->whereHas('conversation', function ($cq) use ($user) {
                $cq->where('student_id', $user->id);
            });
        }

        return response()->json(['unread' => (int) $q->count()]);
    }

    public function unreadSse(Request $request): StreamedResponse
    {
        $user = Auth::user();
        if (!$user) {
            abort(401);
        }

        @set_time_limit(0);
        @ini_set('zlib.output_compression', '0');
        @ini_set('output_buffering', 'off');
        @ini_set('implicit_flush', '1');
        @ob_end_flush();
        @ob_implicit_flush(true);

        $unreadSenderType = $user->role === 'Student' ? 'staff' : 'student';

        $response = new StreamedResponse(function () use ($user, $unreadSenderType) {
            if (function_exists('session_write_close')) {
                @session_write_close();
            }

            $lastSent = null;
            $lastSentAt = 0;
            $startedAt = time();

            while (true) {
                if (connection_aborted()) {
                    break;
                }

                $now = time();
                if ($now - $startedAt >= 25) {
                    break;
                }

                if ($now - $lastSentAt >= 2) {
                    $q = ChatMessage::query()
                        ->where('is_read', false)
                        ->where('sender_type', $unreadSenderType);

                    if ($user->role === 'Student') {
                        $q->whereHas('conversation', function ($cq) use ($user) {
                            $cq->where('student_id', $user->id);
                        });
                    }

                    $count = (int) $q->count();

                    if ($lastSent === null || $count !== $lastSent) {
                        echo "event: unread\n";
                        echo 'data: ' . json_encode(['unread' => $count]) . "\n\n";
                        flush();
                        $lastSent = $count;
                    }

                    $lastSentAt = $now;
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

    public function conversation($id): JsonResponse
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        $conv = ChatConversation::with(['student', 'service'])->find($id);
        
        if (!$conv) {
            return response()->json(['error' => 'Conversation not found'], 404);
        }

        if ($user->role === 'Student' && (int) $conv->student_id !== (int) $user->id) {
            return response()->json(['error' => 'Forbidden'], 403);
        }

        $markReadSenderType = $user->role === 'Student' ? 'staff' : 'student';

        // Mark messages as read (messages from the other party)
        ChatMessage::where('conversation_id', $id)
            ->where('sender_type', $markReadSenderType)
            ->where('is_read', false)
            ->update(['is_read' => true, 'read_at' => now()]);

        $messages = ChatMessage::where('conversation_id', $id)
            ->with('sender:id,name,role')
            ->orderBy('created_at', 'asc')
            ->get()
            ->map(function ($msg) {
                return [
                    'id' => $msg->id,
                    'message' => $msg->message,
                    'senderType' => $msg->sender_type,
                    'createdAt' => $msg->created_at?->toISOString(),
                    'sender' => [
                        'Name' => $msg->sender ? $msg->sender->name : 'Unknown',
                        'Role' => $msg->sender ? $msg->sender->role : 'Unknown',
                    ],
                    'isRead' => $msg->is_read,
                    'attachments' => $msg->attachments ?? [],
                    'reactions' => $msg->reactions ?? [],
                ];
            });

        return response()->json([
            'conversation' => $conv,
            'messages' => $messages
        ]);
    }

    public function send(Request $request): JsonResponse
    {
        $request->validate([
            'conversationId' => 'required|exists:chat_conversations,id',
            'message' => 'nullable|string',
            'attachments' => 'nullable|array',
        ]);

        if (empty($request->message) && empty($request->attachments)) {
            return response()->json(['error' => 'Message or attachment required'], 400);
        }

        $user = Auth::user();
        if (!$user) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }
        $this->touchUserPresence($user);

        $senderType = $user->role === 'Student' ? 'student' : 'staff';
        $conv = ChatConversation::find($request->conversationId);
        if (!$conv) {
            return response()->json(['error' => 'Conversation not found'], 404);
        }
        if ($senderType === 'student' && (int) $conv->student_id !== (int) $user->id) {
            return response()->json(['error' => 'Forbidden'], 403);
        }
        
        $msg = ChatMessage::create([
            'conversation_id' => $request->conversationId,
            'sender_id' => $user->id,
            'sender_type' => $senderType,
            'message' => $request->message ?? '',
            'attachments' => $request->attachments,
            'is_read' => false,
            'created_at' => now(),
        ]);

        // Update conversation timestamp
        ChatConversation::where('id', $request->conversationId)
            ->update(['last_message_at' => now()]);

        return response()->json(['status' => 'success', 'message' => $msg]);
    }

    public function start(Request $request): JsonResponse
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        $request->validate([
            'serviceId' => 'required|exists:services,id',
            'subject' => 'required|string|max:255',
            'message' => 'required|string',
        ]);

        if ($user->role !== 'Student') {
            return response()->json(['error' => 'Forbidden'], 403);
        }
        $this->touchUserPresence($user);

        $conv = ChatConversation::create([
            'student_id' => $user->id,
            'service_id' => $request->serviceId,
            'subject' => $request->subject,
            'status' => 'open',
            'priority' => 'normal',
            'last_message_at' => now(),
        ]);

        ChatMessage::create([
            'conversation_id' => $conv->id,
            'sender_id' => $user->id,
            'sender_type' => 'student',
            'message' => $request->message,
            'attachments' => [],
            'is_read' => false,
            'created_at' => now(),
        ]);

        return response()->json(['status' => 'success', 'conversation' => ['id' => $conv->id]]);
    }

    public function close(Request $request): JsonResponse
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        $request->validate([
            'conversationId' => 'required|exists:chat_conversations,id',
        ]);

        $conv = ChatConversation::find($request->conversationId);
        if (!$conv) {
            return response()->json(['error' => 'Conversation not found'], 404);
        }

        if ($user->role === 'Student' && (int) $conv->student_id !== (int) $user->id) {
            return response()->json(['error' => 'Forbidden'], 403);
        }

        $conv->update(['status' => 'closed']);

        return response()->json(['status' => 'success']);
    }

    public function updateStatus(Request $request, $id): JsonResponse
    {
        $request->validate([
            'status' => 'required|in:open,pending,resolved,closed'
        ]);

        $conv = ChatConversation::find($id);
        if (!$conv) {
            return response()->json(['error' => 'Conversation not found'], 404);
        }

        $conv->update(['status' => $request->status]);

        return response()->json(['status' => 'success']);
    }

    public function react(Request $request, $id): JsonResponse
    {
        $request->validate(['emoji' => 'required|string']);
        
        $msg = ChatMessage::find($id);
        if (!$msg) {
            return response()->json(['error' => 'Message not found'], 404);
        }

        $reactions = $msg->reactions ?? [];
        $emoji = $request->emoji;
        $user = Auth::user()->name; // Use name for simplicity

        $found = false;
        foreach ($reactions as &$r) {
            if ($r['emoji'] === $emoji) {
                if (!in_array($user, $r['users'])) {
                    $r['count']++;
                    $r['users'][] = $user;
                }
                $found = true;
                break;
            }
        }

        if (!$found) {
            $reactions[] = [
                'emoji' => $emoji,
                'count' => 1,
                'users' => [$user]
            ];
        }

        $msg->update(['reactions' => $reactions]);

        return response()->json(['status' => 'success']);
    }
}
