<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Service;
use App\Models\ConsultationRequest;
use App\Models\Invoice;

class ServicesSeeder extends Seeder
{
    public function run(): void
    {
        $services = [
            ['slug' => 'hukum', 'title' => 'Perkara Hukum', 'description' => 'Konsultasi perkara hukum', 'category' => 'Hukum', 'status' => 'publish', 'popular' => true],
            ['slug' => 'perdata', 'title' => 'Hukum Perdata', 'description' => 'Perkara perdata', 'category' => 'Perdata', 'status' => 'publish', 'popular' => true],
            ['slug' => 'pidana', 'title' => 'Hukum Pidana', 'description' => 'Kasus pidana', 'category' => 'Pidana', 'status' => 'publish', 'popular' => false],
            ['slug' => 'bisnis', 'title' => 'Hukum Bisnis', 'description' => 'Konflik bisnis', 'category' => 'Bisnis', 'status' => 'publish', 'popular' => false],
            ['slug' => 'properti', 'title' => 'Hukum Properti', 'description' => 'Isu properti', 'category' => 'Properti', 'status' => 'publish', 'popular' => false],
            ['slug' => 'administrasi', 'title' => 'Administrasi', 'description' => 'Permohonan administrasi', 'category' => 'Administrasi', 'status' => 'publish', 'popular' => false],
        ];
        foreach ($services as $s) {
            Service::firstOrCreate($s);
        }
    }
}
