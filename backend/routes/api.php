<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AppointmentController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DoctorController;
use App\Http\Controllers\Api\DoctorProfileController;
use App\Http\Controllers\Api\InvoiceController;
use App\Http\Controllers\Api\MedicalRecordController;
use App\Http\Controllers\Api\MessageController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PatientController;
use App\Http\Controllers\Api\PrescriptionController;
use App\Http\Controllers\Api\ScheduleController;
use App\Http\Middleware\JwtAuthenticate;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::post('/auth/register/patient', [AuthController::class, 'registerPatient']);
    Route::post('/auth/apply-doctor', [AuthController::class, 'applyDoctor']);
    Route::post('/auth/login', [AuthController::class, 'login']);
    Route::post('/auth/refresh', [AuthController::class, 'refresh']);

    Route::get('/doctors', [DoctorController::class, 'index']);
    Route::get('/doctors/{id}', [DoctorController::class, 'show']);

    Route::middleware('jwt')->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        Route::get('/appointments', [AppointmentController::class, 'index']);
        Route::get('/appointments/{id}', [AppointmentController::class, 'show']);
        Route::post('/appointments', [AppointmentController::class, 'store']);
        Route::patch('/appointments/{id}', [AppointmentController::class, 'update']);

        Route::get('/patient/dashboard', [PatientController::class, 'dashboard']);
        Route::patch('/patient/profile', [PatientController::class, 'updateProfile']);
        Route::get('/patients/{id}', [PatientController::class, 'showPatient']);

        Route::get('/doctor/dashboard', [PatientController::class, 'doctorDashboard']);
        Route::get('/doctor/nav-badges', [PatientController::class, 'doctorNavBadges']);
        Route::post('/doctor/nav-badges/acknowledge', [PatientController::class, 'acknowledgeDoctorNavBadge']);
        Route::get('/doctor/patients', [PatientController::class, 'doctorPatients']);
        Route::patch('/doctor/patients/{id}', [PatientController::class, 'updateDoctorPatient']);
        Route::patch('/doctor/profile', [DoctorProfileController::class, 'update']);

        Route::get('/medical-records', [MedicalRecordController::class, 'index']);
        Route::post('/medical-records', [MedicalRecordController::class, 'store']);
        Route::patch('/medical-records/{id}', [MedicalRecordController::class, 'update']);

        Route::get('/prescriptions', [PrescriptionController::class, 'index']);
        Route::post('/prescriptions', [PrescriptionController::class, 'store']);
        Route::get('/prescriptions/patients', [PrescriptionController::class, 'patients']);

        Route::get('/invoices', [InvoiceController::class, 'index']);
        Route::get('/invoices/{id}/download', [InvoiceController::class, 'download']);

        Route::get('/conversations/unread-count', [MessageController::class, 'unreadCount']);
        Route::get('/conversations', [MessageController::class, 'conversations']);
        Route::get('/conversations/{id}/messages', [MessageController::class, 'messages']);
        Route::post('/messages', [MessageController::class, 'send']);

        Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::patch('/notifications/read-all', [NotificationController::class, 'markAllRead']);
        Route::patch('/notifications/{id}/read', [NotificationController::class, 'markRead']);

        Route::get('/schedule', [ScheduleController::class, 'index']);
        Route::post('/schedule', [ScheduleController::class, 'upsert']);

        Route::middleware('jwt:admin')->prefix('admin')->group(function () {
            Route::patch('/profile', [AdminController::class, 'updateProfile']);
            Route::get('/dashboard', [AdminController::class, 'dashboard']);
            Route::get('/nav-badges', [AdminController::class, 'navBadges']);
            Route::post('/nav-badges/acknowledge', [AdminController::class, 'acknowledgeNavBadge']);
            Route::get('/users', [AdminController::class, 'users']);
            Route::patch('/users/{id}', [AdminController::class, 'updateUser']);
            Route::delete('/users/{id}', [AdminController::class, 'deleteUser']);
            Route::get('/approvals', [AdminController::class, 'approvals']);
            Route::get('/applications/history', [AdminController::class, 'applicationHistory']);
            Route::get('/applications/{id}', [AdminController::class, 'showApplication']);
            Route::get('/applications/{id}/documents/{kind}', [AdminController::class, 'applicationDocument']);
            Route::get('/doctors/{id}', [AdminController::class, 'showDoctor']);
            Route::patch('/approvals/patient/{id}', [AdminController::class, 'approvePatient']);
            Route::patch('/approvals/{id}', [AdminController::class, 'updateApproval']);
            Route::post('/messages/start', [MessageController::class, 'startConversation']);
            Route::get('/appointments', [AppointmentController::class, 'adminIndex']);
            Route::patch('/appointments/{id}', [AppointmentController::class, 'update']);
            Route::get('/analytics', [AdminController::class, 'analytics']);
            Route::get('/revenue', [AdminController::class, 'revenue']);
            Route::patch('/invoices/{id}/paid', [AdminController::class, 'markInvoicePaid']);
            Route::get('/logs', [AdminController::class, 'logs']);
        });
    });
});
