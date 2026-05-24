<?php

namespace App\Models;

use Illuminate\Contracts\Auth\Authenticatable;

class MedibookAccount implements Authenticatable
{
    public function __construct(
        public Admin|Patient|Doctor $entity,
        public string $role,
    ) {}

    public function getAuthIdentifierName(): string
    {
        return 'id';
    }

    public function getAuthIdentifier(): mixed
    {
        return $this->entity->id;
    }

    public function getAuthPassword(): string
    {
        return $this->entity->password;
    }

    public function getAuthPasswordName(): string
    {
        return 'password';
    }

    public function getRememberToken(): ?string
    {
        return null;
    }

    public function setRememberToken($value): void {}

    public function getRememberTokenName(): ?string
    {
        return null;
    }

    public function __get(string $key): mixed
    {
        return $this->entity->{$key};
    }

    public function __call(string $name, array $arguments): mixed
    {
        return $this->entity->{$name}(...$arguments);
    }

    public function initials(): string
    {
        return $this->entity->initials();
    }

    public function isPatient(): bool
    {
        return $this->role === 'patient';
    }

    public function isDoctor(): bool
    {
        return $this->role === 'doctor';
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }
}
