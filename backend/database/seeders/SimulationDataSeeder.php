<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\ConsultationRequest;
use App\Models\Invoice;

class SimulationDataSeeder extends Seeder
{
    public function run(): void
    {
        // Konsultasi simulasi
        ConsultationRequest::firstOrCreate([
            'reference' => 'KONS-0001',
        ], [
            'contact_channel' => 'formulir',
            'message' => 'Saya butuh konsultasi hukum perdata.',
            'status' => 'menunggu-konfirmasi',
        ]);

        // Invoice simulasi
        Invoice::firstOrCreate([
            'reference' => 'INV-0001',
        ], [
            'amount' => 1500000,
            'status' => 'pending',
            'due_at' => now()->addDays(7),
        ]);
    }
}
