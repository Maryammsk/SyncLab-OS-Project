
// ==========================================
// SYNCLAB - DINING PHILOSOPHERS
// Complete Interactive Simulation
// ==========================================

function renderDiningPhilosophers() {

    const N = 5;
    const TARGET_MEALS = 3;

    // ==========================================
    // PHILOSOPHER DATA
    // ==========================================

    let philosophers = Array.from(
        { length: N },
        (_, id) => ({
            id: id,
            state: "Thinking",
            meals: 0,
            left: id,
            right: (id + 1) % N,
            inRoom: false,
            held: [],
            waitingFor: null,
            first: id % 2 === 0 ? id : (id + 1) % N,
            second: id % 2 === 0 ? (id + 1) % N : id
        })
    );

    // null means chopstick is available

    let chopsticks = Array(N).fill(null);

    // ==========================================
    // SIMULATION CONTROL VARIABLES
    // ==========================================

    let synchronized = true;
    let automatic = false;
    let timer = null;
    let speed = 1000;
    let deadlocked = false;
    let currentTurn = 0;
    let roomSemaphore = N - 1;
    let executionStep = 0;

    // ==========================================
    // CREATE INTERFACE
    // ==========================================

    mainContent.innerHTML = `

        <header>
            <h1>Dining Philosophers</h1>
            <p>
                Interactive Resource Allocation,
                Synchronization and Deadlock Simulation
            </p>
        </header>

        <div class="pc-stats">

            <div class="pc-stat">
                <p>Philosophers</p>
                <h2>5</h2>
            </div>

            <div class="pc-stat">
                <p>Available Chopsticks</p>
                <h2 id="dp-available">5</h2>
            </div>

            <div class="pc-stat">
                <p>Eating</p>
                <h2 id="dp-eating">0</h2>
            </div>

            <div class="pc-stat">
                <p>Total Meals</p>
                <h2 id="dp-meals">0</h2>
            </div>

            <div class="pc-stat">
                <p>Deadlock</p>
                <h2 id="dp-deadlock">NO</h2>
            </div>

            <div class="pc-stat">
                <p>Room Semaphore</p>
                <h2 id="dp-room">4</h2>
            </div>

        </div>

        <div class="pc-controls">

            <button id="dp-safe">
                Synchronized
            </button>

            <button id="dp-unsafe">
                Unsynchronized
            </button>

        </div>

        <div class="cmp-mode safe" id="dp-mode">
            Synchronization Enabled
        </div>

        <div class="pc-controls">

            <button id="dp-start">
                ▶ Start Auto
            </button>

            <button id="dp-pause">
                ⏸ Pause
            </button>

            <button id="dp-step">
                ⏭ Next Step
            </button>

            <button id="dp-reset">
                ↻ Reset
            </button>

            <label>Speed:</label>

            <select id="dp-speed">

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
<!-- Manual Philosopher Controls -->

<div class="dp-resource-panel">

    <h2>Manual Philosopher Controls</h2>

    <p style="color:#94a3b8; margin-bottom:15px;">
        Select a philosopher and manually perform
        synchronization operations.
    </p>

    <div class="pc-controls">

        <label>Select Philosopher:</label>

        <select id="dp-manual-select">

            <option value="0">Philosopher P0</option>
            <option value="1">Philosopher P1</option>
            <option value="2">Philosopher P2</option>
            <option value="3">Philosopher P3</option>
            <option value="4">Philosopher P4</option>

        </select>

    </div>

    <div class="dp-status-card thinking"
         id="dp-manual-status">

        <h3>Selected Philosopher: P0</h3>

        <p>State: Thinking</p>

        <p>Holding: None</p>

        <p>Meals: 0/3</p>

    </div>

    <div class="pc-controls">

        <button id="dp-manual-hungry">
            Become Hungry
        </button>

        <button id="dp-manual-first">
            Acquire First Chopstick
        </button>

        <button id="dp-manual-second">
            Acquire Second Chopstick
        </button>

        <button id="dp-manual-finish">
            Finish Meal &amp; Release
        </button>

    </div>

    <p id="dp-manual-message"
       style="color:#38bdf8; margin-top:15px;">

        Select a philosopher to begin manual execution.

    </p>

</div>
        <div class="dp-workspace">

            <h2>Dining Table</h2>

            <p class="dp-subtitle">
                Five Philosophers - Five Shared Chopsticks
            </p>

            <div class="dp-scene" id="dp-scene">

                <div class="dp-table">

                    <h2>Shared Table</h2>

                    <p>Dining Philosophers</p>

                </div>

            </div>

            <div class="dp-legend">

                <span>
                    <i class="dp-dot thinking"></i>
                    Thinking
                </span>

                <span>
                    <i class="dp-dot hungry"></i>
                    Hungry
                </span>

                <span>
                    <i class="dp-dot eating"></i>
                    Eating
                </span>

                <span>
                    <i class="dp-dot blocked"></i>
                    Blocked
                </span>

                <span>
                    <i class="dp-dot"
                       style="background:#a78bfa">
                    </i>
                    Completed
                </span>

            </div>

        </div>

        <div class="dp-resource-panel">

            <h2>Chopstick Resource Status</h2>

            <div class="dp-resources"
                 id="dp-resources">
            </div>

        </div>

        <div class="dp-resource-panel">

            <h2>Philosopher Status</h2>

            <div class="dp-status-grid"
                 id="dp-status-grid">
            </div>

        </div>

        <div class="pc-log-container"
             style="margin-top:25px">

            <h2>Execution Log</h2>

            <div class="pc-log"
                 id="dp-log">
            </div>

        </div>

    `;

    // Helper function

    const get = id => document.getElementById(id);

    // ==========================================
    // EXECUTION LOG
    // ==========================================

    function addLog(message) {

        const entry = document.createElement("div");

        const time = new Date().toLocaleTimeString();

        entry.textContent =
            "[" + time + "] " + message;

        get("dp-log").prepend(entry);

    }

    // ==========================================
    // POSITION ELEMENTS IN A CIRCLE
    // ==========================================

    function circlePosition(element, angle, radius) {

        const radians = angle * Math.PI / 180;

        const x = 50 + radius * Math.cos(radians);

        const y = 50 + radius * Math.sin(radians);

        element.style.left = x + "%";

        element.style.top = y + "%";

    }

    // ==========================================
    // CREATE DINING TABLE
    // ==========================================

    function createTable() {

        const scene = get("dp-scene");

        for (let i = 0; i < N; i++) {

            const angle = -90 + i * 72;

            // Create philosopher

            const person = document.createElement("div");

            person.className =
                "dp-philosopher thinking";

            person.id = "dp-person-" + i;

            person.innerHTML = `

                <div class="dp-person-icon">
                    👤
                </div>

                <strong>P${i}</strong>

                <small id="dp-person-state-${i}">
                    Thinking
                </small>

            `;

            circlePosition(person, angle, 41);

            scene.appendChild(person);

            // Create plate

            const plate = document.createElement("div");

            plate.className = "dp-plate";

            plate.id = "dp-plate-" + i;

            plate.textContent = "🍝";

            circlePosition(plate, angle, 23);

            scene.appendChild(plate);

            // Create chopstick

            const stick = document.createElement("div");

            stick.className = "dp-chopstick";

            stick.id = "dp-stick-" + i;

            stick.innerHTML = `

                <div class="dp-stick-body"></div>

                <span>C${i}</span>

            `;

            circlePosition(stick, angle - 36, 29);

            stick.querySelector(".dp-stick-body")
                .style.transform =
                "rotate(" + (angle + 54) + "deg)";

            scene.appendChild(stick);

        }

    }

    // ==========================================
    // UPDATE CHOPSTICK RESOURCE STATUS
    // ==========================================

    function updateResources() {

        const container = get("dp-resources");

        container.innerHTML = "";

        chopsticks.forEach((owner, id) => {

            const resource = document.createElement("div");

            resource.className = owner === null
                ? "dp-resource free"
                : "dp-resource occupied";

            resource.innerHTML = `

                <strong>
                    Chopstick C${id}
                </strong>

                <p>
                    ${owner === null
                        ? "Available"
                        : "Held by P" + owner}
                </p>

            `;

            container.appendChild(resource);

        });

    }

    // ==========================================
    // UPDATE PHILOSOPHER STATUS
    // ==========================================

    function updatePhilosophers() {

        const container = get("dp-status-grid");

        container.innerHTML = "";

        philosophers.forEach(p => {

            const card = document.createElement("div");

            card.className =
                "dp-status-card " +
                p.state.toLowerCase();

            card.innerHTML = `

                <h3>Philosopher P${p.id}</h3>

                <p>State: ${p.state}</p>

                <p>Left: C${p.left}</p>

                <p>Right: C${p.right}</p>

                <p>
                    Meals: ${p.meals}/${TARGET_MEALS}
                </p>

            `;

            container.appendChild(card);

        });

    }

    // ==========================================
    // UPDATE STATISTICS
    // ==========================================

    function updateStatistics() {

        get("dp-available").textContent =
            chopsticks.filter(c => c === null).length;

        get("dp-eating").textContent =
            philosophers.filter(
                p => p.state === "Eating"
            ).length;

        get("dp-meals").textContent =
            philosophers.reduce(
                (total, p) => total + p.meals,
                0
            );

    }

    // ==========================================
    // SIMULATION ENGINE
    // ==========================================

    const scene = get("dp-scene");

    // Check whether simulation page is still open

    const active = () => scene.isConnected;

    // Check whether all philosophers have finished

    const finished = () =>
        philosophers.every(
            p => p.meals === TARGET_MEALS
        );

    // ==========================================
    // STOP AUTOMATIC EXECUTION
    // ==========================================

    function stopAuto() {

        clearInterval(timer);

        timer = null;

        automatic = false;

        if (active()) {

            updateControls();

        }

    }

    // ==========================================
    // UPDATE CONTROL BUTTONS
    // ==========================================

    function updateControls() {

        get("dp-start").disabled =
            automatic || deadlocked || finished();

        get("dp-step").disabled =
            automatic || deadlocked || finished();

        get("dp-pause").disabled =
            !automatic;
updateManualControls();
        get("dp-safe").classList.toggle(
            "cmp-selected-safe",
            synchronized
        );

        get("dp-unsafe").classList.toggle(
            "cmp-selected-unsafe",
            !synchronized
        );

    }

    // ==========================================
    // ACQUIRE CHOPSTICK
    // ==========================================

    function acquire(p, c) {

        // Check whether chopstick is occupied

        if (chopsticks[c] !== null) {

            p.state = "Blocked";

            p.waitingFor = c;

            addLog(
                `P${p.id} waits for C${c} ` +
                `held by P${chopsticks[c]}.`
            );

            return;

        }

        // Acquire available chopstick

        chopsticks[c] = p.id;

        p.held.push(c);

        p.waitingFor = null;

        addLog(
            `P${p.id} acquires C${c}.`
        );

        // Check whether both chopsticks acquired

        if (p.held.length === 2) {

            p.state = "Eating";

            addLog(
                `P${p.id} starts eating.`
            );

        } else {

            p.state = "Hungry";

        }

    }

    // ==========================================
    // PHILOSOPHER EXECUTION
    // ==========================================

    function act(p) {

        // Completed philosophers do nothing

        if (p.state === "Completed") {

            return;

        }

        // Thinking -> Hungry

        if (p.state === "Thinking") {

            p.state = "Hungry";

            addLog(
                `P${p.id} becomes hungry.`
            );

            return;

        }

        // Eating -> Release resources

        if (p.state === "Eating") {

            p.held.forEach(c => {

                chopsticks[c] = null;

            });

            p.held = [];

            p.meals++;

            // Release room semaphore

            if (p.inRoom) {

                roomSemaphore++;

                p.inRoom = false;

            }

            // Check meal target

            if (p.meals === TARGET_MEALS) {

                p.state = "Completed";

            } else {

                p.state = "Thinking";

            }

            addLog(
                `P${p.id} releases both chopsticks. ` +
                `Meals: ${p.meals}/${TARGET_MEALS}.`
            );

            return;

        }

        // ======================================
        // SYNCHRONIZED ROOM SEMAPHORE
        // ======================================

        if (synchronized && !p.inRoom) {

            // Room semaphore unavailable

            if (roomSemaphore === 0) {

                p.state = "Blocked";

                addLog(
                    `P${p.id} waits at room semaphore.`
                );

                return;

            }

            // Semaphore wait operation

            roomSemaphore--;

            p.inRoom = true;

            p.state = "Hungry";

            addLog(
                `P${p.id} enters room. ` +
                `Semaphore = ${roomSemaphore}.`
            );

            return;

        }

        // Acquire first or second chopstick

        const requestedChopstick =
            p.held.length === 0
                ? p.first
                : p.second;

        acquire(p, requestedChopstick);

    }

    // ==========================================
    // DEADLOCK DETECTION
    // WAIT-FOR GRAPH CYCLE DETECTION
    // ==========================================

    function detectCycle() {

        for (const p of philosophers) {

            const visited = new Set();

            let id = p.id;

            while (id !== null) {

                // Repeated process means cycle

                if (visited.has(id)) {

                    return true;

                }

                visited.add(id);

                const c =
                    philosophers[id].waitingFor;

                // Follow resource ownership

                id = c === null
                    ? null
                    : chopsticks[c];

            }

        }

        return false;

    }

    // ==========================================
    // REFRESH SIMULATION VISUALIZATION
    // ==========================================

    function refresh() {

        updateResources();

        updatePhilosophers();

        updateStatistics();

        // Update room semaphore

        get("dp-room").textContent =
            synchronized
                ? roomSemaphore
                : "OFF";

        // Update deadlock status

        get("dp-deadlock").textContent =
            deadlocked
                ? "YES"
                : "NO";

        get("dp-deadlock").style.color =
            deadlocked
                ? "#ef4444"
                : "#34d399";

        // Update table appearance

        scene.querySelector(".dp-table")
            .classList.toggle(
                "deadlocked",
                deadlocked
            );

        // ======================================
        // UPDATE PHILOSOPHER APPEARANCE
        // ======================================

        philosophers.forEach(p => {

            const person =
                get("dp-person-" + p.id);

            person.className =
                "dp-philosopher " +
                p.state.toLowerCase();

            get(
                "dp-person-state-" + p.id
            ).textContent = p.state;

            // Highlight plate while eating

            get("dp-plate-" + p.id)
                .classList.toggle(
                    "eating",
                    p.state === "Eating"
                );

            // Display acquired resources

            const card =
                get("dp-status-grid")
                    .children[p.id];

            const detail =
                document.createElement("p");

            const heldResources =
                p.held.map(c => "C" + c).join(", ")
                || "None";

            detail.textContent =
                "Holding: " + heldResources;

            if (p.waitingFor !== null) {

                detail.textContent +=
                    " | Waiting: C" +
                    p.waitingFor;

            } else if (p.state === "Blocked") {

                detail.textContent +=
                    " | Waiting: room";

            }

            card.appendChild(detail);

        });

        // ======================================
        // ANIMATE CHOPSTICK MOVEMENT
        // ======================================

        chopsticks.forEach((owner, c) => {

            const stick =
                get("dp-stick-" + c);

            stick.classList.toggle(
                "held",
                owner !== null
            );

            stick.classList.toggle(
                "deadlocked",
                deadlocked && owner !== null
            );

            const angle = -90 + c * 72;

            // Available chopstick:
            // Return to original table position

            if (owner === null) {

                circlePosition(
                    stick,
                    angle - 36,
                    29
                );

            } else {

                // Move toward philosopher
                // who acquired the chopstick

                const ownerAngle =
                    -90 + owner * 72;

                const offset =
                    c === owner
                        ? -12
                        : 12;

                circlePosition(
                    stick,
                    ownerAngle + offset,
                    32
                );

            }

            // Highlight deadlocked resources

            if (deadlocked && owner !== null) {

                get("dp-resources")
                    .children[c]
                    .className =
                    "dp-resource deadlocked";

            }

        });

        updateControls();

    }

    // ==========================================
    // EXECUTE ONE SIMULATION STEP
    // ROUND-ROBIN SCHEDULING
    // ==========================================

    function nextStep() {

        // Stop if simulation is no longer active

        if (!active() || deadlocked || finished()) {

            stopAuto();

            return;

        }

        let p = philosophers[currentTurn];

        // Skip completed philosophers

        while (p.state === "Completed") {

            currentTurn =
                (currentTurn + 1) % N;

            p = philosophers[currentTurn];

        }

        // Select next philosopher for next turn

        currentTurn =
            (currentTurn + 1) % N;

        executionStep++;

        // Execute current philosopher

        act(p);

        // Detect circular wait

        deadlocked = detectCycle();

        if (deadlocked) {

            addLog(
                "DEADLOCK: Circular wait detected."
            );

            addLog(
                "Execution stopped. Reset or switch mode."
            );

            stopAuto();

        } else if (finished()) {

            addLog(
                "SUCCESS: All five philosophers " +
                "completed three meals."
            );

            addLog(
                "Total meals: 15. All resources released."
            );

            stopAuto();

        }

        refresh();

    }

    // ==========================================
    // START AUTOMATIC EXECUTION
    // ==========================================

// ==========================================
// MANUAL PHILOSOPHER CONTROLS
// ==========================================

function getSelectedPhilosopher() {

    const id = Number(
        get("dp-manual-select").value
    );

    return philosophers[id];

}

// ==========================================
// UPDATE MANUAL CONTROL PANEL
// ==========================================

function updateManualControls() {

    const p = getSelectedPhilosopher();

    const panel = get("dp-manual-status");

    panel.className =
        "dp-status-card " +
        p.state.toLowerCase();

    panel.innerHTML = `

        <h3>Selected Philosopher: P${p.id}</h3>

        <p>State: ${p.state}</p>

        <p>Left Chopstick: C${p.left}</p>

        <p>Right Chopstick: C${p.right}</p>

        <p>
            Holding:
            ${p.held.map(c => "C" + c).join(", ")
                || "None"}
        </p>

        <p>
            Waiting For:
            ${p.waitingFor !== null
                ? "C" + p.waitingFor
                : p.state === "Blocked"
                    ? "Room Semaphore"
                    : "None"}
        </p>

        <p>Meals: ${p.meals}/${TARGET_MEALS}</p>

    `;

    const locked =
        automatic ||
        deadlocked ||
        p.state === "Completed";

    const requesting =
        p.state === "Hungry" ||
        p.state === "Blocked";

    // Enable only valid operations

    get("dp-manual-hungry").disabled =
        locked || p.state !== "Thinking";

    get("dp-manual-first").disabled =
        locked ||
        !requesting ||
        p.held.length !== 0;

    get("dp-manual-second").disabled =
        locked ||
        !requesting ||
        p.held.length !== 1;

    get("dp-manual-finish").disabled =
        locked || p.state !== "Eating";

    // Display actual chopstick numbers

    get("dp-manual-first").textContent =
        "Acquire First (C" + p.first + ")";

    get("dp-manual-second").textContent =
        "Acquire Second (C" + p.second + ")";

    // Highlight selected philosopher

    philosophers.forEach(person => {

        const element =
            get("dp-person-" + person.id);

        if (element) {

            element.style.outline =
                person.id === p.id
                    ? "3px solid #ffffff"
                    : "none";

            element.style.outlineOffset = "5px";

        }

    });

}

// ==========================================
// PERFORM MANUAL OPERATION
// ==========================================

function manualAction(action) {

    if (
        !active() ||
        automatic ||
        deadlocked ||
        finished()
    ) {

        return;

    }

    const p = getSelectedPhilosopher();

    const message = get("dp-manual-message");

    if (p.state === "Completed") {

        return;

    }

    executionStep++;

    // --------------------------------------
    // BECOME HUNGRY
    // --------------------------------------

    if (action === "hungry") {

        if (p.state !== "Thinking") {

            return;

        }

        act(p);

        message.textContent =
            `P${p.id} is now hungry.`;

    }

    // --------------------------------------
    // ACQUIRE FIRST CHOPSTICK
    // --------------------------------------

    else if (action === "first") {

        if (
            !["Hungry", "Blocked"].includes(p.state) ||
            p.held.length !== 0
        ) {

            return;

        }

        // Enter room using semaphore

        if (synchronized && !p.inRoom) {

            if (roomSemaphore === 0) {

                p.state = "Blocked";

                p.waitingFor = null;

                addLog(
                    `P${p.id} waits at room semaphore.`
                );

                message.textContent =
                    `P${p.id} cannot enter. ` +
                    `Room semaphore is 0.`;

                refresh();

                return;

            }

            roomSemaphore--;

            p.inRoom = true;

            addLog(
                `P${p.id} enters room. ` +
                `Semaphore = ${roomSemaphore}.`
            );

        }

        acquire(p, p.first);

        message.textContent =
            p.waitingFor !== null
                ? `P${p.id} is waiting for C${p.first}.`
                : `P${p.id} acquired C${p.first}.`;

    }

    // --------------------------------------
    // ACQUIRE SECOND CHOPSTICK
    // --------------------------------------

    else if (action === "second") {

        if (
            !["Hungry", "Blocked"].includes(p.state) ||
            p.held.length !== 1
        ) {

            return;

        }

        acquire(p, p.second);

        message.textContent =
            p.state === "Eating"
                ? `P${p.id} acquired both chopsticks and is eating.`
                : `P${p.id} is blocked waiting for C${p.second}.`;

    }

    // --------------------------------------
    // FINISH MEAL AND RELEASE RESOURCES
    // --------------------------------------

    else if (action === "finish") {

        if (p.state !== "Eating") {

            return;

        }

        act(p);

        message.textContent =
            `P${p.id} finished eating and released ` +
            `both chopsticks. Meals: ${p.meals}/3.`;

    }

    // ======================================
    // CHECK DEADLOCK
    // ======================================

    deadlocked = detectCycle();

    if (deadlocked) {

        stopAuto();

        addLog(
            "DEADLOCK: Circular wait detected."
        );

        message.textContent =
            "DEADLOCK DETECTED! Circular wait exists.";

        message.style.color = "#ef4444";

    }

    else if (finished()) {

        stopAuto();

        addLog(
            "SUCCESS: All philosophers completed three meals."
        );

        message.textContent =
            "All 15 meals completed successfully!";

        message.style.color = "#34d399";

    }

    else {

        message.style.color = "#38bdf8";

    }

    refresh();

}

    function startAuto() {

        if (
            !active() ||
            automatic ||
            deadlocked ||
            finished()
        ) {

            return;

        }

        automatic = true;

        timer = setInterval(
            nextStep,
            speed
        );

        updateControls();

    }

    // ==========================================
    // RESET SIMULATION
    // ==========================================

    function resetSimulation(
        mode = synchronized
    ) {

        stopAuto();

        synchronized = mode;

        // Release all chopsticks

        chopsticks.fill(null);

        // Reset semaphore

        roomSemaphore = N - 1;

        currentTurn = 0;

        executionStep = 0;

        deadlocked = false;
// Reset manual control panel

get("dp-manual-select").value = "0";

get("dp-manual-message").textContent =
    "Select a philosopher to begin manual execution.";

get("dp-manual-message").style.color =
    "#38bdf8";
        // Reset philosopher data

        philosophers.forEach(p => {

            p.state = "Thinking";

            p.meals = 0;

            p.inRoom = false;

            p.held = [];

            p.waitingFor = null;

            // Safe mode:
            // Even philosophers acquire left first
            // Odd philosophers acquire right first

            // Unsafe mode:
            // All philosophers acquire left first

            p.first =
                synchronized && p.id % 2 === 1
                    ? p.right
                    : p.left;

            p.second =
                p.first === p.left
                    ? p.right
                    : p.left;

        });

        // Update mode indicator

        get("dp-mode").className =
            "cmp-mode " +
            (synchronized ? "safe" : "unsafe");

        get("dp-mode").textContent =
            synchronized
                ? "Synchronization Enabled — Room Semaphore + Asymmetric Order"
                : "Unsafe Mode — All Philosophers Acquire Left First";

        // Clear previous execution logs

        get("dp-log").innerHTML = "";

        addLog(
            "Dining Philosophers initialized."
        );

        addLog(
            "All five philosophers are thinking."
        );

        addLog(
            "All five chopsticks are available."
        );

        addLog(
            "Target: Three meals per philosopher."
        );

        if (synchronized) {

            addLog(
                "Room semaphore initialized to 4."
            );

            addLog(
                "Deadlock prevention enabled."
            );

        } else {

            addLog(
                "Room semaphore disabled."
            );

            addLog(
                "Circular wait demonstration enabled."
            );

        }

        refresh();

    }

    // ==========================================
    // CONNECT BUTTONS
    // ==========================================

    // Synchronized mode

    get("dp-safe").onclick = () => {

        resetSimulation(true);

    };

    // Unsynchronized mode

    get("dp-unsafe").onclick = () => {

        resetSimulation(false);

    };

    // Reset

    get("dp-reset").onclick = () => {

        resetSimulation();

    };

    // Start automatic simulation

    get("dp-start").onclick = startAuto;

    // Pause simulation

    get("dp-pause").onclick = stopAuto;

    // Manual step execution

    get("dp-step").onclick = nextStep;
// ==========================================
// CONNECT MANUAL CONTROL BUTTONS
// ==========================================

// Select philosopher

get("dp-manual-select").onchange = () => {

    updateManualControls();

    get("dp-manual-message").textContent =
        "Selected Philosopher P" +
        get("dp-manual-select").value;

};

// Become Hungry

get("dp-manual-hungry").onclick = () => {

    manualAction("hungry");

};

// Acquire first chopstick

get("dp-manual-first").onclick = () => {

    manualAction("first");

};

// Acquire second chopstick

get("dp-manual-second").onclick = () => {

    manualAction("second");

};

// Finish meal

get("dp-manual-finish").onclick = () => {

    manualAction("finish");

};
    // ==========================================
    // SPEED CONTROL
    // ==========================================

    get("dp-speed").onchange = e => {

        const wasRunning = automatic;

        stopAuto();

        speed = Number(e.target.value);

        if (wasRunning) {

            startAuto();

        }

    };

    // ==========================================
    // INITIALIZE SIMULATION
    // ==========================================

    createTable();

    resetSimulation(true);

}
