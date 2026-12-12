
// ======================================================
// SYNCLAB - CRITICAL SECTION
// Complete Interactive Simulation
// ======================================================

function renderCriticalSection() {

    // ==================================================
    // CONFIGURATION
    // ==================================================

    const PROCESS_COUNT = 4;
    const TARGET_OPERATIONS = 25;
    const EXPECTED_TOTAL =
        PROCESS_COUNT * TARGET_OPERATIONS;

    let mode = "mutex";
    let processes = [];
    let counter = 0;
    let owner = null;
    let waitingQueue = [];

    let totalOperations = 0;
    let violations = 0;
    let executionSteps = 0;

    let automatic = false;
    let timer = null;
    let speed = 500;
    let currentTurn = 0;

    // ==================================================
    // MODULE CSS
    // ==================================================

    if (!document.getElementById("cs-module-css")) {

        const style = document.createElement("style");

        style.id = "cs-module-css";

        style.textContent = `

            .cs-workspace {
                background: #111827;
                border: 1px solid #334155;
                border-radius: 16px;
                padding: 25px;
                margin-top: 25px;
            }

            .cs-workspace h2 {
                text-align: center;
                margin-bottom: 15px;
            }

            .cs-subtitle {
                text-align: center;
                color: #94a3b8;
                margin-bottom: 25px;
            }

            .cs-process-grid {
                display: grid;
                grid-template-columns:
                    repeat(auto-fit, minmax(160px, 1fr));
                gap: 15px;
            }

            .cs-process {
                background: #1e293b;
                border: 2px solid #38bdf8;
                border-radius: 14px;
                padding: 18px;
                text-align: center;
                transition: all 0.3s ease;
            }

            .cs-process-icon {
                font-size: 38px;
                margin-bottom: 8px;
            }

            .cs-process h3 {
                color: #f1f5f9;
                margin: 8px 0;
            }

            .cs-process p {
                color: #cbd5e1;
                font-size: 13px;
                margin: 8px 0;
            }

            .cs-process.entry {
                border-color: #f59e0b;
                background: #422006;
            }

            .cs-process.waiting {
                border-color: #ef4444;
                background: #450a0a;
            }

            .cs-process.critical {
                border-color: #34d399;
                background: #064e3b;
                animation: cs-pulse 1s infinite;
            }

            .cs-process.exit {
                border-color: #a78bfa;
                background: #312e81;
            }

            .cs-process.completed {
                border-color: #a78bfa;
                background: #312e81;
            }

            .cs-process button {
                width: 100%;
                padding: 10px;
                margin-top: 10px;
                background: #0369a1;
                color: white;
                border: none;
                border-radius: 8px;
                font-weight: bold;
                cursor: pointer;
            }

            .cs-process button:disabled {
                opacity: 0.35;
                cursor: not-allowed;
            }

            .cs-flow-arrow {
                text-align: center;
                color: #38bdf8;
                font-size: 30px;
                margin: 12px 0;
            }

            .cs-section {
                padding: 20px;
                border-radius: 14px;
                border: 2px solid #334155;
                background: #1e293b;
                text-align: center;
                transition: all 0.3s ease;
            }

            .cs-section h3 {
                margin-bottom: 10px;
            }

            .cs-section p {
                color: #cbd5e1;
                font-size: 13px;
                margin: 8px 0;
            }

            .cs-remainder {
                border-color: #38bdf8;
                background: #172c45;
            }

            .cs-entry {
                border-color: #f59e0b;
                background: #422006;
            }

            .cs-critical {
                border-color: #34d399;
                background: #064e3b;
            }

            .cs-critical.violation {
                background: #450a0a;
                border-color: #ef4444;
                box-shadow: 0 0 25px #ef444444;
                animation: cs-pulse 0.7s infinite;
            }

            .cs-exit {
                border-color: #a78bfa;
                background: #312e81;
            }

            .cs-process-list {
                display: flex;
                justify-content: center;
                flex-wrap: wrap;
                gap: 12px;
                min-height: 50px;
                align-items: center;
                margin-top: 15px;
            }

            .cs-token {
                min-width: 70px;
                padding: 12px;
                border-radius: 10px;
                background: #0f172a;
                border: 1px solid #64748b;
                color: #f1f5f9;
                font-weight: bold;
            }

            .cs-token.waiting {
                border-color: #ef4444;
                color: #fca5a5;
            }

            .cs-token.critical {
                border-color: #34d399;
                color: #86efac;
            }

            .cs-token.exit {
                border-color: #a78bfa;
                color: #ddd6fe;
            }

            .cs-empty {
                color: #94a3b8;
                font-size: 13px;
            }

            .cs-counter-box {
                background: #0f172a;
                border: 2px solid #34d399;
                border-radius: 14px;
                padding: 20px;
                max-width: 250px;
                margin: 20px auto;
            }

            .cs-counter-value {
                color: #f1f5f9;
                font-size: 48px;
                font-weight: bold;
                margin: 10px 0;
            }

            .cs-info-grid {
                display: grid;
                grid-template-columns:
                    repeat(auto-fit, minmax(160px, 1fr));
                gap: 15px;
                margin-top: 20px;
            }

            .cs-info-card {
                background: #1e293b;
                border: 1px solid #334155;
                border-radius: 12px;
                padding: 18px;
            }

            .cs-info-card p {
                color: #94a3b8;
                font-size: 13px;
                margin-bottom: 10px;
            }

            .cs-info-card h2 {
                color: #38bdf8;
                margin: 0;
                font-size: 24px;
            }

            .cs-status-card {
                background: #1e293b;
                border-left: 4px solid #38bdf8;
                border-radius: 10px;
                padding: 15px;
            }

            .cs-status-card p {
                color: #cbd5e1;
                font-size: 13px;
                margin: 8px 0;
            }

            .cs-status-card.waiting {
                border-color: #ef4444;
            }

            .cs-status-card.critical {
                border-color: #34d399;
            }

            .cs-status-card.exit,
            .cs-status-card.completed {
                border-color: #a78bfa;
            }

            .cs-message {
                background: #0f172a;
                border: 1px solid #334155;
                border-radius: 10px;
                padding: 15px;
                color: #38bdf8;
                margin-top: 20px;
            }

            .cs-progress {
                background: #334155;
                height: 8px;
                border-radius: 10px;
                overflow: hidden;
                margin-top: 12px;
            }

            .cs-progress-fill {
                background: #38bdf8;
                height: 100%;
                width: 0%;
                transition: width 0.3s ease;
            }

            .cs-moving-token {
                position: fixed;
                z-index: 9999;
                pointer-events: none;
                background: #0369a1;
                color: white;
                border: 2px solid #7dd3fc;
                border-radius: 10px;
                padding: 10px;
                font-weight: bold;
                transform: translate(-50%, -50%);
                transition:
                    left 0.35s ease,
                    top 0.35s ease;
            }

            .cs-legend {
                display: flex;
                flex-wrap: wrap;
                justify-content: center;
                gap: 18px;
                margin-top: 20px;
                color: #cbd5e1;
                font-size: 13px;
            }

            .cs-dot {
                display: inline-block;
                width: 10px;
                height: 10px;
                border-radius: 50%;
                margin-right: 5px;
            }

            @keyframes cs-pulse {

                0%, 100% {
                    filter: brightness(1);
                }

                50% {
                    filter: brightness(1.2);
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

            <h1>Critical Section</h1>

            <p>
                Mutual Exclusion, Mutex, Binary Semaphore
                and Race Condition Simulation
            </p>

        </header>

        <div class="pc-stats">

            <div class="pc-stat">
                <p>Processes</p>
                <h2>4</h2>
            </div>

            <div class="pc-stat">
                <p>Shared Counter</p>
                <h2 id="cs-counter">0</h2>
            </div>

            <div class="pc-stat">
                <p>Inside Critical Section</p>
                <h2 id="cs-inside">0</h2>
            </div>

            <div class="pc-stat">
                <p>Waiting Processes</p>
                <h2 id="cs-waiting">0</h2>
            </div>

            <div class="pc-stat">
                <p>Violations</p>
                <h2 id="cs-violations">0</h2>
            </div>

            <div class="pc-stat">
                <p>Lost Updates</p>
                <h2 id="cs-lost">0</h2>
            </div>

        </div>

        <div class="pc-controls">

            <button id="cs-mutex">
                Mutex
            </button>

            <button id="cs-semaphore">
                Binary Semaphore
            </button>

            <button id="cs-unsafe">
                No Synchronization
            </button>

        </div>

        <div class="cmp-mode safe" id="cs-mode">

            Mutex Synchronization Enabled

        </div>

        <div class="pc-controls">

            <button id="cs-start">
                ▶ Start Auto
            </button>

            <button id="cs-pause">
                ⏸ Pause
            </button>

            <button id="cs-step">
                ⏭ Next Step
            </button>

            <button id="cs-reset">
                ↻ Reset
            </button>

            <label>Speed:</label>

            <select id="cs-speed">

                <option value="1200">
                    Slow
                </option>

                <option value="500" selected>
                    Normal
                </option>

                <option value="100">
                    Fast
                </option>

                <option value="15">
                    Very Fast
                </option>

            </select>

        </div>

        <div class="cs-workspace"
             id="cs-workspace">

            <h2>Manual Process Controls</h2>

            <p class="cs-subtitle">
                Control each process independently
                or use automatic execution.
            </p>

            <div class="cs-process-grid"
                 id="cs-process-grid">
            </div>

            <div class="cs-message"
                 id="cs-message">

                Select a process to begin execution.

            </div>

        </div>

        <div class="cs-workspace">

            <h2>Critical Section Process Flow</h2>

            <p class="cs-subtitle">
                Remainder → Entry → Critical → Exit
            </p>

            <div class="cs-section cs-remainder"
                 id="cs-remainder-section">

                <h3>Remainder Section</h3>

                <p>
                    Processes performing non-critical work
                </p>

                <div class="cs-process-list"
                     id="cs-remainder-list">
                </div>

            </div>

            <div class="cs-flow-arrow">↓</div>

            <div class="cs-section cs-entry"
                 id="cs-entry-section">

                <h3>Entry Section</h3>

                <p>
                    Request synchronization resource
                </p>

                <div class="cs-process-list"
                     id="cs-entry-list">
                </div>

                <p>Waiting Queue</p>

                <div class="cs-process-list"
                     id="cs-queue-list">
                </div>

            </div>

            <div class="cs-flow-arrow">↓</div>

            <div class="cs-section cs-critical"
                 id="cs-critical-section">

                <h3>Critical Section</h3>

                <p>
                    Processes accessing shared memory
                </p>

                <div class="cs-process-list"
                     id="cs-critical-list">
                </div>

                <div class="cs-counter-box">

                    <p>Shared Counter</p>

                    <div class="cs-counter-value"
                         id="cs-shared-value">
                        0
                    </div>

                    <p id="cs-resource-status">
                        Resource Available
                    </p>

                </div>

            </div>

            <div class="cs-flow-arrow">↓</div>

            <div class="cs-section cs-exit"
                 id="cs-exit-section">

                <h3>Exit Section</h3>

                <p>
                    Release synchronization resource
                </p>

                <div class="cs-process-list"
                     id="cs-exit-list">
                </div>

            </div>

            <div class="cs-flow-arrow">↓</div>

            <div class="cs-section"
                 id="cs-completed-section"
                 style="border-color:#a78bfa">

                <h3>Completed Processes</h3>

                <div class="cs-process-list"
                     id="cs-completed-list">
                </div>

            </div>

            <div class="cs-legend">

                <span>
                    <i class="cs-dot"
                       style="background:#38bdf8"></i>
                    Remainder
                </span>

                <span>
                    <i class="cs-dot"
                       style="background:#f59e0b"></i>
                    Entry
                </span>

                <span>
                    <i class="cs-dot"
                       style="background:#ef4444"></i>
                    Waiting
                </span>

                <span>
                    <i class="cs-dot"
                       style="background:#34d399"></i>
                    Critical
                </span>

                <span>
                    <i class="cs-dot"
                       style="background:#a78bfa"></i>
                    Exit / Completed
                </span>

            </div>

        </div>

        <div class="cs-workspace">

            <h2>Synchronization Statistics</h2>

            <div class="cs-info-grid">

                <div class="cs-info-card">
                    <p>Synchronization Method</p>
                    <h2 id="cs-method">Mutex</h2>
                </div>

                <div class="cs-info-card">
                    <p>Resource Owner</p>
                    <h2 id="cs-owner">None</h2>
                </div>

                <div class="cs-info-card">
                    <p>Mutex Status</p>
                    <h2 id="cs-mutex-status">Unlocked</h2>
                </div>

                <div class="cs-info-card">
                    <p>Semaphore Value</p>
                    <h2 id="cs-sem-value">OFF</h2>
                </div>

                <div class="cs-info-card">
                    <p>Completed Increments</p>
                    <h2 id="cs-operations">0</h2>
                </div>

                <div class="cs-info-card">
                    <p>Expected Current Value</p>
                    <h2 id="cs-expected">0</h2>
                </div>

                <div class="cs-info-card">
                    <p>Final Target</p>
                    <h2>100</h2>
                </div>

                <div class="cs-info-card">
                    <p>Mutual Exclusion</p>
                    <h2 id="cs-integrity">SAFE</h2>
                </div>

                <div class="cs-info-card">
                    <p>Execution Steps</p>
                    <h2 id="cs-steps">0</h2>
                </div>

            </div>

        </div>

        <div class="cs-workspace">

            <h2>Detailed Process Status</h2>

            <div class="cs-info-grid"
                 id="cs-process-status">
            </div>

        </div>

        <div class="pc-log-container"
             style="margin-top:25px">

            <h2>Execution Log</h2>

            <div class="pc-log"
                 id="cs-log">
            </div>

        </div>

    `;

    // ==================================================
    // HELPER FUNCTIONS
    // ==================================================

    const get = id => document.getElementById(id);

    const workspace = get("cs-workspace");

    const active = () => workspace.isConnected;

    const synchronized = () => mode !== "none";

    const finished = () =>
        processes.length === PROCESS_COUNT &&
        processes.every(
            p => p.state === "Completed"
        );

    const insideProcesses = () =>
        processes.filter(
            p => p.state === "Critical"
        );

    // Exit section still holds the lock
    // until its release operation is performed.

    const resourceUsers = () =>
        processes.filter(
            p =>
                p.state === "Critical" ||
                p.state === "Exit"
        );

    // ==================================================
    // EXECUTION LOG
    // ==================================================

    function addLog(
        message,
        color = "#cbd5e1"
    ) {

        const entry = document.createElement("div");

        entry.textContent =
            "[" + new Date().toLocaleTimeString() +
            "] " + message;

        entry.style.color = color;

        get("cs-log").prepend(entry);

        // Prevent excessively large logs.

        while (get("cs-log").children.length > 600) {

            get("cs-log").lastElementChild.remove();

        }

    }

    function showMessage(
        message,
        color = "#38bdf8"
    ) {

        get("cs-message").textContent = message;

        get("cs-message").style.color = color;

    }

    // ==================================================
    // INITIALIZE PROCESS DATA
    // ==================================================

    function initializeProcesses() {

        processes = Array.from(
            { length: PROCESS_COUNT },
            (_, id) => ({

                id: id,

                name: "P" + id,

                state: "Remainder",

                operations: 0,

                localValue: null,

                pendingValue: null,

                waitingReason: ""

            })
        );

    }

    // ==================================================
    // CREATE PROCESS CONTROL CARDS
    // ==================================================

    function createProcesses() {

        const container = get("cs-process-grid");

        container.innerHTML = "";

        processes.forEach(p => {

            const card = document.createElement("div");

            card.id = "cs-process-" + p.id;

            card.className = "cs-process";

            card.innerHTML = `

                <div class="cs-process-icon">
                    👤
                </div>

                <h3>Process ${p.name}</h3>

                <p id="cs-state-${p.id}">
                    Remainder
                </p>

                <p id="cs-count-${p.id}">
                    Operations: 0/${TARGET_OPERATIONS}
                </p>

                <p id="cs-local-${p.id}">
                    Local Value: None
                </p>

                <div class="cs-progress">

                    <div class="cs-progress-fill"
                         id="cs-progress-${p.id}">
                    </div>

                </div>

                <button id="cs-button-${p.id}">
                    Request Entry
                </button>

            `;

            container.appendChild(card);

            get("cs-button-" + p.id).onclick =
                () => manualAction(p);

        });

    }

    // ==================================================
    // PROCESS MOVEMENT ANIMATION
    // ==================================================

    function animateProcess(p, fromId, toId) {

        if (!active() || speed < 100) {

            return;

        }

        const from = get(fromId);
        const to = get(toId);

        if (!from || !to) {

            return;

        }

        const start = from.getBoundingClientRect();

        const end = to.getBoundingClientRect();

        const token = document.createElement("div");

        token.className = "cs-moving-token";

        token.textContent = "👤 " + p.name;

        token.style.left =
            start.left + start.width / 2 + "px";

        token.style.top =
            start.top + start.height / 2 + "px";

        document.body.appendChild(token);

        requestAnimationFrame(() => {

            requestAnimationFrame(() => {

                token.style.left =
                    end.left + end.width / 2 + "px";

                token.style.top =
                    end.top + end.height / 2 + "px";

            });

        });

        setTimeout(() => {

            token.remove();

        }, 400);

    }

    // ==================================================
    // REQUEST ENTRY
    // ==================================================

    function requestEntry(p) {

        p.state = "Entry";

        addLog(
            `${p.name} requests entry into critical section.`,
            "#fbbf24"
        );

        showMessage(
            `${p.name} moved to the entry section.`
        );

        animateProcess(
            p,
            "cs-remainder-section",
            "cs-entry-section"
        );

    }

    // ==================================================
    // ACQUIRE RESOURCE
    // ==================================================

    function acquireResource(p) {

        if (synchronized()) {

            const queueHead = waitingQueue[0];

            const mustWait =
                owner !== null ||
                (
                    waitingQueue.length > 0 &&
                    queueHead !== p.id
                );

            if (mustWait) {

                p.state = "Waiting";

                p.waitingReason =
                    owner !== null
                        ? "Resource held by P" + owner
                        : "Waiting for queue turn";

                if (!waitingQueue.includes(p.id)) {

                    waitingQueue.push(p.id);

                    addLog(
                        `${p.name} blocked. ` +
                        p.waitingReason + ".",
                        "#f87171"
                    );

                }

                showMessage(
                    `${p.name} is waiting for access.`,
                    "#f87171"
                );

                return;

            }

            waitingQueue =
                waitingQueue.filter(id => id !== p.id);

            owner = p.id;

            addLog(
                `${p.name} acquired ` +
                (mode === "mutex"
                    ? "the mutex."
                    : "the binary semaphore."),
                "#34d399"
            );

        }

        // Read the shared counter into local memory.

        p.localValue = counter;

        p.pendingValue = p.localValue + 1;

        p.state = "Critical";

        p.waitingReason = "";

        addLog(
            `${p.name} enters critical section. ` +
            `Read ${p.localValue}, ` +
            `pending increment ${p.pendingValue}.`,
            "#34d399"
        );

        showMessage(
            `${p.name} entered the critical section.`,
            "#34d399"
        );

        animateProcess(
            p,
            "cs-entry-section",
            "cs-critical-section"
        );

        // Count an overlapping entry as a violation.

        if (insideProcesses().length > 1) {

            violations++;

            addLog(
                "VIOLATION: Multiple processes inside " +
                "the critical section.",
                "#f87171"
            );

            showMessage(
                "Mutual exclusion violation detected!",
                "#f87171"
            );

        }

    }

    // ==================================================
    // EXECUTE CRITICAL SECTION
    // ==================================================

    function executeCritical(p) {

        if (p.state !== "Critical") {

            return;

        }

        const previousValue = counter;

        const staleSnapshot =
            p.localValue !== counter;

        // Write the previously calculated local value.

        counter = p.pendingValue;

        p.operations++;

        totalOperations++;

        p.state = "Exit";

        if (staleSnapshot) {

            addLog(
                `RACE CONDITION: ${p.name} used stale ` +
                `value ${p.localValue}. ` +
                `Counter: ${previousValue} → ${counter}.`,
                "#f87171"
            );

            showMessage(
                `${p.name} committed a stale increment. ` +
                "An update was lost.",
                "#f87171"
            );

        } else {

            addLog(
                `${p.name} increments shared counter: ` +
                `${previousValue} → ${counter}.`,
                "#34d399"
            );

            showMessage(
                `${p.name} incremented counter to ${counter}.`,
                "#34d399"
            );

        }

        addLog(
            `${p.name} moved to exit section.`
        );

        animateProcess(
            p,
            "cs-critical-section",
            "cs-exit-section"
        );

    }

    // ==================================================
    // RELEASE RESOURCE
    // ==================================================

    function releaseResource(p) {

        if (p.state !== "Exit") {

            return;

        }

        if (synchronized() && owner === p.id) {

            owner = null;

            addLog(
                `${p.name} released ` +
                (mode === "mutex"
                    ? "the mutex."
                    : "the binary semaphore."),
                "#a78bfa"
            );

        }

        p.localValue = null;

        p.pendingValue = null;

        p.waitingReason = "";

        if (p.operations >= TARGET_OPERATIONS) {

            p.state = "Completed";

            addLog(
                `${p.name} completed all ` +
                `${TARGET_OPERATIONS} increments.`,
                "#a78bfa"
            );

            animateProcess(
                p,
                "cs-exit-section",
                "cs-completed-section"
            );

        } else {

            p.state = "Remainder";

            addLog(
                `${p.name} returns to remainder section.`
            );

            animateProcess(
                p,
                "cs-exit-section",
                "cs-remainder-section"
            );

        }

        showMessage(
            `${p.name} finished its operation.`
        );

    }

    // ==================================================
    // EXECUTE ONE PROCESS STEP
    // ==================================================

    function executeProcess(p) {

        switch (p.state) {

            case "Remainder":

                requestEntry(p);

                break;

            case "Entry":

            case "Waiting":

                acquireResource(p);

                break;

            case "Critical":

                executeCritical(p);

                break;

            case "Exit":

                releaseResource(p);

                break;

        }

    }

    // ==================================================
    // UPDATE PROCESS FLOW SECTIONS
    // ==================================================

    function renderList(id, list) {

        const container = get(id);

        container.innerHTML = "";

        if (list.length === 0) {

            container.innerHTML =
                '<span class="cs-empty">Empty</span>';

            return;

        }

        list.forEach(p => {

            const token = document.createElement("div");

            token.className =
                "cs-token " + p.state.toLowerCase();

            token.textContent = "👤 " + p.name;

            token.title =
                `${p.state}: ` +
                `${p.operations}/${TARGET_OPERATIONS}`;

            container.appendChild(token);

        });

    }

    function updateFlow() {

        renderList(

            "cs-remainder-list",

            processes.filter(
                p => p.state === "Remainder"
            )

        );

        renderList(

            "cs-entry-list",

            processes.filter(
                p => p.state === "Entry"
            )

        );

        renderList(

            "cs-queue-list",

            waitingQueue.map(id => processes[id])

        );

        renderList(

            "cs-critical-list",

            insideProcesses()

        );

        renderList(

            "cs-exit-list",

            processes.filter(
                p => p.state === "Exit"
            )

        );

        renderList(

            "cs-completed-list",

            processes.filter(
                p => p.state === "Completed"
            )

        );

        get("cs-critical-section")
            .classList.toggle(

                "violation",

                insideProcesses().length > 1

            );

    }

    // ==================================================
    // UPDATE STATISTICS
    // ==================================================

    function updateStatistics() {

        const lostUpdates =
            Math.max(0, totalOperations - counter);

        get("cs-counter").textContent = counter;

        get("cs-shared-value").textContent = counter;

        get("cs-inside").textContent =
            insideProcesses().length;

        get("cs-waiting").textContent =
            waitingQueue.length;

        get("cs-violations").textContent =
            violations;

        get("cs-lost").textContent =
            lostUpdates;

        get("cs-operations").textContent =
            totalOperations;

        get("cs-expected").textContent =
            totalOperations;

        get("cs-steps").textContent =
            executionSteps;

        get("cs-method").textContent =
            mode === "mutex"

                ? "Mutex"

                : mode === "semaphore"

                    ? "Semaphore"

                    : "None";

        get("cs-owner").textContent =
            synchronized()

                ? owner === null
                    ? "None"
                    : "P" + owner

                : "Unprotected";

        get("cs-mutex-status").textContent =
            mode === "mutex"

                ? owner === null
                    ? "Unlocked"
                    : "Locked"

                : "OFF";

        get("cs-sem-value").textContent =
            mode === "semaphore"

                ? owner === null
                    ? "1"
                    : "0"

                : "OFF";

        get("cs-integrity").textContent =
            violations > 0
                ? "VIOLATED"
                : "SAFE";

        get("cs-integrity").style.color =
            violations > 0
                ? "#ef4444"
                : "#34d399";

        get("cs-violations").style.color =
            violations > 0
                ? "#ef4444"
                : "#34d399";

        get("cs-lost").style.color =
            lostUpdates > 0
                ? "#ef4444"
                : "#34d399";

        if (synchronized()) {

            get("cs-resource-status").textContent =
                owner === null

                    ? "🔓 Resource Available"

                    : "🔒 Held by P" + owner;

        } else {

            get("cs-resource-status").textContent =
                "⚠ Unprotected Shared Resource";

        }

    }

    // ==================================================
    // UPDATE PROCESS CARDS
    // ==================================================

    function updateProcesses() {

        processes.forEach(p => {

            const card = get("cs-process-" + p.id);

            const button = get("cs-button-" + p.id);

            card.className =
                "cs-process " + p.state.toLowerCase();

            get("cs-state-" + p.id).textContent =
                p.state;

            get("cs-count-" + p.id).textContent =
                `Operations: ${p.operations}/` +
                TARGET_OPERATIONS;

            get("cs-local-" + p.id).textContent =
                p.localValue === null

                    ? "Local Value: None"

                    : "Local: " + p.localValue +
                      " | Pending: " + p.pendingValue;

            get("cs-progress-" + p.id).style.width =
                (p.operations / TARGET_OPERATIONS * 100)
                + "%";

            const labels = {

                Remainder: "Request Entry",

                Entry: "Enter Critical Section",

                Waiting: "Retry Access",

                Critical: "Increment Counter",

                Exit: "Release & Exit",

                Completed: "Completed ✓"

            };

            button.textContent = labels[p.state];

            button.disabled =
                automatic ||
                p.state === "Completed";

        });

    }

    // ==================================================
    // UPDATE DETAILED PROCESS STATUS
    // ==================================================

    function updateProcessStatus() {

        const container = get("cs-process-status");

        container.innerHTML = "";

        processes.forEach(p => {

            const card = document.createElement("div");

            card.className =
                "cs-status-card " +
                p.state.toLowerCase();

            card.innerHTML = `

                <h3>Process ${p.name}</h3>

                <p>State: ${p.state}</p>

                <p>
                    Operations:
                    ${p.operations}/${TARGET_OPERATIONS}
                </p>

                <p>
                    Local Value:
                    ${p.localValue === null
                        ? "None"
                        : p.localValue}
                </p>

                <p>
                    Pending Write:
                    ${p.pendingValue === null
                        ? "None"
                        : p.pendingValue}
                </p>

                <p>
                    Resource:
                    ${synchronized() && owner === p.id
                        ? "Acquired"
                        : "Not Acquired"}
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
    // UPDATE CONTROL BUTTONS
    // ==================================================

    function updateControls() {

        get("cs-start").disabled =
            automatic || finished();

        get("cs-step").disabled =
            automatic || finished();

        get("cs-pause").disabled =
            !automatic;

        get("cs-mutex").classList.toggle(
            "cmp-selected-safe",
            mode === "mutex"
        );

        get("cs-semaphore").classList.toggle(
            "cmp-selected-safe",
            mode === "semaphore"
        );

        get("cs-unsafe").classList.toggle(
            "cmp-selected-unsafe",
            mode === "none"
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

        updateFlow();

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

        const lostUpdates =
            EXPECTED_TOTAL - counter;

        addLog(
            "All four processes completed execution.",
            "#38bdf8"
        );

        addLog(
            `Expected final counter: ${EXPECTED_TOTAL}.`
        );

        addLog(
            `Actual final counter: ${counter}.`
        );

        addLog(
            `Mutual exclusion violations: ${violations}.`
        );

        addLog(
            `Lost updates: ${lostUpdates}.`
        );

        if (
            counter === EXPECTED_TOTAL &&
            violations === 0
        ) {

            addLog(
                "SUCCESS: Synchronization preserved " +
                "the shared counter.",
                "#34d399"
            );

            showMessage(
                "Execution completed successfully. " +
                "Final counter = 100.",
                "#34d399"
            );

        } else {

            addLog(
                "WARNING: Execution completed " +
                "with synchronization violations " +
                "or lost updates.",
                "#f87171"
            );

            showMessage(
                `Execution completed. ` +
                `Expected: ${EXPECTED_TOTAL}, ` +
                `Actual: ${counter}, ` +
                `Lost updates: ${lostUpdates}.`,
                "#f87171"
            );

        }

    }

    // ==================================================
    // MANUAL EXECUTION
    // ==================================================

    function manualAction(p) {

        if (
            !active() ||
            automatic ||
            finished() ||
            p.state === "Completed"
        ) {

            return;

        }

        executionSteps++;

        executeProcess(p);

        checkCompletion();

        refresh();

    }

    // ==================================================
    // ROUND-ROBIN EXECUTION
    // ==================================================

    function nextStep() {

        if (!active() || finished()) {

            stopAuto();

            return;

        }

        let p = processes[currentTurn];

        while (p.state === "Completed") {

            currentTurn =
                (currentTurn + 1) % PROCESS_COUNT;

            p = processes[currentTurn];

        }

        currentTurn =
            (currentTurn + 1) % PROCESS_COUNT;

        executionSteps++;

        executeProcess(p);

        checkCompletion();

        refresh();

    }

    // ==================================================
    // START AUTOMATIC EXECUTION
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

        timer = setInterval(nextStep, speed);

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

    function resetSimulation(newMode = mode) {

        stopAuto();

        mode = newMode;

        counter = 0;

        owner = null;

        waitingQueue = [];

        totalOperations = 0;

        violations = 0;

        executionSteps = 0;

        currentTurn = 0;

        initializeProcesses();

        createProcesses();

        get("cs-log").innerHTML = "";

        get("cs-mode").className =
            "cmp-mode " +
            (synchronized() ? "safe" : "unsafe");

        if (mode === "mutex") {

            get("cs-mode").textContent =
                "Mutex Synchronization Enabled";

        } else if (mode === "semaphore") {

            get("cs-mode").textContent =
                "Binary Semaphore Synchronization Enabled";

        } else {

            get("cs-mode").textContent =
                "Synchronization Disabled — " +
                "Race Conditions Possible";

        }

        addLog(
            "Critical Section simulation initialized.",
            "#38bdf8"
        );

        addLog(
            "Four processes created."
        );

        addLog(
            "Each process performs 25 increments."
        );

        addLog(
            "Initial shared counter = 0."
        );

        addLog(
            "Expected final counter = 100."
        );

        if (mode === "mutex") {

            addLog(
                "Mutex initialized in unlocked state.",
                "#34d399"
            );

        } else if (mode === "semaphore") {

            addLog(
                "Binary semaphore initialized to 1.",
                "#34d399"
            );

        } else {

            addLog(
                "WARNING: No synchronization mechanism.",
                "#f87171"
            );

        }

        showMessage(
            "Select a process to begin manual execution."
        );

        refresh();

    }

    // ==================================================
    // CONNECT BUTTONS
    // ==================================================

    get("cs-mutex").onclick = () => {

        resetSimulation("mutex");

    };

    get("cs-semaphore").onclick = () => {

        resetSimulation("semaphore");

    };

    get("cs-unsafe").onclick = () => {

        resetSimulation("none");

    };

    get("cs-start").onclick = startAuto;

    get("cs-pause").onclick = () => {

        stopAuto();

        addLog(
            "Automatic execution paused.",
            "#38bdf8"
        );

    };

    get("cs-step").onclick = nextStep;

    get("cs-reset").onclick = () => {

        resetSimulation();

    };

    // ==================================================
    // SPEED CONTROL
    // ==================================================

    get("cs-speed").onchange = event => {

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

    resetSimulation("mutex");

}

// ======================================================
// END OF CRITICAL SECTION MODULE
// ======================================================
