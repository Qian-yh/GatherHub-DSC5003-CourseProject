# GatherHub

GatherHub is a full-stack group travel and activity collaboration application built for **DSC5003**. It supports both an instant browser-based single-file demo (defaulting to a Tokyo trip example stored locally in the browser) and a full-stack Spring Boot + MySQL 8 application covering participants, comments, budgets, and historical settlements.

---

## Key Features

- **Single-File Instant Demo**: Launch immediately without backend setup using browser local storage.
- **Full-Stack Collaboration**: Multi-user experience powered by Spring Boot REST API and MySQL 8.
- **Trip & Itinerary Management**: Create and track group travel itineraries, events, and schedules.
- **Budgeting & Expenses**: Shared expense tracking, cost estimations, and balance/settlement workflows.
- **Group Discussion**: Real-time comment streams for participant updates.

---

## Project Structure

```text
GatherHub/
├── 单文件演示.html                  # Instant single-file browser demo (Tokyo trip example, browser storage)
├── 请先阅读.txt                    # Quick-start guidance (Chinese)
├── backend/                        # Spring Boot backend & static web UI
│   ├── mvnw.cmd                    # Maven Wrapper script (Windows)
│   └── src/main/resources/
│       ├── application.properties  # Database connection & environment configuration
│       └── static/                 # Editable frontend web application source
├── database/                       # Database initialization and backups
│   ├── gatherhub_databasebackup.sql# Full MySQL 8 schema & initial data backup
│   └── scripts/                    # Step-by-step SQL table creation scripts
└── docs/                           # Project documentation, schema details, and reference guides


## System Architecture
+-----------------------------------------------------------------------+
|                            FRONTEND LAYER                             |
|    Single-File Demo (HTML/JS)  <--->  Static Web UI (REST API Client) |
+-----------------------------------------------------------------------+
                                   | HTTP / REST API (/api)
                                   v
+-----------------------------------------------------------------------+
|                          BACKEND MVC LAYER                            |
|                 Spring Boot REST Controllers & Services               |
|  (ParticipantsController, CommentsController, BudgetController, etc.) |
+-----------------------------------------------------------------------+
                                   | Spring Data JPA / JDBC
                                   v
+-----------------------------------------------------------------------+
|                           DATABASE LAYER                              |
|                    MySQL 8.0 Engine (utf8mb4)                         |
+-----------------------------------------------------------------------+


## Prerequisites & Environment
Java: JDK 17 or above
Database: MySQL 8.0+ (charset: utf8mb4)
Build Tool: Maven Wrapper (.\mvnw.cmd included in /backend)
Web Browser: Microsoft Edge, Google Chrome, or any modern web browser

## Quick Start Guide / How to Run
1. Setup & Import Database
Launch your MySQL terminal or GUI client, create an empty database with utf8mb4 character set, and import the backup script:
CREATE DATABASE gatherhub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
mysql -u root -p gatherhub < .\database\gatherhub_databasebackup.sql
2. Configure Environment Variable
Set the database password environment variable in PowerShell (replace your_mysql_password with your actual MySQL root password):
$env:GATHERHUB_DB_PASSWORD = 'your_mysql_password'
3. Run the Spring Boot Backend
Navigate to the backend directory and start the application using the Maven Wrapper:
cd backend
.\mvnw.cmd spring-boot:run
4. Access Application & Connect Backend
Open your browser and go to http://localhost:8080/.
Click "本地演示" in the top-right corner.
Select "连接项目后端", input http://localhost:8080/api as the API endpoint, and apply.
Log in or register a new user account to start collaborating.
