
/* =====================================================
   SYNCLAB - REAL C++ BACKEND INTEGRATION
   ===================================================== */

const SyncLabBackend = (() => {

    const API = "/api";

    const MODULE_COMMANDS = {
        1: ["pc-sync", "pc-unsync", "pc-compare"],
        2: ["dp-sync", "dp-unsync", "dp-compare"],
        3: ["rw-sync", "rw-unsync", "rw-compare"],
        4: ["cs-mutex", "cs-semaphore", "cs-race", "cs-compare"],
        5: ["deadlock"]
    };

    const MODULE_NAMES = {
        1: "Producer-Consumer",
        2: "Dining Philosophers",
        3: "Readers-Writers",
        4: "Critical Section",
        5: "Deadlock Analysis"
    };

    let executionRunning = false;

    /* =================================================
       PANEL STYLING
       ================================================= */

    function installStyles() {

        if (document.getElementById("backend-module-css")) {
            return;
        }

        const style = document.createElement("style");

        style.id = "backend-module-css";

        style.textContent = `
            .be-panel {
                margin-top: 30px;
                margin-bottom: 25px;
                padding: 25px;
                background: #0f172a;
                border: 1px solid #334155;
                border-radius: 16px;
                color: #e2e8f0;
            }

            .be-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 15px;
                margin-bottom: 15px;
            }

            .be-header h2 {
                color: #38bdf8;
                margin: 0;
                font-size: 23px;
            }

            .be-description {
                color: #94a3b8;
                font-size: 14px;
                line-height: 1.7;
                margin-bottom: 20px;
            }

            .be-status {
                padding: 8px 13px;
                border-radius: 20px;
                background: #1e293b;
                color: #94a3b8;
                font-size: 12px;
                font-weight: bold;
            }

            .be-status.online {
                background: #064e3b;
                color: #86efac;
            }

            .be-status.offline {
                background: #450a0a;
                color: #fca5a5;
            }

            .be-controls {
                display: flex;
                align-items: center;
                flex-wrap: wrap;
                gap: 12px;
                padding: 18px;
                background: #1e293b;
                border-radius: 12px;
                margin-bottom: 20px;
            }

            .be-controls label {
                color: #cbd5e1;
                font-size: 14px;
            }

            .be-select {
                flex: 1;
                min-width: 220px;
                background: #0f172a;
                color: #e2e8f0;
                border: 1px solid #475569;
                padding: 12px;
                border-radius: 8px;
            }

            .be-button {
                background: #0369a1;
                color: white;
                border: none;
                padding: 12px 18px;
                border-radius: 8px;
                font-weight: bold;
                cursor: pointer;
                transition: 0.2s;
            }

            .be-button:hover:not(:disabled) {
                background: #0284c7;
                transform: translateY(-1px);
            }

            .be-button:disabled {
                opacity: 0.45;
                cursor: not-allowed;
            }

            .be-button.secondary {
                background: #334155;
            }

            .be-button.green {
                background: #047857;
            }

            .be-message {
                background: #172554;
                color: #93c5fd;
                padding: 14px;
                border-radius: 9px;
                border-left: 4px solid #38bdf8;
                margin-bottom: 20px;
                font-size: 14px;
                line-height: 1.6;
            }

            .be-message.success {
                background: #052e16;
                color: #86efac;
                border-left-color: #22c55e;
            }

            .be-message.error {
                background: #450a0a;
                color: #fca5a5;
                border-left-color: #ef4444;
            }

            .be-metrics {
                display: grid;
                grid-template-columns:
                    repeat(auto-fit, minmax(145px, 1fr));
                gap: 12px;
                margin: 20px 0;
            }

            .be-metric {
                padding: 18px 12px;
                text-align: center;
                background: #1e293b;
                border: 1px solid #334155;
                border-radius: 11px;
            }

            .be-metric p {
                font-size: 12px;
                color: #94a3b8;
                margin: 0 0 10px;
            }

            .be-metric h3 {
                color: #38bdf8;
                font-size: 24px;
                margin: 0;
                overflow-wrap: anywhere;
            }

            .be-metric h3.good {
                color: #4ade80;
            }

            .be-metric h3.bad {
                color: #f87171;
            }

            .be-log-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 12px;
                margin-top: 22px;
                margin-bottom: 12px;
            }

            .be-log-header h3 {
                color: #e2e8f0;
                margin: 0;
            }

            .be-log {
                min-height: 150px;
                max-height: 430px;
                overflow: auto;
                background: #020617;
                border: 1px solid #334155;
                border-radius: 10px;
                padding: 18px;
                font-family: Consolas, monospace;
                font-size: 13px;
                line-height: 1.8;
                color: #cbd5e1;
                white-space: pre;
            }

            .be-log-line {
                min-height: 1.2em;
            }

            .be-log-line.produced {
                color: #4ade80;
            }

            .be-log-line.consumed {
                color: #38bdf8;
            }

            .be-log-line.warning {
                color: #fbbf24;
            }

            .be-log-line.danger {
                color: #f87171;
            }

            .be-log-line.heading {
                color: #c084fc;
                font-weight: bold;
            }

            .be-footer {
                display: flex;
                flex-wrap: wrap;
                gap: 10px;
                margin-top: 18px;
            }

            .be-note {
                color: #64748b;
                font-size: 12px;
                margin-top: 20px;
                line-height: 1.7;
            }

            .be-spinner {
                display: inline-block;
                width: 15px;
                height: 15px;
                border: 2px solid #94a3b8;
                border-top-color: white;
                border-radius: 50%;
                animation: be-spin 0.7s linear infinite;
                vertical-align: middle;
                margin-right: 8px;
            }

            @keyframes be-spin {
                to {
                    transform: rotate(360deg);
                }
            }

            @media (max-width: 700px) {
                .be-panel {
                    padding: 15px;
                }

                .be-controls {
                    flex-direction: column;
                    align-items: stretch;
                }

                .be-select {
                    min-width: 0;
                    width: 100%;
                }
            }
        `;

        document.head.appendChild(style);
    }


    /* =================================================
       EXTRACT METRICS FROM ACTUAL C++ OUTPUT
       ================================================= */

    function extractMetrics(output) {

        const metrics = [];

        const patterns = [

            ["Expected Items", "Expected Items"],
            ["Produced Count", "Produced"],
            ["Consumed Count", "Consumed"],
            ["Overflow Events", "Overflow"],
            ["Underflow Events", "Underflow"],
            ["Data Mismatch Events", "Data Mismatch"],

            ["Expected Reads", "Expected Reads"],
            ["Completed Reads", "Completed Reads"],
            ["Expected Writes", "Expected Writes"],
            ["Completed Writes", "Completed Writes"],
            ["Max Active Readers", "Max Active Readers"],
            ["R/W Violations", "R/W Violations"],
            ["W/W Violations", "W/W Violations"],

            ["Expected Meals", "Expected Meals"],
            ["Completed Meals", "Completed Meals"],
            ["Deadlock Detected", "Deadlock Detected"],
            ["Deadlock Wait Cycles", "Wait Cycles"],

            ["Expected Counter", "Expected Counter"],
            ["Actual Counter", "Actual Counter"],
            ["Lost Updates", "Lost Updates"],
            ["Max In Critical Section", "Max Concurrent"],
            ["CS Violations", "CS Violations"],

            ["Deadlock Confirmed", "Deadlock Confirmed"],
            ["Blocked Processes", "Blocked Processes"],

            ["Elapsed Time (ms)", "C++ Time (ms)"]

        ];

        for (const [key, label] of patterns) {

            const escaped = key.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            const regex = new RegExp(
                "^\\s*" + escaped +
                "\\s*:\\s*([^\\r\\n]+)",
                "mi"
            );

            const match = output.match(regex);

            if (match) {
                metrics.push({
                    label: label,
                    value: match[1].trim()
                });
            }
        }

        return metrics;
    }


    /* =================================================
       METRIC CARD
       ================================================= */

    function createMetric(label, value) {

        const card = document.createElement("div");

        card.className = "be-metric";

        const title = document.createElement("p");

        title.textContent = label;

        const number = document.createElement("h3");

        number.textContent = value;

        const errorMetric =
            /overflow|underflow|mismatch|violation|lost update/i
                .test(label);

        if (errorMetric) {

            if (Number(value) === 0) {
                number.classList.add("good");
            } else if (Number(value) > 0) {
                number.classList.add("bad");
            }
        }

        if (/deadlock/i.test(label)) {

            if (/^YES/i.test(value)) {
                number.classList.add("bad");
            } else if (/^NO/i.test(value)) {
                number.classList.add("good");
            }
        }

        card.append(title, number);

        return card;
    }


    /* =================================================
       COLORED EXECUTION LOGS
       ================================================= */

    function displayLogs(container, output) {

        container.innerHTML = "";

        const lines = output.split(/\r?\n/);

        for (const line of lines) {

            const element = document.createElement("div");

            element.className = "be-log-line";

            element.textContent = line;

            if (line.includes("===")) {

                element.classList.add("heading");

            } else if (
                /DEADLOCK.*YES|ERROR|VIOLATION.*[1-9]/i
                    .test(line)
            ) {

                element.classList.add("danger");

            } else if (/\bPRODUCED\b/.test(line)) {

                element.classList.add("produced");

            } else if (/\bCONSUMED\b/.test(line)) {

                element.classList.add("consumed");

            } else if (
                /\bWAITING\b|\bBLOCKED\b|\bTIMEOUT\b/i
                    .test(line)
            ) {

                element.classList.add("warning");
            }

            container.appendChild(element);
        }

        container.scrollTop = 0;
    }


    /* =================================================
       DOWNLOAD FILE
       ================================================= */

    function downloadFile(filename, content, type) {

        const blob = new Blob(
            [content],
            { type: type }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download = filename;

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => {
            URL.revokeObjectURL(url);
        }, 1000);
    }


    /* =================================================
       CREATE BACKEND PANEL
       ================================================= */

    function attach(moduleIndex) {

        if (!MODULE_COMMANDS[moduleIndex]) {
            return;
        }

        installStyles();

        const main = document.querySelector(".main-content");

        if (!main) {
            return;
        }

        const oldPanel = main.querySelector(".be-panel");

        if (oldPanel) {
            oldPanel.remove();
        }

        const panel = document.createElement("section");

        panel.className = "be-panel";

        panel.innerHTML = `
            <div class="be-header">

                <h2>⚙ Real C++ Execution</h2>

                <span class="be-status" id="be-status">
                    ● Checking API...
                </span>

            </div>

            <p class="be-description">
                Execute the actual ${MODULE_NAMES[moduleIndex]}
                C++ implementation using POSIX threads.
                Results below are generated by the compiled
                C++ executable, not the JavaScript simulation.
            </p>

            <div class="be-controls">

                <label for="be-command">
                    Execution Mode:
                </label>

                <select class="be-select"
                        id="be-command"
                        disabled>

                    <option>Loading commands...</option>

                </select>

                <button class="be-button"
                        id="be-run"
                        disabled>

                    ▶ Execute C++ Simulation

                </button>

                <button class="be-button secondary"
                        id="be-refresh">

                    ↻ Check Connection

                </button>

            </div>

            <div class="be-message" id="be-message">

                Connecting to the Flask backend...

            </div>

            <div class="be-metrics" id="be-metrics">

                <div class="be-metric">
                    <p>Execution Status</p>
                    <h3>Ready</h3>
                </div>

                <div class="be-metric">
                    <p>C++ Time</p>
                    <h3>—</h3>
                </div>

                <div class="be-metric">
                    <p>API Time</p>
                    <h3>—</h3>
                </div>

            </div>

            <div id="be-replay"></div>

<div class="be-log-header">

                <h3>Actual C++ Execution Logs</h3>

                <span style="color:#94a3b8;font-size:12px">
                    Standard Output / Standard Error
                </span>

            </div>

            <div class="be-log" id="be-log">Waiting for execution...</div>

            <div class="be-footer">

                <button class="be-button secondary"
                        id="be-copy"
                        disabled>

                    📋 Copy Logs

                </button>

                <button class="be-button green"
                        id="be-export"
                        disabled>

                    ↓ Export TXT

                </button>

                <button class="be-button secondary"
                        id="be-json"
                        disabled>

                    ↓ Export JSON

                </button>

                <button class="be-button secondary"
                        id="be-clear">

                    Clear Results

                </button>

            </div>

            <p class="be-note">

                Execution engine: C++17 / POSIX Threads
                &nbsp;|&nbsp; Communication: Flask REST API
                <br>

                The interactive visualization above is a
                separate educational simulation. This panel
                displays actual backend results after execution.
                <br>

                Producer-Consumer replay uses recorded C++ events.

            </p>
        `;

        main.appendChild(panel);

        const get = id => panel.querySelector("#" + id);

        const status = get("be-status");
        const select = get("be-command");
        const runButton = get("be-run");
        const refreshButton = get("be-refresh");
        const message = get("be-message");
        const metrics = get("be-metrics");
        const log = get("be-log");

        let lastResult = null;
        let lastOutput = "";
        let online = false;
        let checking = false;
        let running = false;

        function showMessage(text, type = "") {

            message.className = "be-message";

            if (type) {
                message.classList.add(type);
            }

            message.textContent = text;
        }

        function updateButtons() {

            const hasCommand =
                select.selectedOptions.length > 0 &&
                !select.selectedOptions[0].disabled &&
                MODULE_COMMANDS[moduleIndex]
                    .includes(select.value);

            runButton.disabled =
                !online ||
                checking ||
                running ||
                executionRunning ||
                !hasCommand;

            select.disabled =
                !online || checking || running;

            refreshButton.disabled = checking || running;

            get("be-copy").disabled = !lastOutput;

            get("be-export").disabled = !lastOutput;

            get("be-json").disabled = !lastResult;

            get("be-clear").disabled = running;
        }


        /* =============================================
           CHECK API CONNECTION
           ============================================= */

        async function checkConnection() {

            if (checking || running) {
                return;
            }

            checking = true;

            online = false;

            status.className = "be-status";

            status.textContent = "● Connecting...";

            updateButtons();

            try {

                const healthResponse = await fetch(
                    API + "/health",
                    { cache: "no-store" }
                );

                if (!healthResponse.ok) {
                    throw new Error("Health check failed.");
                }

                const health = await healthResponse.json();

                if (
                    health.status !== "online" ||
                    !health.executable_exists
                ) {

                    throw new Error(
                        "C++ executable is unavailable."
                    );
                }

                const commandResponse = await fetch(
                    API + "/commands",
                    { cache: "no-store" }
                );

                if (!commandResponse.ok) {
                    throw new Error(
                        "Unable to load backend commands."
                    );
                }

                const data = await commandResponse.json();

                const previousSelection = select.value;

                select.innerHTML = "";

                let firstEnabled = null;

                for (const id of MODULE_COMMANDS[moduleIndex]) {

                    const command = data.commands.find(
                        item => item.id === id
                    );

                    const option =
                        document.createElement("option");

                    option.value = id;

                    option.disabled =
                        !command || !command.enabled;

                    option.textContent = command
                        ? command.name
                        : id;

                    if (option.disabled) {

                        option.textContent +=
                            " — Not enabled yet";

                    } else if (firstEnabled === null) {

                        firstEnabled = id;
                    }

                    select.appendChild(option);
                }

                const previousOption =
                    Array.from(select.options).find(
                        option =>
                            option.value === previousSelection &&
                            !option.disabled
                    );

                if (previousOption) {

                    select.value = previousSelection;

                } else if (firstEnabled !== null) {

                    select.value = firstEnabled;

                } else {

                    select.selectedIndex = -1;
                }

                online = true;

                status.className = "be-status online";

                status.textContent = "● API Connected";

                if (firstEnabled === null) {

                    showMessage(
                        "Backend connected. Real C++ commands " +
                        "for this module are not enabled yet."
                    );

                } else {

                    showMessage(
                        "Connected successfully. Select an " +
                        "execution mode and run the actual " +
                        "C++ simulation.",
                        "success"
                    );
                }

            } catch (error) {

                online = false;

                status.className = "be-status offline";

                status.textContent = "● API Offline";

                select.innerHTML =
                    "<option>Backend unavailable</option>";

                showMessage(
                    "Cannot connect to the backend. " +
                    "Start python server/app.py and open " +
                    "http://127.0.0.1:5000. " +
                    error.message,
                    "error"
                );

            } finally {

                checking = false;

                updateButtons();
            }
        }


        /* =============================================
           DISPLAY ACTUAL RESULTS
           ============================================= */

        function displayResults(data) {

            lastResult = data;

            lastOutput = data.output || "";

            if (data.stderr) {

                lastOutput +=
                    "\n\n--- STANDARD ERROR ---\n" +
                    data.stderr;
            }

            if (data.error) {

                lastOutput +=
                    "\n\nERROR: " + data.error;
            }

            metrics.innerHTML = "";

            const statusCard = createMetric(
                "Execution Status",
                data.success ? "Completed" : "Failed"
            );

            statusCard.querySelector("h3").classList.add(
                data.success ? "good" : "bad"
            );

            metrics.appendChild(statusCard);

            for (const metric of extractMetrics(
                data.output || ""
            )) {

                metrics.appendChild(
                    createMetric(metric.label, metric.value)
                );
            }

            if (data.execution_time_ms !== undefined) {

                metrics.appendChild(
                    createMetric(
                        "API Time (ms)",
                        data.execution_time_ms
                    )
                );
            }

            if (data.return_code !== undefined) {

                metrics.appendChild(
                    createMetric(
                        "Return Code",
                        data.return_code
                    )
                );
            }

           displayLogs(
    log,
    lastOutput || "No execution output."
);

/* Actual execution replay */

try {

    SyncLabPCReplay.mount(
        get("be-replay"),
        data
    );

} catch (error) {

    get("be-replay").textContent =
        "Replay unavailable: " + error.message;
}

updateButtons();

        }


        /* =============================================
           EXECUTE ACTUAL C++ PROGRAM
           ============================================= */

        async function executeSimulation() {

            if (
                !online ||
                running ||
                executionRunning ||
                runButton.disabled
            ) {
                return;
            }

            const command = select.value;

            running = true;

            executionRunning = true;

            lastResult = null;

lastOutput = "";

get("be-replay").replaceChildren();

            runButton.innerHTML = `
                <span class="be-spinner"></span>
                Executing C++...
            `;

            showMessage(
                "Executing the actual C++ program. " +
                "Please wait for all threads to finish."
            );

            metrics.innerHTML = "";

            metrics.appendChild(
                createMetric("Execution Status", "Running")
            );

            log.textContent =
                "Starting synclab.exe --run " + command +
                "\n\nWaiting for actual C++ output...";

            updateButtons();

            try {

                const response = await fetch(API + "/run", {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        command: command
                    })
                });

                const data = await response.json();

                if (!response.ok) {
                    data.success = false;
                }

                displayResults(data);

                if (data.success) {

                    showMessage(
                        "Actual C++ execution completed. " +
                        "Return code: " + data.return_code +
                        ". Results were received from " +
                        "the compiled backend.",
                        "success"
                    );

                } else {

                    showMessage(
                        data.error ||
                        "C++ execution failed. Check the logs.",
                        "error"
                    );
                }

            } catch (error) {

                displayResults({
                    success: false,
                    command: command,
                    error: error.message
                });

                showMessage(
                    "Execution request failed: " +
                    error.message,
                    "error"
                );

            } finally {

                running = false;

                executionRunning = false;

                runButton.textContent =
                    "▶ Execute C++ Simulation";

                updateButtons();

                document.dispatchEvent(
                    new Event("synclab-backend-idle")
                );
            }
        }


        /* =============================================
           COPY EXECUTION LOGS
           ============================================= */

        get("be-copy").onclick = async () => {

            if (!lastOutput) {
                return;
            }

            try {

                await navigator.clipboard.writeText(
                    lastOutput
                );

                showMessage(
                    "Execution logs copied successfully.",
                    "success"
                );

            } catch (error) {

                showMessage(
                    "Clipboard unavailable. " +
                    "Use Export TXT instead.",
                    "error"
                );
            }
        };


        /* =============================================
           EXPORT TEXT RESULTS
           ============================================= */

        get("be-export").onclick = () => {

            if (!lastOutput) {
                return;
            }

            const command = lastResult?.command || "result";

            const content =
                "SYNCLAB - ACTUAL C++ EXECUTION REPORT\n" +
                "=====================================\n\n" +
                "Module: " + MODULE_NAMES[moduleIndex] +
                "\nCommand: " + command +
                "\nDate: " + new Date().toLocaleString() +
                "\n\n" + lastOutput;

            downloadFile(
                "synclab-" + command + ".txt",
                content,
                "text/plain;charset=utf-8"
            );
        };


        /* =============================================
           EXPORT JSON RESULTS
           ============================================= */

        get("be-json").onclick = () => {

            if (!lastResult) {
                return;
            }

            downloadFile(
                "synclab-" +
                (lastResult.command || "result") +
                ".json",

                JSON.stringify(lastResult, null, 4),

                "application/json"
            );
        };


        /* =============================================
           CLEAR RESULTS
           ============================================= */

        get("be-clear").onclick = () => {

            if (running) {
                return;
            }
lastResult = null;

lastOutput = "";

get("be-replay").replaceChildren();

            metrics.innerHTML = "";

            metrics.appendChild(
                createMetric("Execution Status", "Ready")
            );

            log.textContent = "Waiting for execution...";

            showMessage(
                online
                    ? "Results cleared. Ready for execution."
                    : "Backend unavailable. Check connection."
            );

            updateButtons();
        };


        /* =============================================
           CONNECT EVENT HANDLERS
           ============================================= */

        runButton.onclick = executeSimulation;

        refreshButton.onclick = checkConnection;

        select.onchange = updateButtons;

        document.addEventListener(
            "synclab-backend-idle",
            () => {
                if (panel.isConnected) {
                    updateButtons();
                }
            },
            { once: true }
        );

        checkConnection();
    }


    /* =================================================
       PUBLIC INTERFACE
       ================================================= */

    return {
        attach: attach
    };

})();


console.log("SyncLab C++ backend integration loaded.");
