<?php
// Seed artikel publik dari data frontend (JSON) ke tabel articles.
$json = file_get_contents('/tmp/rohmad-articles.json');
$items = json_decode($json, true);
if (!is_array($items)) { echo "JSON invalid\n"; exit(1); }

foreach ($items as $a) {
    $slug = $a['slug'] ?? null;
    if (!$slug) continue;
    $exists = App\Models\Article::where('slug', $slug)->first();
    if ($exists) { echo "skip $slug\n"; continue; }
    App\Models\Article::create([
        'slug' => $slug,
        'title' => $a['title'] ?? $slug,
        'category' => $a['category'] ?? 'Perdata',
        'excerpt' => $a['excerpt'] ?? null,
        'body' => $a['body'] ?? [],
        'author_name' => $a['authorName'] ?? 'Tim Redaksi',
        'status' => 'publish',
        'keywords' => $a['keywords'] ?? [],
        'reading_minutes' => $a['readingMinutes'] ?? 5,
        'published_at' => $a['publishedAt'] ?? now(),
    ]);
    echo "created $slug\n";
}
echo "total: " . App\Models\Article::count() . "\n";
