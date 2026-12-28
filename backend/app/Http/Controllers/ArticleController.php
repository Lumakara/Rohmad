<?php

namespace App\Http\Controllers;

use App\Models\Article;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ArticleController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(
            Article::where('status', 'publish')
                ->orderByDesc('published_at')
                ->get()
        );
    }

    public function show(string $article): JsonResponse
    {
        $item = Article::where('status', 'publish')->where('slug', $article)->first();

        return $item ? response()->json($item) : response()->json(['message' => 'Artikel tidak ditemukan'], 404);
    }
}
