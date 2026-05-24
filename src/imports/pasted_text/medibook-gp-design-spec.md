Design a modern, professional, developer-friendly healthcare appointment booking web application called “MediBook GP”.

IMPORTANT DESIGN RULES:

* Use AUTO LAYOUT everywhere.
* Use reusable COMPONENTS and VARIANTS only.
* Use an 8px spacing system.
* Use a responsive 12-column desktop grid.
* Design mobile, tablet, and desktop responsive layouts.
* Name all layers and frames clearly for developer handoff.
* Keep sections modular and editable.
* Avoid excessive decorative effects.
* Use consistent paddings, margins, typography, and colors.
* Organize pages into separate frames.
* Use design tokens/styles for colors, typography, buttons, and shadows.
* Prepare design for easy React/Vue/Angular conversion.
* Keep accessibility WCAG AA compliant.
* Use realistic placeholder data.
* Use clean healthcare SaaS style similar to modern medical dashboards.
* Ensure all cards, tables, modals, and forms are reusable.
* Use component naming conventions like:

  * Button/Primary
  * Card/Doctor
  * Input/Search
  * Sidebar/MenuItem
  * Modal/BookingConfirm

BRANDING:
Application Name: MediBook GP

COLOR SYSTEM:

* Primary Blue: #1A73E8
* Dark Navy: #1A3A5C
* Success Green: #2E7D32
* Warning Orange: #F57C00
* Background: #F8FAFC
* Card Background: #FFFFFF
* Border Color: #E2E8F0
* Text Primary: #0F172A
* Text Secondary: #64748B

TYPOGRAPHY:

* Font Family: Inter or Roboto
* H1: 48px Bold
* H2: 36px SemiBold
* H3: 24px SemiBold
* Body: 16px Regular
* Caption: 14px Medium

STYLE:

* Minimal modern healthcare dashboard
* Soft shadows
* Rounded corners (12px)
* Large whitespace
* Clean and professional
* Fully responsive
* Easy for developers to inspect

CREATE THE FOLLOWING PAGES:

1. LANDING PAGE / HOMEPAGE
   Sections:

* Sticky navbar
* Logo
* Navigation links
* Login/Register button
* Hero section with headline:
  “Book Trusted Doctors Online”
* Search bar:
  Search by suburb, doctor name, specialization
* Quick filter chips:
  Bulk Billing
  Telehealth
  Female GP
  Available Today
* Featured doctor cards
* Benefits section
* How it works section
* Testimonials
* Footer

COMPONENTS REQUIRED:

* Search bar component
* Doctor card component
* Filter chip component
* CTA buttons
* Responsive navbar
* Mobile hamburger menu

2. DOCTOR SEARCH RESULTS PAGE
   Features:

* Search filters sidebar
* Doctor list/grid
* Doctor profile cards
* Ratings
* Experience
* Languages spoken
* Availability badge
* Consultation type
* “Book Appointment” button
* Pagination
* Sorting dropdown

3. DOCTOR PROFILE & BOOKING PAGE
   LEFT SIDE:

* Doctor image
* Qualifications
* AHPRA verified badge
* Clinic location
* About doctor
* Specializations
* Consultation fees
* Languages spoken

RIGHT SIDE:

* Interactive monthly calendar
* Available dates
* Time slot selection grid
* Telehealth/In-person toggle
* Booking summary card
* Continue booking button

STATES:

* Selected slot
* Unavailable slot
* Hover states
* Error states

4. PATIENT DASHBOARD
   Layout:

* Sidebar navigation
* Top header
* Welcome message
* Statistics cards:
  Upcoming Appointments
  Completed Visits
  Messages
  Prescriptions

Main Content:

* Upcoming appointments table
* Appointment status badges
* Upcoming telehealth session card
* Recent notifications
* Quick actions

Sidebar Items:

* Dashboard
* Appointments
* Doctors
* Medical Records
* Payments
* Messages
* Settings
* Logout

5. ADMIN DASHBOARD
   Features:

* User management table
* Doctor approvals
* Appointment analytics
* Charts and graphs
* Revenue cards
* System activity logs
* Reminder management
* Search and filtering

6. LOGIN & REGISTER PAGES
   Features:

* Patient login
* Doctor login
* Admin login
* Register form
* Social login buttons
* Forgot password
* Password validation states

7. BOOKING CONFIRMATION PAGE
   Features:

* Success animation placeholder
* Appointment details card
* Doctor information
* Booking reference number
* Reminder notification message
* Email/SMS confirmation section
* Buttons:
  Go to Dashboard
  Book Another Appointment

8. TELEHEALTH SESSION PAGE
   Features:

* Video consultation UI mockup
* Camera/mic buttons
* Chat sidebar
* Patient notes
* Session timer
* Prescription panel

9. NOTIFICATION CENTER
   Features:

* Appointment reminders
* Email notifications
* SMS alerts
* Read/unread states
* Filter tabs

10. MOBILE RESPONSIVE SCREENS
    Create mobile versions for:

* Homepage
* Booking page
* Dashboard
* Login page

DESIGN SYSTEM PAGE:
Create a dedicated design system page containing:

* Colors
* Typography
* Buttons
* Inputs
* Cards
* Tables
* Badges
* Modals
* Shadows
* Icons
* Form states
* Grid system
* Spacing system

DEVELOPER HANDOFF REQUIREMENTS:

* Every component must use auto layout.
* All spacing and sizing must follow a consistent system.
* Avoid absolute positioning unless necessary.
* Use reusable variants for buttons and cards.
* Keep frame names developer-friendly.
* Ensure components can map easily into React/Vue/Angular components.
* Use clear naming conventions for states:
  Button/Primary/Hover
  Input/Error
  Card/Doctor/Selected

FINAL GOAL:
The final Figma design must be:

* Clean
* Fully editable
* Highly organized
* Developer-friendly
* Easy to convert into frontend code using Cursor AI
* Suitable for a university assessment healthcare booking system
* Professional enough for a real SaaS healthcare startup
