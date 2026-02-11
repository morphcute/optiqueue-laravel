<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotImplementedController
{
    public function handle(Request $request): JsonResponse
    {
        return response()->json(
            [
                'status' => 'error',
                'message' => 'Not implemented in Laravel migration scaffold.',
                'method' => $request->method(),
                'path' => '/'.$request->path(),
            ],
            501
        );
    }
}

