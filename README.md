# ClassHub — Student Resource Portal

A centralised digital platform for accessing academic resources and staying connected with university activities.

ClassHub is a student-focused web application developed to make academic resources and important university information more accessible to students of Ghana Communication Technology University (GCTU).

The platform brings together course materials, past examination questions, announcements, academic timetables and student requests in one organised environment.

Built with simplicity and accessibility in mind, ClassHub provides a central place where students can access relevant academic information and resources.

---

## Project Overview

Finding academic resources across different platforms and communication channels can be inconvenient for university students.

ClassHub addresses this challenge by providing a centralised portal where students can access academic materials and stay informed about important updates.

The application also incorporates authentication, database management and access control to support organised resource management.

## Key Features

- Student Dashboard: A central place to navigate the platform and access academic resources.
- Announcements: Access important academic and university-related updates.
- Course Materials: Browse and access available course resources.
- Past Questions: Access uploaded past examination questions for academic preparation.
- Timetable: View available academic timetable information.
- Student Requests: Submit and manage student-related requests through the platform.
- Representative Upload Centre: Provides a dedicated resource submission area for authorised student representatives.
- User Authentication: Secure account authentication through Supabase Auth.
- Role-Aware Features: Supports different access levels for platform functionality.
- File Storage: Uses Supabase Storage for managing uploaded academic resources.
- Database Security: Implements PostgreSQL Row Level Security (RLS) policies to control data access.

## Application Modules

Module| Description
Home| Main student dashboard
Announcements| Academic updates and notices
Courses| Course-related academic resources
Past Questions| Past examination materials
Timetable| Academic timetable information
Requests| Student request management
Upload Centre| Resource submission for authorised representatives

## Technology Stack

ClassHub is built using lightweight web technologies and Supabase backend services.

Technology| Purpose
HTML5| Application structure
CSS3| Styling and responsive layouts
JavaScript| Application functionality and interactions
Supabase Auth| User authentication
PostgreSQL| Relational database
Supabase Storage| Academic file storage
Row Level Security (RLS)| Database access control
Vercel| Application deployment
Git & GitHub| Version control and source code management

Architecture: Vanilla JavaScript frontend with a Supabase-powered backend.

## Getting Started

Follow these steps to set up the project locally.

Prerequisites

- A modern web browser.
- Git.
- A code editor such as Visual Studio Code.
- A Supabase project with the required database, authentication and storage configuration.

Installation

1. Clone the repository

git clone https://github.com/Philemon-Osae/classhub2.git

2. Navigate into the project directory

cd classhub2

3. Open the project

Open the project folder in Visual Studio Code.

4. Configure Supabase

Set up your Supabase project and configure the application with the appropriate Supabase project URL and public anon/publishable key.

Ensure that the required database tables, authentication settings, storage buckets and Row Level Security policies are configured.

Never expose your Supabase service role key in frontend code.

5. Run the application

You can use the VS Code Live Server extension or another local static development server to run the application.

Database & Security

ClassHub uses Supabase to manage authentication, academic information and uploaded resources.

Key backend services include:

- Supabase Authentication: Handles user account authentication.
- PostgreSQL: Stores application data.
- Supabase Storage: Handles academic resource files.
- Row Level Security: Restricts database operations according to configured access policies.
- Role-aware access: Supports controlled access to selected platform features.

Security policies are an important part of the application's architecture, helping ensure that users can only perform operations permitted by the configured access rules.

## Live Application

ClassHub: https://classhub2.vercel.app

Project Goals

ClassHub aims to:

1. Make academic resources easier to access.
2. Reduce the difficulty of finding course materials and past questions.
3. Improve access to important academic announcements.
4. Provide an organised resource submission process.
5. Explore practical applications of authentication, database management and access control in student-focused software.

Developer

Philemon Osae-Hienno Kodua

BSc Web Application Development Student
Ghana Communication Technology University (GCTU)

Technical interests:

- Full-Stack Web Development
- Mobile Application Development
- Database Design and Management
- Backend Development
- Software Engineering

Acknowledgements

Developed with the goal of improving academic resource accessibility and creating a more organised digital experience for university students.

---

ClassHub — Your academic resources, organised in one place.