import { createBrowserRouter, Navigate } from "react-router";
import Layout from "../components/Layout";
import DashboardLayout from "../components/DashboardLayout";
import { ProtectedRoute } from "../components/ProtectedRoute";

import Landing from "../pages/Landing";
import DoctorSearch from "../pages/DoctorSearch";
import DoctorProfile from "../pages/DoctorProfile";
import Login from "../pages/Login";
import ApplyDoctor from "../pages/ApplyDoctor";
import About from "../pages/About";

import PatientDashboard from "../pages/PatientDashboard";
import DashboardAppointments from "../pages/dashboard/DashboardAppointments";
import DashboardRecords from "../pages/dashboard/DashboardRecords";
import DashboardPayments from "../pages/dashboard/DashboardPayments";
import DashboardSettings from "../pages/dashboard/DashboardSettings";
import DashboardFindDoctors from "../pages/dashboard/DashboardFindDoctors";
import DashboardBookDoctor from "../pages/dashboard/DashboardBookDoctor";
import DashboardBookingConfirmation from "../pages/dashboard/DashboardBookingConfirmation";
import Notifications from "../pages/Notifications";
import Telehealth from "../pages/Telehealth";

import AdminDashboard from "../pages/AdminDashboard";
import AdminUsers from "../pages/admin/AdminUsers";
import AdminApprovals from "../pages/admin/AdminApprovals";
import AdminAppointments from "../pages/admin/AdminAppointments";
import AdminAnalytics from "../pages/admin/AdminAnalytics";
import AdminRevenue from "../pages/admin/AdminRevenue";
import AdminLogs from "../pages/admin/AdminLogs";
import AdminChat from "../pages/admin/AdminChat";
import AdminSettings from "../pages/admin/AdminSettings";

import DoctorDashboard from "../pages/doctor/DoctorDashboard";
import DoctorAppointments from "../pages/doctor/DoctorAppointments";
import DoctorPatients from "../pages/doctor/DoctorPatients";
import DoctorRecords from "../pages/doctor/DoctorRecords";
import DoctorPrescriptions from "../pages/doctor/DoctorPrescriptions";
import DoctorSchedule from "../pages/doctor/DoctorSchedule";
import DoctorSettings from "../pages/doctor/DoctorSettings";

export const router = createBrowserRouter(
  [
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: Landing },
      { path: "search", Component: DoctorSearch },
      { path: "doctor/:id", Component: DoctorProfile },
      { path: "login", Component: Login },
      { path: "apply-doctor", Component: ApplyDoctor },
      { path: "about", Component: About },
      { path: "booking-confirmation", Component: () => <Navigate to="/dashboard/find-doctors" replace /> },
    ],
  },
  {
    path: "/dashboard",
    element: (
      <ProtectedRoute roles={["patient"]}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, Component: PatientDashboard },
      { path: "find-doctors", Component: DashboardFindDoctors },
      { path: "book/:id", Component: DashboardBookDoctor },
      { path: "booking-confirmation", element: <Navigate to="/dashboard/appointments" replace /> },
      { path: "booking-confirmation/:id", Component: DashboardBookingConfirmation },
      { path: "appointments", Component: DashboardAppointments },
      { path: "records", Component: DashboardRecords },
      { path: "payments", Component: DashboardPayments },
      { path: "messages", element: <Navigate to="/dashboard/telehealth" replace /> },
      { path: "settings", Component: DashboardSettings },
      { path: "notifications", Component: Notifications },
      { path: "telehealth", Component: Telehealth },
    ],
  },
  {
    path: "/admin",
    element: (
      <ProtectedRoute roles={["admin"]}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, Component: AdminDashboard },
      { path: "users", Component: AdminUsers },
      { path: "approvals", Component: AdminApprovals },
      { path: "appointments", Component: AdminAppointments },
      { path: "analytics", Component: AdminAnalytics },
      { path: "revenue", Component: AdminRevenue },
      { path: "logs", Component: AdminLogs },
      { path: "chat", Component: AdminChat },
      { path: "notifications", Component: Notifications },
      { path: "settings", Component: AdminSettings },
    ],
  },
  {
    path: "/doctor-dashboard",
    element: (
      <ProtectedRoute roles={["doctor"]}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, Component: DoctorDashboard },
      { path: "appointments", Component: DoctorAppointments },
      { path: "patients", Component: DoctorPatients },
      { path: "messages", element: <Navigate to="/doctor-dashboard/telehealth" replace /> },
      { path: "telehealth", Component: Telehealth },
      { path: "records", Component: DoctorRecords },
      { path: "prescriptions", Component: DoctorPrescriptions },
      { path: "schedule", Component: DoctorSchedule },
      { path: "notifications", Component: Notifications },
      { path: "settings", Component: DoctorSettings },
    ],
  },
  ],
  { basename: import.meta.env.BASE_URL }
);
