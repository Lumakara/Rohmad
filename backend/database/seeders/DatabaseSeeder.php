<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use App\Models\User;
use App\Models\Client;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Super admin
        $admin = User::firstOrCreate([
            'email' => 'admin@rohmad.local',
        ], [
            'name' => 'Super Admin',
            'role' => 'super-admin',
            'password' => Hash::make('admin123'),
        ]);
        $admin->save();

        // Admin layanan
        $staff = User::firstOrCreate([
            'email' => 'staff@rohmad.local',
        ], [
            'name' => 'Staff Layanan',
            'role' => 'admin-layanan',
            'password' => Hash::make('staff123'),
        ]);
        $staff->save();

        // Advokat
        $lawyer = User::firstOrCreate([
            'email' => 'lawyer@rohmad.local',
        ], [
            'name' => 'Advokat Demo',
            'role' => 'advokat',
            'password' => Hash::make('lawyer123'),
        ]);
        $lawyer->save();

        // Client dummy
        Client::firstOrCreate([
            'reference' => 'CLI-0001',
        ], [
            'user_id' => $admin->id,
            'name' => 'Demo Client',
            'phone' => '081234567890',
            'address' => 'Jl. Demo No. 1',
            'type' => 'individu',
        ]);
    }
}
