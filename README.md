# SyncLab – OS Synchronization Visualizer

SyncLab is an interactive Operating Systems project designed to demonstrate classical synchronization problems through visual simulations and actual C++ multithreaded execution.

The project combines an interactive web interface with a C++ backend using POSIX threads, mutexes and semaphores. Python Flask connects the frontend with the compiled C++ application.

## Project Objectives

- Understand process and thread synchronization.
- Demonstrate mutual exclusion and critical sections.
- Visualize shared resource allocation.
- Understand race conditions and their consequences.
- Demonstrate deadlock detection, prevention and recovery.
- Compare synchronized and unsynchronized execution.

## Synchronization Modules

| Module | Description |
|---|---|
| Producer–Consumer | Bounded buffer, producers, consumers and semaphore-based synchronization. |
| Dining Philosophers | Shared chopsticks, resource competition and circular wait prevention. |
| Readers–Writers | Concurrent readers and exclusive writer access. |
| Critical Section | Mutexes, semaphores, mutual exclusion and race conditions. |
| Deadlock Analysis | Resource allocation graphs, circular wait, detection and recovery. |

## Key Features

- Interactive web-based dashboard.
- Five educational synchronization visualizations.
- Manual and automatic simulation controls.
- Actual C++ multithreaded execution.
- Synchronized and unsynchronized execution modes.
- Mutex and semaphore implementation.
- Execution metrics and detailed logs.
- Producer–Consumer execution replay.
- TXT and JSON result exports.
- Standalone command-line application.

## Technologies Used

| Technology | Purpose |
|---|---|
| C++17 | Core synchronization algorithms |
| POSIX Threads | Concurrent thread execution |
| Mutexes | Mutual exclusion |
| Semaphores | Resource synchronization |
| Python | Backend integration |
| Flask | REST API |
| HTML5 | Website structure |
| CSS3 | Website styling |
| JavaScript | Interactive visualization |
| MSYS2 UCRT64 | Development and compilation environment |
| Make | Build automation |

## System Architecture

```text
User
  |
  v
Web Interface (HTML, CSS, JavaScript)
  |
  v
Python Flask REST API
  |
  v
Compiled C++ Application
  |
  v
POSIX Threads, Mutexes and Semaphores
  |
  v
Execution Results and Logs
```

The JavaScript simulations provide educational visualizations, while the C++ backend independently executes actual synchronization algorithms.

## Project Structure

```text
SyncLab/
├── include/
│   ├── producer_consumer.h
│   ├── dining_philosophers.h
│   ├── readers_writers.h
│   ├── critical_section.h
│   └── logger.h
├── src/
│   ├── main.cpp
│   ├── producer_consumer.cpp
│   ├── dining_philosophers.cpp
│   ├── readers_writers.cpp
│   ├── critical_section.cpp
│   └── logger.cpp
├── server/
│   ├── app.py
│   └── requirements.txt
├── web/
│   ├── index.html
│   ├── css/
│   └── js/
├── Makefile
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

- Git
- MSYS2 UCRT64
- GCC/G++ with POSIX thread support
- Make
- Python
- Flask
- Modern web browser

### 1. Clone the Repository

```bash
git clone https://github.com/Maryammsk/SyncLab-OS-Project.git
cd SyncLab-OS-Project
```

Access permission is required if the repository is private.

### 2. Install Required Tools

Open the MSYS2 UCRT64 terminal.

```bash
pacman -S --needed mingw-w64-ucrt-x86_64-gcc mingw-w64-ucrt-x86_64-make mingw-w64-ucrt-x86_64-python mingw-w64-ucrt-x86_64-python-pip
```

### 3. Compile the C++ Backend

Navigate to the project directory in MSYS2 UCRT64 and run:

```bash
mingw32-make
```

The compiled executable is generated inside the `bin` directory.

### 4. Install Python Dependencies

```bash
python -m pip install -r server/requirements.txt
```

### 5. Start the Flask Server

```bash
python server/app.py
```

### 6. Open the Website

Open the following address in a web browser:

http://127.0.0.1:5000

## Standalone C++ Execution

The C++ application can also run independently of the web interface.

```bash
./bin/synclab.exe
```

Individual simulations can be executed using the following commands.

| Command | Simulation |
|---|---|
| `pc-sync` | Synchronized Producer–Consumer |
| `pc-unsync` | Unsynchronized Producer–Consumer |
| `pc-compare` | Producer–Consumer comparison |
| `dp-sync` | Synchronized Dining Philosophers |
| `dp-unsync` | Dining Philosophers without deadlock prevention |
| `dp-compare` | Dining Philosophers comparison |
| `rw-sync` | Synchronized Readers–Writers |
| `rw-unsync` | Unsynchronized Readers–Writers |
| `rw-compare` | Readers–Writers comparison |
| `cs-mutex` | Critical Section using mutex |
| `cs-semaphore` | Critical Section using semaphore |
| `cs-race` | Critical Section race condition |
| `cs-compare` | Critical Section comparison |
| `deadlock` | Deadlock demonstration |

Example:

```bash
./bin/synclab.exe --run dp-sync
```

## REST API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Web interface |
| GET | `/api/health` | Backend connection status |
| GET | `/api/commands` | Available execution commands |
| POST | `/api/run` | Execute a C++ simulation |

## Expected Learning Outcomes

After using SyncLab, users should be able to understand:

- Process and thread synchronization.
- Critical section problems.
- Mutex and semaphore operations.
- Race conditions.
- Shared resource management.
- Deadlock and circular wait.
- Differences between synchronized and unsynchronized execution.

## Implementation Notes

The educational JavaScript simulations are separate from actual C++ execution. The backend uses real concurrent threads, so execution order and unsynchronized results may vary between runs.

The Producer–Consumer replay uses recorded C++ execution logs rather than live streaming.

Compiled executables, generated files and development backups are excluded from the repository. Users must compile the C++ backend before running it.

## Author

**Maryam Sahaab E Karam**

Individual Operating Systems Semester Project  
Bahria University

## Project Purpose

This project was developed for academic and educational purposes to demonstrate fundamental Operating Systems synchronization concepts.

---

**SyncLab – Visualize, Execute and Understand OS Synchronization.**