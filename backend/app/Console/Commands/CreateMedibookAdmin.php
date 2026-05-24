<?php

namespace App\Console\Commands;

use App\Models\Admin;
use Illuminate\Console\Command;

class CreateMedibookAdmin extends Command
{
    protected $signature = 'medibook:create-admin
                            {--email= : Admin email}
                            {--password= : Admin password (min 8 chars)}
                            {--name=MediBook Administrator : Display name}';

    protected $description = 'Create the first MediBook administrator in the admins table';

    public function handle(): int
    {
        $email = $this->option('email') ?? $this->ask('Admin email');
        $password = $this->option('password') ?? $this->secret('Admin password (min 8 characters)');

        if (!$email || !$password) {
            $this->error('Email and password are required.');

            return self::FAILURE;
        }

        if (strlen($password) < 8) {
            $this->error('Password must be at least 8 characters.');

            return self::FAILURE;
        }

        if (Admin::where('email', $email)->exists()) {
            $this->error("An admin with email {$email} already exists.");

            return self::FAILURE;
        }

        Admin::create([
            'name' => $this->option('name'),
            'email' => $email,
            'password' => $password,
            'status' => 'active',
        ]);

        $this->info("Admin account created in table `admins`: {$email}");

        return self::SUCCESS;
    }
}
