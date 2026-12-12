# ======================================================
# SYNCLAB - FLASK BACKEND API
# Connects JavaScript frontend with C++ executable
# ======================================================

from flask import Flask, request, jsonify, send_from_directory
from pathlib import Path
from threading import Lock
import subprocess
import time


# ======================================================
# PROJECT CONFIGURATION
# ======================================================

BASE_DIR = Path(__file__).resolve().parent.parent

WEB_DIR = BASE_DIR / "web"

EXECUTABLE = BASE_DIR / "bin" / "synclab.exe"

app = Flask(
    __name__,
    static_folder=str(WEB_DIR),
    static_url_path="/static"
)

EXECUTION_TIMEOUT = 30

execution_lock = Lock()


# ======================================================
# SUPPORTED C++ COMMANDS
# ======================================================

COMMANDS = {

    "pc-sync": "Producer-Consumer (Synchronized)",

    "pc-unsync": "Producer-Consumer (Unsynchronized)",

    "pc-compare": "Producer-Consumer Comparison",

    "rw-sync": "Readers-Writers (Synchronized)",

    "rw-unsync": "Readers-Writers (Unsynchronized)",

    "rw-compare": "Readers-Writers Comparison",

    "dp-sync": "Dining Philosophers (Synchronized)",

    "dp-unsync": "Dining Philosophers (Unsynchronized)",

    "dp-compare": "Dining Philosophers Comparison",

    "cs-mutex": "Critical Section (Mutex)",

    "cs-semaphore": "Critical Section (Semaphore)",

    "cs-race": "Critical Section (Race Condition)",

    "cs-compare": "Critical Section Comparison",

    "deadlock": "Deadlock Demonstration"

}


# Commands enabled for initial integration testing.
# Other commands will be enabled after source review.

ENABLED_COMMANDS = {
    "pc-sync",
    "pc-unsync",
    "pc-compare",

    "rw-sync",
    "rw-unsync",
    "rw-compare",

    "dp-sync",
    "dp-unsync",
    "dp-compare",

    "cs-mutex",
    "cs-semaphore",
    "cs-race",
    "cs-compare",

    "deadlock"
}


# ======================================================
# SERVE WEBSITE
# ======================================================

@app.route("/")
def home():

    return send_from_directory(
        str(WEB_DIR),
        "index.html"
    )


@app.route("/css/<path:filename>")
def serve_css(filename):

    return send_from_directory(
        str(WEB_DIR / "css"),
        filename
    )


@app.route("/js/<path:filename>")
def serve_javascript(filename):

    return send_from_directory(
        str(WEB_DIR / "js"),
        filename
    )


# ======================================================
# BACKEND HEALTH CHECK
# ======================================================

@app.route("/api/health", methods=["GET"])
def health():

    return jsonify({

        "status": "online",

        "application": "SyncLab",

        "backend": "C++ POSIX Threads",

        "api": "Python Flask",

        "executable_exists": EXECUTABLE.is_file(),

        "supported_commands": len(COMMANDS),

        "enabled_commands": len(ENABLED_COMMANDS)

    })


# ======================================================
# LIST AVAILABLE COMMANDS
# ======================================================

@app.route("/api/commands", methods=["GET"])
def list_commands():

    return jsonify({

        "success": True,

        "commands": [

            {

                "id": command,

                "name": name,

                "enabled": command in ENABLED_COMMANDS

            }

            for command, name in COMMANDS.items()

        ]

    })


# ======================================================
# EXECUTE ACTUAL C++ PROGRAM
# ======================================================

@app.route("/api/run", methods=["POST"])
def run_simulation():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):

        return jsonify({

            "success": False,

            "error": "Invalid JSON request."

        }), 400

    command = data.get("command")

    # Validate command.

    if not isinstance(command, str) or command not in COMMANDS:

        return jsonify({

            "success": False,

            "error": "Invalid simulation command."

        }), 400

    # Only allow reviewed commands.

    if command not in ENABLED_COMMANDS:

        return jsonify({

            "success": False,

            "error": "This command is not enabled yet."

        }), 403

    # Verify executable.

    if not EXECUTABLE.is_file():

        return jsonify({

            "success": False,

            "error": "C++ executable not found. Run mingw32-make."

        }), 500

    # Prevent overlapping backend executions.

    if not execution_lock.acquire(blocking=False):

        return jsonify({

            "success": False,

            "error": "Another simulation is currently running."

        }), 409

    start_time = time.perf_counter()

    try:

        # Execute the actual C++ program.

        result = subprocess.run(

            [

                str(EXECUTABLE),

                "--run",

                command

            ],

            cwd=str(BASE_DIR),

            capture_output=True,

            text=True,

            encoding="utf-8",

            errors="replace",

            stdin=subprocess.DEVNULL,

            timeout=EXECUTION_TIMEOUT,

            shell=False

        )

        elapsed_ms = (

            time.perf_counter() - start_time

        ) * 1000

        success = result.returncode == 0

        return jsonify({

            "success": success,

            "command": command,

            "simulation": COMMANDS[command],

            "execution_type": "Actual C++ Backend",

            "return_code": result.returncode,

            "execution_time_ms": round(elapsed_ms, 3),

            "output": result.stdout,

            "stderr": result.stderr

        }), 200 if success else 500

    except subprocess.TimeoutExpired:

        return jsonify({

            "success": False,

            "command": command,

            "error": "Simulation exceeded the execution timeout."

        }), 504

    except OSError as error:

        return jsonify({

            "success": False,

            "command": command,

            "error": str(error)

        }), 500

    finally:

        execution_lock.release()


# ======================================================
# START SERVER
# ======================================================

if __name__ == "__main__":

    print("\n==========================================")

    print("       SYNCLAB BACKEND API SERVER")

    print("==========================================")

    print(f"Project Directory : {BASE_DIR}")

    print(f"Website Directory : {WEB_DIR}")

    print(f"C++ Executable    : {EXECUTABLE}")

    print(f"Executable Found  : {EXECUTABLE.is_file()}")

    print("Website URL       : http://127.0.0.1:5000")

    print("Health Check      : http://127.0.0.1:5000/api/health")

    print("==========================================\n")

    app.run(

        host="127.0.0.1",

        port=5000,

        debug=False,

        threaded=True

    )