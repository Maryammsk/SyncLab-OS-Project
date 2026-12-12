
// ======================================================
// SYNCLAB - DEADLOCK ANALYSIS
// Resource Allocation Graph, Wait-for Graph,
// Deadlock Detection, Prevention and Recovery
// ======================================================

function renderDeadlock() {

    const N = 4;

    let processes = [];
    let resources = [];
    let mode = "unsafe";
    let automatic = false;
    let timer = null;
    let speed = 800;
    let turn = 0;
    let steps = 0;
    let cycle = [];
    let detections = 0;
    let recoveries = 0;
    let prevented = 0;

    // ==================================================
    // MODULE CSS
    // ==================================================

    if (!document.getElementById("dl-module-css")) {

        const style = document.createElement("style");
        style.id = "dl-module-css";

        style.textContent = `

            .dl-panel {
                background: #111827;
                border: 1px solid #334155;
                border-radius: 16px;
                padding: 22px;
                margin-top: 25px;
            }

            .dl-panel h2 {
                margin-bottom: 15px;
            }

            .dl-subtitle {
                color: #94a3b8;
                font-size: 14px;
                margin: 10px 0 20px;
            }

            .dl-grid {
                display: grid;
                grid-template-columns:
                    repeat(auto-fit, minmax(160px, 1fr));
                gap: 15px;
            }

            .dl-process {
                background: #1e293b;
                border: 2px solid #38bdf8;
                border-radius: 12px;
                padding: 16px;
                text-align: center;
                transition: all .3s ease;
            }

            .dl-process.running {
                background: #064e3b;
                border-color: #34d399;
            }

            .dl-process.blocked {
                background: #422006;
                border-color: #f59e0b;
            }

            .dl-process.deadlocked {
                background: #450a0a;
                border-color: #ef4444;
                animation: dl-pulse 1s infinite;
            }

            .dl-process.completed {
                background: #312e81;
                border-color: #a78bfa;
            }

            .dl-process.terminated {
                background: #292524;
                border-color: #78716c;
                opacity: .7;
            }

            .dl-icon {
                font-size: 36px;
                margin-bottom: 10px;
            }

            .dl-process p,
            .dl-resource p,
            .dl-info p {
                color: #cbd5e1;
                font-size: 13px;
                margin: 9px 0;
            }

            .dl-resource {
                background: #064e3b;
                border: 2px solid #34d399;
                border-radius: 12px;
                padding: 18px;
                text-align: center;
            }

            .dl-resource.allocated {
                background: #422006;
                border-color: #f59e0b;
            }

            .dl-resource.deadlocked {
                background: #450a0a;
                border-color: #ef4444;
            }

            .dl-info {
                background: #1e293b;
                border: 1px solid #334155;
                border-radius: 10px;
                padding: 15px;
            }

            .dl-info h2 {
                color: #38bdf8;
                margin: 0;
            }

            .dl-graphs {
                display: grid;
                grid-template-columns:
                    repeat(auto-fit, minmax(300px, 1fr));
                gap: 20px;
            }

            .dl-graph {
                background: #0f172a;
                border: 1px solid #334155;
                border-radius: 14px;
                padding: 15px;
                text-align: center;
                min-width: 0;
            }

            .dl-graph svg {
                width: 100%;
                height: auto;
                max-width: 600px;
            }

            .dl-legend {
                display: flex;
                justify-content: center;
                flex-wrap: wrap;
                gap: 15px;
                font-size: 12px;
                color: #cbd5e1;
                margin-top: 10px;
            }

            .dl-message {
                background: #0f172a;
                border: 1px solid #334155;
                padding: 15px;
                border-radius: 10px;
                margin-top: 18px;
                color: #38bdf8;
                line-height: 1.6;
            }

            .dl-message.danger {
                background: #450a0a;
                border-color: #ef4444;
                color: #fca5a5;
            }

            .dl-message.success {
                background: #064e3b;
                border-color: #34d399;
                color: #86efac;
            }

            .dl-condition {
                background: #1e293b;
                border-left: 4px solid #64748b;
                padding: 15px;
                border-radius: 10px;
            }

            .dl-condition.yes {
                border-color: #ef4444;
            }

            .dl-condition.no {
                border-color: #34d399;
            }

            .dl-condition p {
                font-size: 13px;
                color: #cbd5e1;
                margin-top: 10px;
            }

            .dl-table-wrap {
                overflow-x: auto;
            }

            .dl-table {
                width: 100%;
                border-collapse: collapse;
                text-align: center;
                margin-top: 15px;
            }

            .dl-table th,
            .dl-table td {
                padding: 12px;
                border: 1px solid #334155;
            }

            .dl-table th {
                background: #1e293b;
                color: #38bdf8;
            }

            .dl-table td {
                background: #0f172a;
                color: #cbd5e1;
            }

            .dl-table td.held {
                background: #064e3b;
                color: #86efac;
            }

            .dl-table td.requested {
                background: #450a0a;
                color: #fca5a5;
            }

            .dl-recovery {
                background: #291719;
                border: 1px solid #7f1d1d;
            }

            .dl-panel button:disabled {
                opacity: .35;
                cursor: not-allowed;
            }

            @keyframes dl-pulse {
                0%, 100% { filter: brightness(1); }
                50% { filter: brightness(1.3); }
            }

            @media (max-width: 800px) {
                .dl-graphs {
                    grid-template-columns: 1fr;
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
            <h1>Deadlock Analysis</h1>
            <p>
                Resource Allocation, Circular Wait,
                Deadlock Prevention and Recovery
            </p>
        </header>

        <div class="pc-stats">

            <div class="pc-stat">
                <p>Processes</p>
                <h2>4</h2>
            </div>

            <div class="pc-stat">
                <p>Available Resources</p>
                <h2 id="dl-available">4</h2>
            </div>

            <div class="pc-stat">
                <p>Allocated Resources</p>
                <h2 id="dl-allocated">0</h2>
            </div>

            <div class="pc-stat">
                <p>Blocked Processes</p>
                <h2 id="dl-blocked">0</h2>
            </div>

            <div class="pc-stat">
                <p>Deadlock</p>
                <h2 id="dl-deadlock">NO</h2>
            </div>

            <div class="pc-stat">
                <p>Recoveries</p>
                <h2 id="dl-recoveries">0</h2>
            </div>

        </div>

        <div class="pc-controls">

            <button id="dl-unsafe">
                Deadlock Possible
            </button>

            <button id="dl-safe">
                Deadlock Prevention
            </button>

        </div>

        <div class="cmp-mode unsafe" id="dl-mode">
            Unrestricted Resource Acquisition
        </div>

        <div class="pc-controls">

            <button id="dl-start">▶ Start Auto</button>

            <button id="dl-pause">⏸ Pause</button>

            <button id="dl-step">⏭ Next Step</button>

            <button id="dl-reset">↻ Reset</button>

            <label>Speed:</label>

            <select id="dl-speed">
                <option value="1600">Slow</option>
                <option value="800" selected>Normal</option>
                <option value="250">Fast</option>
            </select>

        </div>

        <div class="dl-panel" id="dl-workspace">

            <h2>Process Status</h2>

            <p class="dl-subtitle">
                Each process needs two resources
                to complete its execution.
            </p>

            <div class="dl-grid" id="dl-process-grid">
            </div>

        </div>

        <div class="dl-panel">

            <h2>Shared Resources</h2>

            <p class="dl-subtitle">
                Each resource has exactly one instance.
            </p>

            <div class="dl-grid" id="dl-resource-grid">
            </div>

        </div>

        <div class="dl-panel">

            <h2>Manual Resource Controls</h2>

            <div class="pc-controls">

                <label>Process:</label>

                <select id="dl-process-select">
                    <option value="0">Process P0</option>
                    <option value="1">Process P1</option>
                    <option value="2">Process P2</option>
                    <option value="3">Process P3</option>
                </select>

                <label>Resource:</label>

                <select id="dl-resource-select">
                    <option value="0">Resource R0</option>
                    <option value="1">Resource R1</option>
                    <option value="2">Resource R2</option>
                    <option value="3">Resource R3</option>
                </select>

            </div>

            <div class="dl-message"
                 id="dl-selected-info">
            </div>

            <div class="pc-controls">

                <button id="dl-request">
                    Request Resource
                </button>

                <button id="dl-release">
                    Release Resource
                </button>

                <button id="dl-cancel">
                    Cancel Request
                </button>

                <button id="dl-finish">
                    Finish & Release All
                </button>

            </div>

            <div class="dl-message" id="dl-message">
                Select a process and resource.
            </div>

        </div>

        <div class="dl-panel">

            <h2>Deadlock Graph Visualization</h2>

            <div class="dl-graphs">

                <div class="dl-graph">

                    <h3>Resource Allocation Graph</h3>

                    <div id="dl-rag"></div>

                    <div class="dl-legend">
                        <span style="color:#34d399">
                            ━━ Allocation
                        </span>
                        <span style="color:#f87171">
                            ┄┄ Request
                        </span>
                    </div>

                    <p class="dl-subtitle">
                        Circle = Process<br>
                        Square = Resource
                    </p>

                </div>

                <div class="dl-graph">

                    <h3>Wait-for Graph</h3>

                    <div id="dl-wfg"></div>

                    <p class="dl-subtitle">
                        P0 → P1 means P0 is waiting
                        for a resource held by P1.
                    </p>

                </div>

            </div>

            <div class="dl-message"
                 id="dl-cycle-message">
                No circular wait detected.
            </div>

        </div>

        <div class="dl-panel">

            <h2>Resource Allocation Matrix</h2>

            <p class="dl-subtitle">
                A = Allocated,
                Q = Outstanding Request,
                — = Neither
            </p>

            <div class="dl-table-wrap"
                 id="dl-matrix">
            </div>

        </div>

        <div class="dl-panel">

            <h2>Four Necessary Deadlock Conditions</h2>

            <div class="dl-grid"
                 id="dl-conditions">
            </div>

        </div>

        <div class="dl-panel dl-recovery">

            <h2>Deadlock Recovery</h2>

            <p class="dl-subtitle">
                Terminate a deadlocked process to release
                its resources and break the circular wait.
            </p>

            <div class="pc-controls">

                <label>Victim Process:</label>

                <select id="dl-victim"></select>

                <button id="dl-recover">
                    Recover Deadlock
                </button>

            </div>

            <div class="dl-message"
                 id="dl-recovery-message">
                Recovery is available when deadlock occurs.
            </div>

        </div>

        <div class="dl-panel">

            <h2>Execution Statistics</h2>

            <div class="dl-grid">

                <div class="dl-info">
                    <p>Execution Steps</p>
                    <h2 id="dl-steps">0</h2>
                </div>

                <div class="dl-info">
                    <p>Deadlocks Detected</p>
                    <h2 id="dl-detections">0</h2>
                </div>

                <div class="dl-info">
                    <p>Order Violations Prevented</p>
                    <h2 id="dl-prevented">0</h2>
                </div>

                <div class="dl-info">
                    <p>Completed Processes</p>
                    <h2 id="dl-completed">0</h2>
                </div>

                <div class="dl-info">
                    <p>Terminated Processes</p>
                    <h2 id="dl-terminated">0</h2>
                </div>

                <div class="dl-info">
                    <p>Resource Ordering</p>
                    <h2 id="dl-order">OFF</h2>
                </div>

            </div>

        </div>

        <div class="pc-log-container"
             style="margin-top:25px">

            <h2>Execution Log</h2>

            <div class="pc-log" id="dl-log"></div>

        </div>

    `;

    // ==================================================
    // HELPER FUNCTIONS
    // ==================================================

    const get = id => document.getElementById(id);

    const workspace = get("dl-workspace");

    const active = () => workspace.isConnected;

    const isTerminal = p =>
        p.state === "Completed" ||
        p.state === "Terminated";

    const finished = () =>
        processes.length === N &&
        processes.every(isTerminal);

    function addLog(message, color = "#cbd5e1") {

        if (!active()) return;

        const entry = document.createElement("div");

        entry.textContent =
            "[" + new Date().toLocaleTimeString() +
            "] " + message;

        entry.style.color = color;

        get("dl-log").prepend(entry);
    }

    function showMessage(message, type = "") {

        get("dl-message").textContent = message;

        get("dl-message").className =
            "dl-message " + type;
    }

    // ==================================================
    // INITIALIZE PROCESSES AND RESOURCES
    // ==================================================

    function initializeData() {

        resources = Array.from(
            { length: N },
            (_, id) => ({
                id,
                owner: null
            })
        );

        processes = Array.from(
            { length: N },
            (_, id) => {

                const required = [
                    id,
                    (id + 1) % N
                ];

                const order =
                    mode === "safe"
                        ? [...required].sort((a, b) => a - b)
                        : [...required];

                return {

                    id,

                    name: "P" + id,

                    state: "Ready",

                    held: [],

                    waiting: null,

                    required,

                    order

                };
            }
        );
    }

    // ==================================================
    // WAIT-FOR GRAPH DATA
    // ==================================================

    function waitingOwner(p) {

        if (
            isTerminal(p) ||
            p.waiting === null
        ) {
            return null;
        }

        return resources[p.waiting].owner;
    }

    // ==================================================
    // DEADLOCK DETECTION
    // ==================================================

    function detectCycle() {

        for (const start of processes) {

            if (isTerminal(start)) continue;

            const path = [];
            const visited = new Map();

            let current = start.id;

            while (current !== null) {

                if (visited.has(current)) {

                    const index = visited.get(current);

                    return path.slice(index);
                }

                visited.set(current, path.length);

                path.push(current);

                current = waitingOwner(
                    processes[current]
                );
            }
        }

        return [];
    }

    function checkDeadlock() {

        const previous = cycle.join(",");

        cycle = detectCycle();

        if (
            cycle.length > 0 &&
            cycle.join(",") !== previous
        ) {

            detections++;

            const description = [
                ...cycle,
                cycle[0]
            ].map(id => "P" + id).join(" → ");

            addLog(
                "DEADLOCK DETECTED: " + description,
                "#f87171"
            );

            showMessage(
                "Circular wait detected. " +
                "Use recovery to break the cycle.",
                "danger"
            );

            stopAuto();
        }

        else if (
            previous !== "" &&
            cycle.length === 0
        ) {

            addLog(
                "Circular wait has been removed.",
                "#34d399"
            );
        }
    }

    // ==================================================
    // GRANT RESOURCE
    // ==================================================

    function grantResource(p, resourceId) {

        resources[resourceId].owner = p.id;

        if (!p.held.includes(resourceId)) {

            p.held.push(resourceId);
        }

        p.waiting = null;
        p.state = "Running";

        addLog(
            `${p.name} acquired R${resourceId}.`,
            "#34d399"
        );

        showMessage(
            `${p.name} acquired R${resourceId}.`,
            "success"
        );
    }

    // ==================================================
    // REQUEST RESOURCE
    // ==================================================

    function requestResource(p, resourceId) {

        if (isTerminal(p)) return;

        if (!p.required.includes(resourceId)) {

            showMessage(
                `${p.name} only requires ` +
                p.required.map(r => "R" + r).join(" and ") +
                "."
            );

            return;
        }

        if (p.held.includes(resourceId)) {

            showMessage(
                `${p.name} already holds R${resourceId}.`
            );

            return;
        }

        if (
            p.waiting !== null &&
            p.waiting !== resourceId
        ) {

            showMessage(
                "Cancel the existing request before " +
                "requesting another resource."
            );

            return;
        }

        // Prevention:
        // Resources must be acquired in ascending order.

        if (
            mode === "safe" &&
            p.held.some(r => r > resourceId)
        ) {

            prevented++;

            addLog(
                `PREVENTED: ${p.name} cannot request ` +
                `R${resourceId} while holding a ` +
                "higher-numbered resource.",
                "#fbbf24"
            );

            showMessage(
                "Resource ordering violation prevented. " +
                "Release the higher resource first."
            );

            return;
        }

        const resource = resources[resourceId];

        if (resource.owner === null) {

            grantResource(p, resourceId);

        } else {

            p.waiting = resourceId;

            p.state = "Blocked";

            addLog(
                `${p.name} waits for R${resourceId}, ` +
                `held by P${resource.owner}.`,
                "#f87171"
            );

            showMessage(
                `${p.name} is blocked waiting for ` +
                `R${resourceId}.`,
                "danger"
            );
        }
    }

    // ==================================================
    // WAKE WAITING PROCESSES
    // ==================================================

    function wakeWaitingProcesses() {

        for (const p of processes) {

            if (
                isTerminal(p) ||
                p.waiting === null
            ) {
                continue;
            }

            const resourceId = p.waiting;

            if (resources[resourceId].owner === null) {

                grantResource(p, resourceId);

                addLog(
                    `${p.name} resumed execution.`,
                    "#38bdf8"
                );
            }
        }
    }

    // ==================================================
    // RELEASE RESOURCE
    // ==================================================

    function releaseResource(p, resourceId) {

        if (
            isTerminal(p) ||
            resources[resourceId].owner !== p.id
        ) {

            showMessage(
                `${p.name} does not own R${resourceId}.`
            );

            return;
        }

        resources[resourceId].owner = null;

        p.held = p.held.filter(
            id => id !== resourceId
        );

        p.state =
            p.waiting !== null
                ? "Blocked"
                : p.held.length > 0
                    ? "Running"
                    : "Ready";

        addLog(
            `${p.name} released R${resourceId}.`,
            "#a78bfa"
        );

        showMessage(
            `${p.name} released R${resourceId}.`
        );

        wakeWaitingProcesses();
    }

    // ==================================================
    // CANCEL OUTSTANDING REQUEST
    // ==================================================

    function cancelRequest(p) {

        if (p.waiting === null) return;

        addLog(
            `${p.name} cancelled request for ` +
            `R${p.waiting}.`,
            "#fbbf24"
        );

        p.waiting = null;

        p.state =
            p.held.length > 0
                ? "Running"
                : "Ready";

        showMessage(
            `${p.name} cancelled its pending request.`
        );
    }

    // ==================================================
    // COMPLETE PROCESS
    // ==================================================

    function finishProcess(p) {

        const hasRequiredResources =
            p.required.every(
                id => p.held.includes(id)
            );

        if (
            !hasRequiredResources ||
            p.waiting !== null ||
            isTerminal(p)
        ) {

            showMessage(
                `${p.name} must acquire both required ` +
                "resources before completing."
            );

            return;
        }

        p.held.forEach(id => {
            resources[id].owner = null;
        });

        p.held = [];
        p.waiting = null;
        p.state = "Completed";

        addLog(
            `${p.name} completed execution and ` +
            "released all resources.",
            "#34d399"
        );

        showMessage(
            `${p.name} completed successfully.`,
            "success"
        );

        wakeWaitingProcesses();
    }

    // ==================================================
    // DEADLOCK RECOVERY
    // ==================================================

    function recoverDeadlock() {

        if (
            automatic ||
            cycle.length === 0
        ) return;

        const victimId = Number(
            get("dl-victim").value
        );

        if (!cycle.includes(victimId)) return;

        const victim = processes[victimId];

        const released = [...victim.held];

        victim.held.forEach(id => {
            resources[id].owner = null;
        });

        victim.held = [];
        victim.waiting = null;
        victim.state = "Terminated";

        recoveries++;
        steps++;

        addLog(
            `RECOVERY: ${victim.name} terminated.`,
            "#fbbf24"
        );

        addLog(
            "Released resources: " +
            released.map(id => "R" + id).join(", "),
            "#34d399"
        );

        wakeWaitingProcesses();

        checkDeadlock();

        get("dl-recovery-message").textContent =
            `${victim.name} terminated. ` +
            "Resources released. " +
            (
                cycle.length === 0
                    ? "Circular wait removed."
                    : "Another circular wait remains."
            );

        showMessage(
            cycle.length === 0
                ? "Recovery successful. Continue execution."
                : "Another deadlock remains.",
            cycle.length === 0 ? "success" : "danger"
        );

        checkCompletion();
        refresh();
    }

    // ==================================================
    // PROCESS AND RESOURCE CARDS
    // ==================================================

    function updateProcessCards() {

        get("dl-process-grid").innerHTML =
            processes.map(p => {

                const state =
                    cycle.includes(p.id)
                        ? "Deadlocked"
                        : p.state;

                return `

                    <div class="dl-process
                         ${state.toLowerCase()}">

                        <div class="dl-icon">👤</div>

                        <h3>Process ${p.name}</h3>

                        <p>State: ${state}</p>

                        <p>
                            Needs:
                            ${p.required.map(
                                r => "R" + r
                            ).join(", ")}
                        </p>

                        <p>
                            Holding:
                            ${p.held.map(
                                r => "R" + r
                            ).join(", ") || "None"}
                        </p>

                        <p>
                            Waiting:
                            ${p.waiting === null
                                ? "None"
                                : "R" + p.waiting}
                        </p>

                    </div>

                `;
            }).join("");
    }

    function updateResourceCards() {

        get("dl-resource-grid").innerHTML =
            resources.map(r => {

                const cssClass =
                    r.owner === null
                        ? ""
                        : cycle.includes(r.owner)
                            ? "deadlocked"
                            : "allocated";

                return `

                    <div class="dl-resource ${cssClass}">

                        <div class="dl-icon">🔧</div>

                        <h3>Resource R${r.id}</h3>

                        <p>
                            ${r.owner === null
                                ? "Available"
                                : "Held by P" + r.owner}
                        </p>

                        <p>
                            Waiting:
                            ${processes.filter(
                                p => p.waiting === r.id
                            ).map(
                                p => p.name
                            ).join(", ") || "None"}
                        </p>

                    </div>

                `;
            }).join("");
    }

    // ==================================================
    // SVG GRAPH HELPERS
    // ==================================================

    function point(angle, radius) {

        const radians = angle * Math.PI / 180;

        return {

            x: 200 + radius * Math.cos(radians),

            y: 200 + radius * Math.sin(radians)

        };
    }

    function processPoint(id) {

        return point(-90 + id * 90, 150);
    }

    function resourcePoint(id) {

        return point(-135 + id * 90, 150);
    }

    function graphArrow(
        from,
        to,
        color,
        marker,
        dashed = false
    ) {

        const dx = to.x - from.x;
        const dy = to.y - from.y;

        const length = Math.hypot(dx, dy);

        if (length === 0) return "";

        const ux = dx / length;
        const uy = dy / length;

        return `

            <line
                x1="${from.x + ux * 32}"
                y1="${from.y + uy * 32}"
                x2="${to.x - ux * 36}"
                y2="${to.y - uy * 36}"
                stroke="${color}"
                stroke-width="3"
                stroke-dasharray="${dashed ? "7 5" : "none"}"
                marker-end="url(#${marker})"
            />

        `;
    }

    function processNode(p, position) {

        let color = "#38bdf8";
        let fill = "#172c45";

        if (cycle.includes(p.id)) {

            color = "#ef4444";
            fill = "#450a0a";

        } else if (p.state === "Blocked") {

            color = "#f59e0b";
            fill = "#422006";

        } else if (p.state === "Running") {

            color = "#34d399";
            fill = "#064e3b";

        } else if (p.state === "Completed") {

            color = "#a78bfa";
            fill = "#312e81";

        } else if (p.state === "Terminated") {

            color = "#78716c";
            fill = "#292524";
        }

        return `

            <circle
                cx="${position.x}"
                cy="${position.y}"
                r="30"
                fill="${fill}"
                stroke="${color}"
                stroke-width="2.5"
            />

            <text
                x="${position.x}"
                y="${position.y + 5}"
                fill="white"
                font-size="16"
                font-weight="bold"
                text-anchor="middle"
            >
                ${p.name}
            </text>

        `;
    }

    // ==================================================
    // RESOURCE ALLOCATION GRAPH
    // ==================================================

    function renderRAG() {

        let edges = "";
        let nodes = "";

        // Allocation edge: Resource -> Process

        resources.forEach(r => {

            if (r.owner !== null) {

                edges += graphArrow(

                    resourcePoint(r.id),

                    processPoint(r.owner),

                    "#34d399",

                    "dl-rag-green"

                );
            }
        });

        // Request edge: Process -> Resource

        processes.forEach(p => {

            if (p.waiting !== null) {

                edges += graphArrow(

                    processPoint(p.id),

                    resourcePoint(p.waiting),

                    "#ef4444",

                    "dl-rag-red",

                    true

                );
            }
        });

        processes.forEach(p => {

            nodes += processNode(
                p,
                processPoint(p.id)
            );
        });

        resources.forEach(r => {

            const position = resourcePoint(r.id);

            const color =
                r.owner === null
                    ? "#34d399"
                    : "#f59e0b";

            nodes += `

                <rect
                    x="${position.x - 25}"
                    y="${position.y - 25}"
                    width="50"
                    height="50"
                    rx="7"
                    fill="#1e293b"
                    stroke="${color}"
                    stroke-width="2.5"
                />

                <text
                    x="${position.x}"
                    y="${position.y + 5}"
                    text-anchor="middle"
                    fill="white"
                    font-size="15"
                    font-weight="bold"
                >
                    R${r.id}
                </text>

            `;
        });

        get("dl-rag").innerHTML = `

            <svg viewBox="0 0 400 400">

                <defs>

                    <marker id="dl-rag-green"
                            markerWidth="8"
                            markerHeight="8"
                            refX="7"
                            refY="4"
                            orient="auto">

                        <path d="M0 0 L7 4 L0 8Z"
                              fill="#34d399"/>

                    </marker>

                    <marker id="dl-rag-red"
                            markerWidth="8"
                            markerHeight="8"
                            refX="7"
                            refY="4"
                            orient="auto">

                        <path d="M0 0 L7 4 L0 8Z"
                              fill="#ef4444"/>

                    </marker>

                </defs>

                ${edges}
                ${nodes}

                <text x="200"
                      y="195"
                      fill="${cycle.length
                          ? "#f87171"
                          : "#38bdf8"}"
                      text-anchor="middle"
                      font-size="16"
                      font-weight="bold">

                    ${cycle.length
                        ? "DEADLOCK"
                        : "RESOURCE GRAPH"}

                </text>

                <text x="200"
                      y="217"
                      fill="#94a3b8"
                      text-anchor="middle"
                      font-size="12">

                    ${cycle.length
                        ? "Circular wait exists"
                        : "Dynamic allocation"}

                </text>

            </svg>

        `;
    }

    // ==================================================
    // WAIT-FOR GRAPH
    // ==================================================

    function renderWFG() {

        let edges = "";
        let nodes = "";

        const positions = [

            { x: 90, y: 90 },

            { x: 310, y: 90 },

            { x: 310, y: 310 },

            { x: 90, y: 310 }

        ];

        processes.forEach(p => {

            const owner = waitingOwner(p);

            if (owner === null) return;

            const inCycle =
                cycle.includes(p.id) &&
                cycle.includes(owner);

            const from = positions[p.id];
            const to = positions[owner];

            // Offset opposite-direction edges so that
            // two-way waits remain visible.

            const reverse =
                waitingOwner(processes[owner]) === p.id;

            let a = { ...from };
            let b = { ...to };

            if (reverse) {

                const dx = to.x - from.x;
                const dy = to.y - from.y;
                const length = Math.hypot(dx, dy);

                const ox = -dy / length * 10;
                const oy = dx / length * 10;

                a.x += ox;
                a.y += oy;

                b.x += ox;
                b.y += oy;
            }

            edges += graphArrow(

                a,

                b,

                inCycle ? "#ef4444" : "#f59e0b",

                inCycle
                    ? "dl-wfg-red"
                    : "dl-wfg-yellow"

            );
        });

        processes.forEach(p => {

            nodes += processNode(
                p,
                positions[p.id]
            );
        });

        get("dl-wfg").innerHTML = `

            <svg viewBox="0 0 400 400">

                <defs>

                    <marker id="dl-wfg-red"
                            markerWidth="8"
                            markerHeight="8"
                            refX="7"
                            refY="4"
                            orient="auto">

                        <path d="M0 0 L7 4 L0 8Z"
                              fill="#ef4444"/>

                    </marker>

                    <marker id="dl-wfg-yellow"
                            markerWidth="8"
                            markerHeight="8"
                            refX="7"
                            refY="4"
                            orient="auto">

                        <path d="M0 0 L7 4 L0 8Z"
                              fill="#f59e0b"/>

                    </marker>

                </defs>

                ${edges}
                ${nodes}

                <text x="200"
                      y="195"
                      fill="${cycle.length
                          ? "#f87171"
                          : "#34d399"}"
                      text-anchor="middle"
                      font-size="17"
                      font-weight="bold">

                    ${cycle.length
                        ? "CYCLE DETECTED"
                        : "NO CYCLE"}

                </text>

                <text x="200"
                      y="218"
                      fill="#94a3b8"
                      text-anchor="middle"
                      font-size="12">

                    ${cycle.length
                        ? "Deadlock confirmed"
                        : "No deadlock detected"}

                </text>

            </svg>

        `;
    }

    // ==================================================
    // RESOURCE ALLOCATION MATRIX
    // ==================================================

    function updateMatrix() {

        let html = `

            <table class="dl-table">

                <thead>
                    <tr>
                        <th>Process</th>
                        ${resources.map(
                            r => "<th>R" + r.id + "</th>"
                        ).join("")}
                        <th>State</th>
                    </tr>
                </thead>

                <tbody>

        `;

        processes.forEach(p => {

            html += `<tr><th>${p.name}</th>`;

            resources.forEach(r => {

                const held = p.held.includes(r.id);

                const requested = p.waiting === r.id;

                html += `

                    <td class="${held
                        ? "held"
                        : requested
                            ? "requested"
                            : ""}">

                        ${held
                            ? "A"
                            : requested
                                ? "Q"
                                : "—"}

                    </td>

                `;
            });

            html += `

                <td>
                    ${cycle.includes(p.id)
                        ? "Deadlocked"
                        : p.state}
                </td>

            </tr>`;

        });

        html += "</tbody></table>";

        get("dl-matrix").innerHTML = html;
    }

    // ==================================================
    // COFFMAN CONDITIONS
    // ==================================================

    function updateConditions() {

        const holdAndWait = processes.some(

            p => p.held.length > 0 &&
                 p.waiting !== null

        );

        const conditions = [

            {
                name: "Mutual Exclusion",
                yes: true,
                description:
                    "Each resource has only one owner."
            },

            {
                name: "Hold and Wait",
                yes: holdAndWait,
                description:
                    holdAndWait
                        ? "A process holds a resource while waiting."
                        : "No process is currently holding and waiting."
            },

            {
                name: "No Preemption",
                yes: true,
                description:
                    "Resources are not forcibly removed during normal execution."
            },

            {
                name: "Circular Wait",
                yes: cycle.length > 0,
                description:
                    cycle.length > 0
                        ? "A circular dependency exists."
                        : mode === "safe"
                            ? "Ascending resource ordering prevents cycles."
                            : "No circular dependency currently exists."
            }

        ];

        get("dl-conditions").innerHTML =
            conditions.map(c => `

                <div class="dl-condition
                     ${c.yes ? "yes" : "no"}">

                    <h3>${c.name}</h3>

                    <p style="color:${c.yes
                        ? "#f87171"
                        : "#34d399"}">

                        ${c.yes ? "PRESENT" : "ABSENT"}

                    </p>

                    <p>${c.description}</p>

                </div>

            `).join("");
    }

    // ==================================================
    // UPDATE STATISTICS
    // ==================================================

    function updateStatistics() {

        get("dl-available").textContent =
            resources.filter(
                r => r.owner === null
            ).length;

        get("dl-allocated").textContent =
            resources.filter(
                r => r.owner !== null
            ).length;

        get("dl-blocked").textContent =
            processes.filter(
                p => p.state === "Blocked"
            ).length;

        get("dl-deadlock").textContent =
            cycle.length ? "YES" : "NO";

        get("dl-deadlock").style.color =
            cycle.length ? "#ef4444" : "#34d399";

        get("dl-recoveries").textContent =
            recoveries;

        get("dl-detections").textContent =
            detections;

        get("dl-prevented").textContent =
            prevented;

        get("dl-steps").textContent = steps;

        get("dl-completed").textContent =
            processes.filter(
                p => p.state === "Completed"
            ).length;

        get("dl-terminated").textContent =
            processes.filter(
                p => p.state === "Terminated"
            ).length;

        get("dl-order").textContent =
            mode === "safe" ? "ON" : "OFF";

        const cycleMessage =
            get("dl-cycle-message");

        if (cycle.length > 0) {

            cycleMessage.className =
                "dl-message danger";

            cycleMessage.textContent =
                "Deadlock cycle: " +
                [...cycle, cycle[0]]
                    .map(id => "P" + id)
                    .join(" → ");

        } else {

            cycleMessage.className =
                "dl-message success";

            cycleMessage.textContent =
                "No circular wait detected.";
        }
    }

    // ==================================================
    // UPDATE MANUAL CONTROLS
    // ==================================================

    function updateManualControls() {

        const p = processes[
            Number(get("dl-process-select").value)
        ];

        const resourceId = Number(
            get("dl-resource-select").value
        );

        const locked =
            automatic || isTerminal(p);

        get("dl-selected-info").textContent =

            `Selected: ${p.name} | ` +

            `Needs: ${p.required.map(
                r => "R" + r
            ).join(", ")} | ` +

            `Holding: ${p.held.map(
                r => "R" + r
            ).join(", ") || "None"} | ` +

            `Waiting: ${p.waiting === null
                ? "None"
                : "R" + p.waiting}`;

        get("dl-request").disabled =

            locked ||

            !p.required.includes(resourceId) ||

            p.held.includes(resourceId) ||

            (
                p.waiting !== null &&
                p.waiting !== resourceId
            );

        get("dl-release").disabled =

            locked ||

            !p.held.includes(resourceId);

        get("dl-cancel").disabled =

            locked ||

            p.waiting === null;

        get("dl-finish").disabled =

            locked ||

            p.waiting !== null ||

            !p.required.every(
                r => p.held.includes(r)
            );

        const victim = get("dl-victim");

        const previousVictim = victim.value;

        victim.innerHTML =
            cycle.length > 0

                ? cycle.map(id =>

                    `<option value="${id}">
                        Process P${id}
                    </option>`

                ).join("")

                : '<option value="">No deadlock</option>';

        if (
            cycle.includes(Number(previousVictim)) &&
            previousVictim !== ""
        ) {

            victim.value = previousVictim;
        }

        victim.disabled =
            automatic || cycle.length === 0;

        get("dl-recover").disabled =
            automatic || cycle.length === 0;
    }

    // ==================================================
    // UPDATE EXECUTION CONTROLS
    // ==================================================

    function updateControls() {

        get("dl-start").disabled =

            automatic ||

            finished() ||

            cycle.length > 0;

        get("dl-step").disabled =

            automatic ||

            finished() ||

            cycle.length > 0;

        get("dl-pause").disabled = !automatic;

        get("dl-safe").classList.toggle(
            "cmp-selected-safe",
            mode === "safe"
        );

        get("dl-unsafe").classList.toggle(
            "cmp-selected-unsafe",
            mode === "unsafe"
        );
    }

    // ==================================================
    // REFRESH INTERFACE
    // ==================================================

    function refresh() {

        if (!active()) return;

        updateProcessCards();

        updateResourceCards();

        renderRAG();

        renderWFG();

        updateMatrix();

        updateConditions();

        updateStatistics();

        updateManualControls();

        updateControls();
    }

    // ==================================================
    // CHECK COMPLETION
    // ==================================================

    function checkCompletion() {

        if (!finished()) return;

        stopAuto();

        const completed = processes.filter(
            p => p.state === "Completed"
        ).length;

        const terminated = processes.filter(
            p => p.state === "Terminated"
        ).length;

        addLog(
            `Execution finished: ${completed} completed, ` +
            `${terminated} terminated.`,
            "#34d399"
        );

        showMessage(

            terminated === 0

                ? "All processes completed successfully."

                : "Execution finished after deadlock recovery. " +
                  `${completed} completed, ` +
                  `${terminated} terminated.`,

            "success"

        );
    }

    // ==================================================
    // AUTOMATIC PROCESS OPERATION
    // ==================================================

    function executeProcess(p) {

        if (isTerminal(p)) return;

        if (p.waiting !== null) {

            if (
                resources[p.waiting].owner === null
            ) {

                grantResource(p, p.waiting);
            }

            return;
        }

        const nextResource = p.order.find(

            id => !p.held.includes(id)

        );

        if (nextResource !== undefined) {

            // Handle a manually acquired resource
            // that violates the automatic safe order.

            if (
                mode === "safe" &&
                p.held.some(r => r > nextResource)
            ) {

                const higher = Math.max(...p.held);

                releaseResource(p, higher);

                return;
            }

            requestResource(p, nextResource);

        } else {

            finishProcess(p);
        }
    }

    // ==================================================
    // NEXT STEP - ROUND ROBIN
    // ==================================================

    function nextStep() {

        if (
            !active() ||
            finished() ||
            cycle.length > 0
        ) {

            stopAuto();

            return;
        }

        let p = processes[turn];

        while (isTerminal(p)) {

            turn = (turn + 1) % N;

            p = processes[turn];
        }

        turn = (turn + 1) % N;

        steps++;

        executeProcess(p);

        checkDeadlock();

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
            finished() ||
            cycle.length > 0
        ) return;

        automatic = true;

        timer = setInterval(nextStep, speed);

        addLog(
            "Automatic execution started.",
            "#38bdf8"
        );

        refresh();
    }

    function stopAuto() {

        clearInterval(timer);

        timer = null;

        automatic = false;

        if (active() && processes.length === N) {

            refresh();
        }
    }

    // ==================================================
    // MANUAL EXECUTION
    // ==================================================

    function manualAction(action) {

        if (!active() || automatic) return;

        const p = processes[
            Number(get("dl-process-select").value)
        ];

        const resourceId = Number(
            get("dl-resource-select").value
        );

        if (isTerminal(p)) return;

        steps++;

        if (action === "request") {

            requestResource(p, resourceId);

        } else if (action === "release") {

            releaseResource(p, resourceId);

        } else if (action === "cancel") {

            cancelRequest(p);

        } else if (action === "finish") {

            finishProcess(p);
        }

        checkDeadlock();

        checkCompletion();

        refresh();
    }

    // ==================================================
    // RESET SIMULATION
    // ==================================================

    function resetSimulation(newMode = mode) {

        stopAuto();

        mode = newMode;

        turn = 0;
        steps = 0;
        cycle = [];
        detections = 0;
        recoveries = 0;
        prevented = 0;

        initializeData();

        get("dl-log").innerHTML = "";

        get("dl-process-select").value = "0";

        get("dl-resource-select").value = "0";

        get("dl-recovery-message").textContent =
            "Recovery is available when deadlock occurs.";

        get("dl-mode").className =
            "cmp-mode " +
            (mode === "safe" ? "safe" : "unsafe");

        get("dl-mode").textContent =

            mode === "safe"

                ? "Deadlock Prevention — Ascending Resource Order"

                : "Deadlock Possible — Unrestricted Resource Order";

        addLog(
            "Deadlock Analysis initialized.",
            "#38bdf8"
        );

        addLog(
            "Four processes and four resources created."
        );

        processes.forEach(p => {

            addLog(

                `${p.name} requires ` +

                p.required.map(
                    r => "R" + r
                ).join(", ") +

                ". Acquisition order: " +

                p.order.map(
                    r => "R" + r
                ).join(" → ")

            );
        });

        if (mode === "safe") {

            addLog(
                "Global resource ordering enabled.",
                "#34d399"
            );

        } else {

            addLog(
                "Circular wait is possible.",
                "#f87171"
            );
        }

        showMessage(
            "Select a process and resource, " +
            "or start automatic execution."
        );

        refresh();
    }

    // ==================================================
    // CONNECT BUTTONS
    // ==================================================

    get("dl-safe").onclick =
        () => resetSimulation("safe");

    get("dl-unsafe").onclick =
        () => resetSimulation("unsafe");

    get("dl-reset").onclick =
        () => resetSimulation();

    get("dl-start").onclick = startAuto;

    get("dl-pause").onclick = () => {

        stopAuto();

        addLog(
            "Automatic execution paused.",
            "#38bdf8"
        );
    };

    get("dl-step").onclick = nextStep;

    get("dl-request").onclick =
        () => manualAction("request");

    get("dl-release").onclick =
        () => manualAction("release");

    get("dl-cancel").onclick =
        () => manualAction("cancel");

    get("dl-finish").onclick =
        () => manualAction("finish");

    get("dl-recover").onclick =
        recoverDeadlock;

    get("dl-process-select").onchange =
        updateManualControls;

    get("dl-resource-select").onchange =
        updateManualControls;

    get("dl-speed").onchange = event => {

        const wasRunning = automatic;

        stopAuto();

        speed = Number(event.target.value);

        if (wasRunning) startAuto();
    };

    // ==================================================
    // INITIALIZE SIMULATION
    // ==================================================

    resetSimulation("unsafe");

}

// ======================================================
// END OF DEADLOCK ANALYSIS MODULE
// ======================================================
