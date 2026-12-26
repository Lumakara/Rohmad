<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// Fallback redirect untuk guest yang tersaring middleware auth.
// Frontend SPA menangani halaman login; route ini hanya mencegah RouteNotFoundException.
Route::get('/login', fn () => redirect(config('app.frontend_url').'/login'))->name('login');
