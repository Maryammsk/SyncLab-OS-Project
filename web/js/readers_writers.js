
// ======================================================
// SYNCLAB - READERS WRITERS
// Complete Interactive Simulation
// ======================================================

function renderReadersWriters() {

    // ==================================================
    // CONFIGURATION
    // ==================================================

    const READER_COUNT = 3;
    const WRITER_COUNT = 2;

    const TARGET_READS = 4;
    const TARGET_WRITES = 3;

    const INITIAL_VALUE = 100;
    const WRITE_INCREMENT = 10;

    // ==================================================
    // SIMULATION VARIABLES
    // ==================================================

    let synchronized = true;
    let automatic = false;
    let timer = null;
    let speed = 1000;

    let databaseValue = INITIAL_VALUE;

    let totalReads = 0;
    let totalWrites = 0;

    let conflicts = 0;
    let lostUpdates = 0;

    let currentTurn = 0;
    let executionStep = 0;

    let readers = [];
    let writers = [];

    // ==================================================
    // MODULE CSS
    // ==================================================

    if (!document.getElementById("rw-module-css")) {

        const style = document.createElement("style");

        style.id = "rw-module-css";

        style.textContent = `

            .rw-workspace {
                background: #111827;
                border: 1px solid #334155;
                border-radius: 16px;
                padding: 25px;
                margin-top: 25px;
                text-align: center;
            }

            .rw-subtitle {
                color: #94a3b8;
                margin: 10px 0 25px;
            }

            .rw-scene {
                display: grid;
                grid-template-columns:
                    minmax(140px, 1fr)
                    minmax(160px, 1fr)
                    minmax(140px, 1fr);
                align-items: center;
                gap: 25px;
                margin: 25px auto;
            }

            .rw-column {
                display: flex;
                flex-direction: column;
                gap: 18px;
            }

            .rw-column-title {
                color: #94a3b8;
                font-size: 14px;
                letter-spacing: 2px;
                margin-bottom: 5px;
            }

            .rw-process {
                background: #1e293b;
                border: 2px solid #475569;
                border-radius: 14px;
                padding: 18px;
                position: relative;
                transition: all 0.3s ease;
            }

            .rw-process.reader {
                border-color: #38bdf8;
            }

            .rw-process.writer {
                border-color: #a78bfa;
            }

            .rw-process.reading {
                background: #064e3b;
                border-color: #34d399;
                box-shadow: 0 0 18px #34d39933;
                animation: rw-pulse 1s infinite;
            }

            .rw-process.writing {
                background: #422006;
                border-color: #f59e0b;
                box-shadow: 0 0 18px #f59e0b33;
                animation: rw-pulse 1s infinite;
            }

            .rw-process.blocked {
                background: #450a0a;
                border-color: #ef4444;
            }

            .rw-process.completed {
                background: #312e81;
                border-color: #a78bfa;
            }

            .rw-process-icon {
                font-size: 38px;
                margin-bottom: 8px;
            }

            .rw-process h3 {
                margin: 5px 0;
                color: #f1f5f9;
            }

            .rw-process p {
                font-size: 13px;
                color: #cbd5e1;
                margin: 6px 0;
            }

            .rw-process button {
                width: 100%;
                padding: 10px;
                margin-top: 10px;
                border: none;
                border-radius: 8px;
                background: #0369a1;
                color: white;
                cursor: pointer;
                font-weight: bold;
            }

            .rw-process.writer button {
                background: #7c3aed;
            }

            .rw-process button:disabled {
                opacity: 0.35;
                cursor: not-allowed;
            }

            .rw-database-area {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 20px;
            }

            .rw-database {
                width: 100%;
                max-width: 230px;
                min-height: 210px;
                padding: 25px 12px;
                border: 3px solid #38bdf8;
                border-radius: 45% / 15%;
                background: #164e63;
                display: flex;
                flex-direction: column;
                justify-content: center;
                align-items: center;
                transition: all 0.3s ease;
            }

            .rw-database.reading {
                background: #064e3b;
                border-color: #34d399;
                box-shadow: 0 0 25px #34d39944;
            }

            .rw-database.writing {
                background: #422006;
                border-color: #f59e0b;
                box-shadow: 0 0 25px #f59e0b44;
            }

            .rw-database.conflict {
                background: #450a0a;
                border-color: #ef4444;
                box-shadow: 0 0 25px #ef444466;
                animation: rw-pulse 0.7s infinite;
            }

            .rw-database-icon {
                font-size: 42px;
            }

            .rw-database h2 {
                color: white;
                font-size: 17px;
                margin: 10px 0;
            }

            .rw-database-value {
                color: white;
                font-size: 45px;
                font-weight: bold;
                margin: 10px 0;
            }

            .rw-database-status {
                color: #e2e8f0;
                font-size: 13px;
            }

            .rw-lock-panel {
                background: #0f172a;
                border: 1px solid #334155;
                border-radius: 12px;
                padding: 15px;
                width: 100%;
            }

            .rw-lock-panel p {
                color: #cbd5e1;
                font-size: 13px;
                margin: 8px 0;
            }

            .rw-section {
                background: #111827;
                border: 1px solid #334155;
                border-radius: 14px;
                padding: 20px;
                margin-top: 25px;
            }

            .rw-section h2 {
                margin-bottom: 18px;
            }

            .rw-info-grid {
                display: grid;
                grid-template-columns:
                    repeat(auto-fit, minmax(160px, 1fr));
                gap: 15px;
            }

            .rw-info-card {
                background: #1e293b;
                border: 1px solid #334155;
                border-radius: 10px;
                padding: 15px;
            }

            .rw-info-card p {
                color: #94a3b8;
                font-size: 13px;
                margin-bottom: 10px;
            }

            .rw-info-card h2 {
                color: #38bdf8;
                margin: 0;
            }

            .rw-status-card {
                background: #1e293b;
                border-left: 4px solid #38bdf8;
                padding: 15px;
                border-radius: 10px;
            }

            .rw-status-card p {
                color: #cbd5e1;
                font-size: 13px;
                margin: 8px 0;
            }

            .rw-status-card.reading {
                border-color: #34d399;
            }

            .rw-status-card.writing {
                border-color: #f59e0b;
            }

            .rw-status-card.blocked {
                border-color: #ef4444;
            }

            .rw-status-card.completed {
                border-color: #a78bfa;
            }

            .rw-moving-data {
                position: fixed;
                z-index: 9999;
                pointer-events: none;
                font-size: 25px;
                transition:
                    left 0.5s ease,
                    top 0.5s ease,
                    opacity 0.2s ease;
            }

            .rw-legend {
                display: flex;
                justify-content: center;
                flex-wrap: wrap;
                gap: 20px;
                margin-top: 25px;
                color: #cbd5e1;
                font-size: 13px;
            }

            .rw-dot {
                display: inline-block;
                width: 10px;
                height: 10px;
                border-radius: 50%;
                margin-right: 5px;
            }

            .rw-message {
                background: #0f172a;
                border: 1px solid #334155;
                border-radius: 10px;
                padding: 15px;
                color: #38bdf8;
                margin-top: 20px;
            }

            @keyframes rw-pulse {
                0%, 100% {
                    filter: brightness(1);
                }

                50% {
                    filter: brightness(1.2);
                }
            }

            @media (max-width: 900px) {

                .rw-scene {
                    grid-template-columns: 1fr;
                }

                .rw-column {
                    display: grid;
                    grid-template-columns:
                        repeat(auto-fit, minmax(120px, 1fr));
                }

                .rw-column-title {
                    grid-column: 1 / -1;
                }

                .rw-database-area {
                    margin: 15px 0;
                }
            }

        `;

        document.head.appendChild(style);

    }

    // ==================================================
    // CREATE INTERFACE
    // ==================================================

    mainContent.innerHTML = `

        <header>

            <h1>Readers - Writers</h1>

            <p>
                Interactive Shared Database,
                Concurrent Reading and Exclusive Writing
            </p>

        </header>

        <div class="pc-stats">

            <div class="pc-stat">
                <p>Active Readers</p>
                <h2 id="rw-active-readers">0</h2>
            </div>

            <div class="pc-stat">
                <p>Active Writers</p>
                <h2 id="rw-active-writers">0</h2>
            </div>

            <div class="pc-stat">
                <p>Total Reads</p>
                <h2 id="rw-total-reads">0</h2>
            </div>

            <div class="pc-stat">
                <p>Total Writes</p>
                <h2 id="rw-total-writes">0</h2>
            </div>

            <div class="pc-stat">
                <p>Database Value</p>
                <h2 id="rw-value">100</h2>
            </div>

            <div class="pc-stat">
                <p>Data Conflicts</p>
                <h2 id="rw-conflicts">0</h2>
            </div>

        </div>

        <div class="pc-controls">

            <button id="rw-safe">
                Synchronized
            </button>

            <button id="rw-unsafe">
                Unsynchronized
            </button>

        </div>

        <div class="cmp-mode safe" id="rw-mode">

            Synchronization Enabled

        </div>

        <div class="pc-controls">

            <button id="rw-start">
                ▶ Start Auto
            </button>

            <button id="rw-pause">
                ⏸ Pause
            </button>

            <button id="rw-step">
                ⏭ Next Step
            </button>

            <button id="rw-reset">
                ↻ Reset
            </button>

            <label>Speed:</label>

            <select id="rw-speed">

                <option value="1800">
                    Slow
                </option>

                <option value="1000" selected>
                    Normal
                </option>

                <option value="400">
                    Fast
                </option>

            </select>

        </div>

        <div class="rw-workspace" id="rw-workspace">

            <h2>Shared Database Simulation</h2>

            <p class="rw-subtitle">

                Three Readers - Two Writers -
                One Shared Resource

            </p>

            <div class="rw-scene">

                <div class="rw-column"
                     id="rw-reader-column">
                </div>

                <div class="rw-database-area">

                    <div class="rw-database"
                         id="rw-database">

                        <div class="rw-database-icon">
                            🗄️
                        </div>

                        <h2>Shared Database</h2>

                        <div class="rw-database-value"
                             id="rw-database-value">
                            100
                        </div>

                        <div class="rw-database-status"
                             id="rw-database-status">
                            Available
                        </div>

                    </div>

                    <div class="rw-lock-panel">

                        <p>
                            Database Semaphore:
                            <strong id="rw-db-lock">
                                1
                            </strong>
                        </p>

                        <p>
                            Reader Count Mutex:
                            <strong id="rw-mutex">
                                1
                            </strong>
                        </p>

                        <p>
                            Reader Count:
                            <strong id="rw-reader-count">
                                0
                            </strong>
                        </p>

                    </div>

                </div>

                <div class="rw-column"
                     id="rw-writer-column">
                </div>

            </div>

            <div class="rw-legend">

                <span>
                    <i class="rw-dot"
                       style="background:#38bdf8"></i>
                    Idle
                </span>

                <span>
                    <i class="rw-dot"
                       style="background:#34d399"></i>
                    Reading
                </span>

                <span>
                    <i class="rw-dot"
                       style="background:#f59e0b"></i>
                    Writing
                </span>

                <span>
                    <i class="rw-dot"
                       style="background:#ef4444"></i>
                    Blocked
                </span>

                <span>
                    <i class="rw-dot"
                       style="background:#a78bfa"></i>
                    Completed
                </span>

            </div>

            <div class="rw-message"
                 id="rw-message">

                Click any reader or writer button
                to manually access the database.

            </div>

        </div>

        <div class="rw-section">

            <h2>Synchronization Statistics</h2>

            <div class="rw-info-grid">

                <div class="rw-info-card">

                    <p>Waiting Readers</p>

                    <h2 id="rw-waiting-readers">
                        0
                    </h2>

                </div>

                <div class="rw-info-card">

                    <p>Waiting Writers</p>

                    <h2 id="rw-waiting-writers">
                        0
                    </h2>

                </div>

                <div class="rw-info-card">

                    <p>Expected Database Value</p>

                    <h2 id="rw-expected-value">
                        100
                    </h2>

                </div>

                <div class="rw-info-card">

                    <p>Lost Updates</p>

                    <h2 id="rw-lost-updates">
                        0
                    </h2>

                </div>

                <div class="rw-info-card">

                    <p>Data Integrity</p>

                    <h2 id="rw-integrity">
                        SAFE
                    </h2>

                </div>

                <div class="rw-info-card">

                    <p>Execution Steps</p>

                    <h2 id="rw-execution-steps">
                        0
                    </h2>

                </div>

            </div>

        </div>

        <div class="rw-section">

            <h2>Process Status</h2>

            <div class="rw-info-grid"
                 id="rw-process-status">
            </div>

        </div>

        <div class="pc-log-container"
             style="margin-top:25px">

            <h2>Execution Log</h2>

            <div class="pc-log"
                 id="rw-log">
            </div>

        </div>

    `;

    // ==================================================
    // HELPER FUNCTIONS
    // ==================================================

    const get = id => document.getElementById(id);

    const workspace = get("rw-workspace");

    const active = () => workspace.isConnected;

    const activeReaders = () =>
        readers.filter(r => r.state === "Reading");

    const activeWriters = () =>
        writers.filter(w => w.state === "Writing");

    const allProcesses = () =>
        [...readers, ...writers];

    const finished = () =>
        allProcesses().length > 0 &&
        allProcesses().every(
            p => p.state === "Completed"
        );

    // ==================================================
    // EXECUTION LOG
    // ==================================================

    function addLog(message, color = "#cbd5e1") {

        const entry = document.createElement("div");

        const time = new Date().toLocaleTimeString();

        entry.textContent =
            "[" + time + "] " + message;

        entry.style.color = color;

        get("rw-log").prepend(entry);

    }

    // ==================================================
    // DISPLAY MESSAGE
    // ==================================================

    function showMessage(
        message,
        color = "#38bdf8"
    ) {

        get("rw-message").textContent = message;

        get("rw-message").style.color = color;

    }

    // ==================================================
    // CREATE READER AND WRITER DATA
    // ==================================================

    function initializeProcesses() {

        readers = Array.from(
            { length: READER_COUNT },
            (_, id) => ({

                id: id,

                name: "R" + id,

                type: "Reader",

                state: "Idle",

                operations: 0,

                target: TARGET_READS,

                snapshot: null,

                lastValue: null,

                waitingReason: ""

            })
        );

        writers = Array.from(
            { length: WRITER_COUNT },
            (_, id) => ({

                id: id,

                name: "W" + id,

                type: "Writer",

                state: "Idle",

                operations: 0,

                target: TARGET_WRITES,

                snapshot: null,

                pendingValue: null,

                waitingReason: ""

            })
        );

    }

    // ==================================================
    // CREATE PROCESS CARDS
    // ==================================================

    function createProcesses() {

        get("rw-reader-column").innerHTML = `

            <div class="rw-column-title">
                READERS
            </div>

        `;

        get("rw-writer-column").innerHTML = `

            <div class="rw-column-title">
                WRITERS
            </div>

        `;

        allProcesses().forEach(p => {

            const card = document.createElement("div");

            card.id = "rw-process-" + p.name;

            card.className =
                "rw-process " +
                p.type.toLowerCase();

            card.innerHTML = `

                <div class="rw-process-icon">

                    ${p.type === "Reader"
                        ? "👤"
                        : "✍️"}

                </div>

                <h3>
                    ${p.type} ${p.name}
                </h3>

                <p id="rw-state-${p.name}">
                    Idle
                </p>

                <p id="rw-count-${p.name}">
                    Operations: 0/${p.target}
                </p>

                <p id="rw-detail-${p.name}">
                    Ready
                </p>

                <button id="rw-button-${p.name}">

                    ${p.type === "Reader"
                        ? "Start Read"
                        : "Start Write"}

                </button>

            `;

            const column =
                p.type === "Reader"
                    ? get("rw-reader-column")
                    : get("rw-writer-column");

            column.appendChild(card);

            get("rw-button-" + p.name).onclick =
                () => manualAction(p);

        });

    }

    // ==================================================
    // DATA MOVEMENT ANIMATION
    // ==================================================

    function animateData(from, to, symbol) {

        if (!active() || !from || !to) {

            return;

        }

        const start = from.getBoundingClientRect();

        const end = to.getBoundingClientRect();

        const item = document.createElement("div");

        item.className = "rw-moving-data";

        item.textContent = symbol;

        item.style.left =
            start.left + start.width / 2 + "px";

        item.style.top =
            start.top + start.height / 2 + "px";

        document.body.appendChild(item);

        requestAnimationFrame(() => {

            requestAnimationFrame(() => {

                item.style.left =
                    end.left + end.width / 2 + "px";

                item.style.top =
                    end.top + end.height / 2 + "px";

            });

        });

        setTimeout(() => {

            item.remove();

        }, 550);

    }

    // ==================================================
    // RECORD DATA CONFLICT
    // ==================================================

    function recordConflict(message) {

        conflicts++;

        addLog(
            "CONFLICT: " + message,
            "#f87171"
        );

        showMessage(
            message,
            "#f87171"
        );

    }

    // ==================================================
    // START READING
    // ==================================================

    function startRead(reader) {

        if (reader.state === "Completed") {

            return;

        }

        // Synchronized mode:
        // Writers must have exclusive access.

        if (
            synchronized &&
            activeWriters().length > 0
        ) {

            reader.state = "Blocked";

            reader.waitingReason =
                "Database held by writer";

            addLog(
                `${reader.name} blocked: ` +
                "writer owns the database.",
                "#f87171"
            );

            showMessage(
                `${reader.name} must wait for the writer.`,
                "#f87171"
            );

            return;

        }

        const firstReader =
            activeReaders().length === 0;

        reader.state = "Reading";

        reader.snapshot = databaseValue;

        reader.waitingReason = "";

        if (synchronized && firstReader) {

            addLog(
                `${reader.name} is the first reader. ` +
                "Database semaphore acquired.",
                "#38bdf8"
            );

        }

        addLog(
            `${reader.name} starts reading. ` +
            `Value = ${reader.snapshot}.`,
            "#34d399"
        );

        showMessage(
            `${reader.name} is reading the database.`,
            "#34d399"
        );

        animateData(

            get("rw-database"),

            get("rw-process-" + reader.name),

            "📄"

        );

        // Unsafe mode allows reader-writer overlap.

        if (
            !synchronized &&
            activeWriters().length > 0
        ) {

            recordConflict(
                `${reader.name} is reading while ` +
                "a writer is modifying the database."
            );

        }

    }

    // ==================================================
    // FINISH READING
    // ==================================================

    function finishRead(reader) {

        if (reader.state !== "Reading") {

            return;

        }

        // Detect whether the database changed
        // during the read operation.

        if (
            !synchronized &&
            reader.snapshot !== databaseValue
        ) {

            recordConflict(
                `${reader.name} observed a changing value: ` +
                `${reader.snapshot} → ${databaseValue}.`
            );

        }

        reader.lastValue = reader.snapshot;

        reader.operations++;

        totalReads++;

        reader.state =
            reader.operations >= reader.target
                ? "Completed"
                : "Idle";

        addLog(
            `${reader.name} finishes reading. ` +
            `Read value = ${reader.lastValue}. ` +
            `Reads: ${reader.operations}/${reader.target}.`,
            "#34d399"
        );

        reader.snapshot = null;

        if (
            synchronized &&
            activeReaders().length === 0
        ) {

            addLog(
                `${reader.name} is the last reader. ` +
                "Database semaphore released.",
                "#38bdf8"
            );

        }

        showMessage(
            `${reader.name} completed a read operation.`,
            "#34d399"
        );

    }

    // ==================================================
    // START WRITING
    // ==================================================

    function startWrite(writer) {

        if (writer.state === "Completed") {

            return;

        }

        // Synchronized mode:
        // No readers or other writers may be active.

        if (
            synchronized &&
            (
                activeReaders().length > 0 ||
                activeWriters().length > 0
            )
        ) {

            writer.state = "Blocked";

            writer.waitingReason =
                activeReaders().length > 0
                    ? "Active readers"
                    : "Another writer";

            addLog(
                `${writer.name} blocked: ` +
                `${writer.waitingReason}.`,
                "#f87171"
            );

            showMessage(
                `${writer.name} is waiting for ` +
                "exclusive database access.",
                "#f87171"
            );

            return;

        }

        // Read-modify-write operation

        writer.snapshot = databaseValue;

        writer.pendingValue =
            writer.snapshot + WRITE_INCREMENT;

        writer.state = "Writing";

        writer.waitingReason = "";

        if (synchronized) {

            addLog(
                `${writer.name} acquired exclusive ` +
                "database access.",
                "#a78bfa"
            );

        }

        addLog(
            `${writer.name} starts writing. ` +
            `Read ${writer.snapshot}, ` +
            `pending value ${writer.pendingValue}.`,
            "#fbbf24"
        );

        showMessage(
            `${writer.name} is preparing a database update.`,
            "#fbbf24"
        );

        animateData(

            get("rw-process-" + writer.name),

            get("rw-database"),

            "📝"

        );

        if (
            !synchronized &&
            activeReaders().length > 0
        ) {

            recordConflict(
                `${writer.name} is writing while ` +
                "readers are active."
            );

        }

        if (
            !synchronized &&
            activeWriters().length > 1
        ) {

            recordConflict(
                "Multiple writers are modifying " +
                "the database concurrently."
            );

        }

    }

    // ==================================================
    // FINISH WRITING
    // ==================================================

    function finishWrite(writer) {

        if (writer.state !== "Writing") {

            return;

        }

        const previousValue = databaseValue;

        // Detect stale read-modify-write snapshots.

        const staleSnapshot =
            !synchronized &&
            writer.snapshot !== databaseValue;

        const expectedAfterWrite =
            databaseValue + WRITE_INCREMENT;

        // Commit pending value.

        databaseValue = writer.pendingValue;

        if (staleSnapshot) {

            const lostAmount =
                expectedAfterWrite - databaseValue;

            const lostOperations =
                Math.max(
                    0,
                    lostAmount / WRITE_INCREMENT
                );

            lostUpdates += lostOperations;

            recordConflict(
                `${writer.name} committed a stale update. ` +
                `Expected ${expectedAfterWrite}, ` +
                `actual ${databaseValue}.`
            );

        }

        writer.operations++;

        totalWrites++;

        writer.state =
            writer.operations >= writer.target
                ? "Completed"
                : "Idle";

        addLog(
            `${writer.name} committed update: ` +
            `${previousValue} → ${databaseValue}. ` +
            `Writes: ${writer.operations}/${writer.target}.`,
            "#fbbf24"
        );

        writer.snapshot = null;

        writer.pendingValue = null;

        if (synchronized) {

            addLog(
                `${writer.name} released the database.`,
                "#a78bfa"
            );

        }

        if (!staleSnapshot) {

            showMessage(
                `${writer.name} updated the database ` +
                `to ${databaseValue}.`,
                "#fbbf24"
            );

        }

        animateData(

            get("rw-process-" + writer.name),

            get("rw-database"),

            "💾"

        );

    }

    // ==================================================
    // EXECUTE ONE PROCESS OPERATION
    // ==================================================

    function executeProcess(process) {

        if (process.state === "Completed") {

            return;

        }

        if (process.type === "Reader") {

            if (process.state === "Reading") {

                finishRead(process);

            } else {

                startRead(process);

            }

        } else {

            if (process.state === "Writing") {

                finishWrite(process);

            } else {

                startWrite(process);

            }

        }

    }

    // ==================================================
    // UPDATE STATISTICS
    // ==================================================

    function updateStatistics() {

        const reading = activeReaders().length;

        const writing = activeWriters().length;

        const expectedValue =
            INITIAL_VALUE +
            totalWrites * WRITE_INCREMENT;

        get("rw-active-readers").textContent =
            reading;

        get("rw-active-writers").textContent =
            writing;

        get("rw-total-reads").textContent =
            totalReads;

        get("rw-total-writes").textContent =
            totalWrites;

        get("rw-value").textContent =
            databaseValue;

        get("rw-conflicts").textContent =
            conflicts;

        get("rw-conflicts").style.color =
            conflicts > 0
                ? "#ef4444"
                : "#34d399";

        get("rw-waiting-readers").textContent =
            readers.filter(
                r => r.state === "Blocked"
            ).length;

        get("rw-waiting-writers").textContent =
            writers.filter(
                w => w.state === "Blocked"
            ).length;

        get("rw-expected-value").textContent =
            expectedValue;

        get("rw-lost-updates").textContent =
            lostUpdates;

        get("rw-lost-updates").style.color =
            lostUpdates > 0
                ? "#ef4444"
                : "#34d399";

        get("rw-execution-steps").textContent =
            executionStep;

        get("rw-reader-count").textContent =
            reading;

        get("rw-db-lock").textContent =
            synchronized
                ? reading > 0 || writing > 0
                    ? "0 - Locked"
                    : "1 - Available"
                : "OFF";

        // Reader-count updates are atomic
        // within one simulated JavaScript step.

        get("rw-mutex").textContent =
            synchronized
                ? "1 - Available"
                : "OFF";

        const integrity =
            databaseValue !== expectedValue
                ? "CORRUPTED"
                : conflicts > 0
                    ? "CONFLICTS"
                    : "SAFE";

        get("rw-integrity").textContent =
            integrity;

        get("rw-integrity").style.color =
            integrity === "SAFE"
                ? "#34d399"
                : "#ef4444";

    }

    // ==================================================
    // UPDATE DATABASE APPEARANCE
    // ==================================================

    function updateDatabase() {

        const database = get("rw-database");

        const reading = activeReaders().length;

        const writing = activeWriters().length;

        database.className = "rw-database";

        get("rw-database-value").textContent =
            databaseValue;

        if (
            writing > 1 ||
            (reading > 0 && writing > 0)
        ) {

            database.classList.add("conflict");

            get("rw-database-status").textContent =
                "⚠ Concurrent Access Conflict";

        }

        else if (writing > 0) {

            database.classList.add("writing");

            get("rw-database-status").textContent =
                synchronized
                    ? "🔒 Exclusive Write Lock"
                    : "Writing Without Lock";

        }

        else if (reading > 0) {

            database.classList.add("reading");

            get("rw-database-status").textContent =
                `${reading} Active Reader(s)`;

        }

        else {

            get("rw-database-status").textContent =
                "🔓 Available";

        }

    }

    // ==================================================
    // UPDATE PROCESS CARDS
    // ==================================================

    function updateProcesses() {

        allProcesses().forEach(p => {

            const card =
                get("rw-process-" + p.name);

            const button =
                get("rw-button-" + p.name);

            card.className =
                "rw-process " +
                p.type.toLowerCase() + " " +
                p.state.toLowerCase();

            get("rw-state-" + p.name).textContent =
                p.state;

            get("rw-count-" + p.name).textContent =
                `Operations: ${p.operations}/${p.target}`;

            let detail = "Ready";

            if (p.state === "Reading") {

                detail =
                    "Reading value: " + p.snapshot;

            }

            else if (p.state === "Writing") {

                detail =
                    "Pending value: " + p.pendingValue;

            }

            else if (p.state === "Blocked") {

                detail = p.waitingReason;

            }

            else if (p.state === "Completed") {

                detail = "All operations completed";

            }

            get("rw-detail-" + p.name).textContent =
                detail;

            if (p.state === "Completed") {

                button.textContent = "Completed ✓";

            }

            else if (p.state === "Blocked") {

                button.textContent = "Retry Access";

            }

            else if (p.state === "Reading") {

                button.textContent = "Finish Read";

            }

            else if (p.state === "Writing") {

                button.textContent = "Finish Write";

            }

            else {

                button.textContent =
                    p.type === "Reader"
                        ? "Start Read"
                        : "Start Write";

            }

            button.disabled =
                automatic ||
                p.state === "Completed";

        });

    }

    // ==================================================
    // UPDATE DETAILED PROCESS STATUS
    // ==================================================

    function updateProcessStatus() {

        const container =
            get("rw-process-status");

        container.innerHTML = "";

        allProcesses().forEach(p => {

            const card =
                document.createElement("div");

            card.className =
                "rw-status-card " +
                p.state.toLowerCase();

            card.innerHTML = `

                <h3>
                    ${p.type} ${p.name}
                </h3>

                <p>
                    State: ${p.state}
                </p>

                <p>
                    Operations:
                    ${p.operations}/${p.target}
                </p>

                <p>
                    Snapshot:
                    ${p.snapshot === null
                        ? "None"
                        : p.snapshot}
                </p>

                <p>

                    ${p.type === "Reader"

                        ? "Last Read: " +
                          (p.lastValue === null
                              ? "None"
                              : p.lastValue)

                        : "Pending Write: " +
                          (p.pendingValue === null
                              ? "None"
                              : p.pendingValue)

                    }

                </p>

                <p>
                    Waiting:
                    ${p.waitingReason || "No"}
                </p>

            `;

            container.appendChild(card);

        });

    }

    // ==================================================
    // UPDATE EXECUTION CONTROLS
    // ==================================================

    function updateControls() {

        get("rw-start").disabled =
            automatic || finished();

        get("rw-step").disabled =
            automatic || finished();

        get("rw-pause").disabled =
            !automatic;

        get("rw-safe").classList.toggle(

            "cmp-selected-safe",

            synchronized

        );

        get("rw-unsafe").classList.toggle(

            "cmp-selected-unsafe",

            !synchronized

        );

    }

    // ==================================================
    // REFRESH INTERFACE
    // ==================================================

    function refresh() {

        if (!active()) {

            return;

        }

        updateStatistics();

        updateDatabase();

        updateProcesses();

        updateProcessStatus();

        updateControls();

    }

    // ==================================================
    // CHECK SIMULATION COMPLETION
    // ==================================================

    function checkCompletion() {

        if (!finished()) {

            return;

        }

        stopAuto();

        const expectedValue =
            INITIAL_VALUE +
            totalWrites * WRITE_INCREMENT;

        addLog(
            "All reader and writer operations completed.",
            "#38bdf8"
        );

        addLog(
            `Total Reads: ${totalReads}, ` +
            `Total Writes: ${totalWrites}.`
        );

        addLog(
            `Expected database value: ${expectedValue}.`
        );

        addLog(
            `Actual database value: ${databaseValue}.`
        );

        if (
            conflicts === 0 &&
            databaseValue === expectedValue
        ) {

            addLog(
                "SUCCESS: All operations completed " +
                "without synchronization conflicts.",
                "#34d399"
            );

            showMessage(
                "Simulation completed successfully. " +
                "Database integrity preserved.",
                "#34d399"
            );

        } else {

            addLog(
                `WARNING: ${conflicts} conflicts, ` +
                `${lostUpdates} lost updates.`,
                "#f87171"
            );

            showMessage(
                "Simulation completed with " +
                "synchronization conflicts.",
                "#f87171"
            );

        }

    }

    // ==================================================
    // MANUAL EXECUTION
    // ==================================================

    function manualAction(process) {

        if (
            !active() ||
            automatic ||
            finished() ||
            process.state === "Completed"
        ) {

            return;

        }

        executionStep++;

        executeProcess(process);

        checkCompletion();

        refresh();

    }

    // ==================================================
    // NEXT STEP - ROUND ROBIN
    // ==================================================

    function nextStep() {

        if (!active() || finished()) {

            stopAuto();

            return;

        }

        const processes = allProcesses();

        let process = processes[currentTurn];

        while (process.state === "Completed") {

            currentTurn =
                (currentTurn + 1) % processes.length;

            process = processes[currentTurn];

        }

        currentTurn =
            (currentTurn + 1) % processes.length;

        executionStep++;

        executeProcess(process);

        checkCompletion();

        refresh();

    }

    // ==================================================
    // AUTOMATIC EXECUTION
    // ==================================================

    function startAuto() {

        if (
            !active() ||
            automatic ||
            finished()
        ) {

            return;

        }

        automatic = true;

        addLog(
            "Automatic execution started.",
            "#38bdf8"
        );

        timer = setInterval(

            nextStep,

            speed

        );

        refresh();

    }

    // ==================================================
    // STOP AUTOMATIC EXECUTION
    // ==================================================

    function stopAuto() {

        clearInterval(timer);

        timer = null;

        automatic = false;

        if (active()) {

            refresh();

        }

    }

    // ==================================================
    // RESET SIMULATION
    // ==================================================

    function resetSimulation(
        mode = synchronized
    ) {

        stopAuto();

        synchronized = mode;

        databaseValue = INITIAL_VALUE;

        totalReads = 0;

        totalWrites = 0;

        conflicts = 0;

        lostUpdates = 0;

        currentTurn = 0;

        executionStep = 0;

        initializeProcesses();

        createProcesses();

        get("rw-log").innerHTML = "";

        get("rw-mode").className =
            "cmp-mode " +
            (synchronized ? "safe" : "unsafe");

        get("rw-mode").textContent =
            synchronized

                ? "Synchronization Enabled — " +
                  "Concurrent Readers and Exclusive Writers"

                : "Synchronization Disabled — " +
                  "Unrestricted Concurrent Access";

        addLog(
            "Readers-Writers simulation initialized.",
            "#38bdf8"
        );

        addLog(
            "Three readers and two writers created."
        );

        addLog(
            "Initial database value: 100."
        );

        addLog(
            "Each reader must complete four reads."
        );

        addLog(
            "Each writer must complete three writes."
        );

        addLog(
            "Each write increments the database by 10."
        );

        if (synchronized) {

            addLog(
                "Database semaphore initialized to 1.",
                "#34d399"
            );

            addLog(
                "Multiple readers may access " +
                "the database together.",
                "#34d399"
            );

            addLog(
                "Writers require exclusive access.",
                "#34d399"
            );

        } else {

            addLog(
                "WARNING: Synchronization disabled.",
                "#f87171"
            );

            addLog(
                "Concurrent access may cause " +
                "lost updates and inconsistent reads.",
                "#f87171"
            );

        }

        showMessage(
            "Select a reader or writer to begin " +
            "manual execution."
        );

        refresh();

    }

    // ==================================================
    // CONNECT CONTROL BUTTONS
    // ==================================================

    get("rw-safe").onclick = () => {

        resetSimulation(true);

    };

    get("rw-unsafe").onclick = () => {

        resetSimulation(false);

    };

    get("rw-start").onclick = startAuto;

    get("rw-pause").onclick = () => {

        stopAuto();

        addLog(
            "Automatic execution paused.",
            "#38bdf8"
        );

    };

    get("rw-step").onclick = nextStep;

    get("rw-reset").onclick = () => {

        resetSimulation();

    };

    // ==================================================
    // SPEED CONTROL
    // ==================================================

    get("rw-speed").onchange = event => {

        const wasRunning = automatic;

        stopAuto();

        speed = Number(event.target.value);

        if (wasRunning) {

            startAuto();

        }

    };

    // ==================================================
    // INITIALIZE SIMULATION
    // ==================================================

    initializeProcesses();

    createProcesses();

    resetSimulation(true);

}

// ======================================================
// END OF READERS WRITERS MODULE
// ======================================================
