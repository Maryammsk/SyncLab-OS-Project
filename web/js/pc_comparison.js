
// ==========================================
// SYNCLAB - PRODUCER CONSUMER COMPARISON
// ==========================================

function renderPCComparison() {

    let synchronized = true;
    let step = 0;
    let buffer = [null, null, null, null];

    let inPointer = 0;
    let mutex = 1;

    let p1Pointer = null;
    let p2Pointer = null;

    let produced = 0;
    let lost = 0;

    let automatic = false;
    let timer = null;

    // ======================================
    // CREATE INTERFACE
    // ======================================

    mainContent.innerHTML = `

        <header>
            <h1>Synchronization Comparison</h1>
            <p>Producer-Consumer Race Condition Demonstration</p>
        </header>

        <div class="pc-controls">

            <button id="cmp-back">
                ← Back to Simulation
            </button>

            <button id="cmp-safe">
                Synchronized
            </button>

            <button id="cmp-unsafe">
                Unsynchronized
            </button>

        </div>

        <div class="cmp-mode" id="cmp-mode">
            Synchronization Enabled
        </div>

        <div class="pc-stats">

            <div class="pc-stat">
                <p>Total Produced</p>
                <h2 id="cmp-produced">0</h2>
            </div>

            <div class="pc-stat">
                <p>Items Stored</p>
                <h2 id="cmp-stored">0</h2>
            </div>

            <div class="pc-stat">
                <p>Items Lost</p>
                <h2 id="cmp-lost">0</h2>
            </div>

            <div class="pc-stat" id="cmp-mutex-card">
                <p>Mutex</p>
                <h2 id="cmp-mutex">1</h2>
            </div>

            <div class="pc-stat">
                <p>IN Pointer</p>
                <h2 id="cmp-in">0</h2>
            </div>

        </div>

        <div class="pc-controls">

            <button id="cmp-start">
                ▶ Start Auto
            </button>

            <button id="cmp-pause">
                ⏸ Pause
            </button>

            <button id="cmp-step">
                ⏭ Next Step
            </button>

            <button id="cmp-reset">
                ↻ Reset
            </button>

        </div>

        <div class="pc-workspace" id="cmp-workspace">

            <h2>Concurrent Producers</h2>

            <div class="pc-process-row">

                <div class="pc-process producer"
                     id="cmp-p1-card">

                    <div class="pc-icon">🏭</div>

                    <h3>Producer 1</h3>

                    <p id="cmp-p1-status">Ready</p>

                    <p id="cmp-p1-pointer">
                        Local IN: -
                    </p>

                    <strong>Item A</strong>

                </div>

                <div class="pc-process producer"
                     id="cmp-p2-card">

                    <div class="pc-icon">🏭</div>

                    <h3>Producer 2</h3>

                    <p id="cmp-p2-status">Ready</p>

                    <p id="cmp-p2-pointer">
                        Local IN: -
                    </p>

                    <strong>Item B</strong>

                </div>

            </div>

            <div class="pc-arrow">↓</div>

            <div class="cmp-mutex-box" id="cmp-lock">
                🔓 Mutex Available
            </div>

            <div class="pc-arrow">↓</div>

            <div class="pc-buffer">

                <h2>Shared Buffer</h2>

                <p>Capacity: 4 items</p>

                <div class="pc-slots"
                     id="cmp-slots">
                </div>

            </div>

            <div class="cmp-result" id="cmp-result">

                Press Next Step to begin.

            </div>

        </div>

        <div class="pc-log-container"
             style="margin-top:25px">

            <h2>Execution Log</h2>

            <div class="pc-log" id="cmp-log"></div>

        </div>

    `;

    // ======================================
    // HELPER FUNCTIONS
    // ======================================

    const get = id => document.getElementById(id);

    const workspace = get("cmp-workspace");

    function active() {
        return workspace.isConnected;
    }

    function addLog(message) {

        if (!active()) return;

        const entry = document.createElement("div");

        entry.textContent =
            "[Step " + step + "] " + message;

        get("cmp-log").prepend(entry);
    }

    function setProcess(id, state, message) {

        const card = get("cmp-p" + id + "-card");

        card.classList.remove("running", "blocked");

        if (state === "running") {
            card.classList.add("running");
        }

        if (state === "blocked") {
            card.classList.add("blocked");
        }

        get("cmp-p" + id + "-status")
            .textContent = message;
    }

    // ======================================
    // UPDATE DISPLAY
    // ======================================

    function updateDisplay() {

        if (!active()) return;

        const slots = get("cmp-slots");

        slots.innerHTML = "";

        buffer.forEach((item, index) => {

            const slot = document.createElement("div");

            slot.className = item === null
                ? "pc-slot empty"
                : "pc-slot occupied";

            if (lost > 0 && index === 0) {
                slot.classList.add("cmp-overwritten");
            }

            slot.innerHTML = `
                <small>Slot ${index}</small>

                <strong>
                    ${item === null ? "Empty" : item}
                </strong>

                <span>
                    ${index === inPointer ? "IN" : ""}
                </span>
            `;

            slots.appendChild(slot);

        });

        const stored = buffer.filter(
            item => item !== null
        ).length;

        get("cmp-produced").textContent = produced;

        get("cmp-stored").textContent = stored;

        get("cmp-lost").textContent = lost;

        get("cmp-in").textContent = inPointer;

        get("cmp-mutex").textContent =
            synchronized ? mutex : "OFF";

        get("cmp-p1-pointer").textContent =
            "Local IN: " + (p1Pointer ?? "-");

        get("cmp-p2-pointer").textContent =
            "Local IN: " + (p2Pointer ?? "-");

        get("cmp-mutex-card").classList.toggle(
            "locked",
            synchronized && mutex === 0
        );

        const lock = get("cmp-lock");

        if (!synchronized) {

            lock.textContent =
                "⚠ Mutex Disabled - Unprotected Access";

            lock.className = "cmp-mutex-box unsafe";

        } else if (mutex === 0) {

            lock.textContent = "🔒 Mutex Locked";

            lock.className = "cmp-mutex-box locked";

        } else {

            lock.textContent = "🔓 Mutex Available";

            lock.className = "cmp-mutex-box";

        }

        get("cmp-step").disabled =
            automatic || step >= 6;

        get("cmp-start").disabled =
            automatic || step >= 6;

        get("cmp-pause").disabled = !automatic;
    }

    // ======================================
    // SYNCHRONIZED EXECUTION
    // ======================================

    function safeStep() {

        switch (step) {

            case 1:

                mutex = 0;

                p1Pointer = inPointer;

                setProcess(1, "running",
                    "Mutex Acquired");

                setProcess(2, "blocked",
                    "Waiting for Mutex");

                addLog("Producer 1 executes wait(mutex).");

                addLog("Producer 1 reads IN = 0.");

                addLog("Producer 2 must wait.");

                break;

            case 2:

                buffer[p1Pointer] = "Item A";

                produced++;

                setProcess(1, "running",
                    "Writing Item A");

                addLog("Producer 1 writes Item A into Slot 0.");

                break;

            case 3:

                inPointer = (p1Pointer + 1) % 4;

                mutex = 1;

                setProcess(1, "ready",
                    "Completed");

                setProcess(2, "ready",
                    "Ready - Mutex Available");

                addLog("Producer 1 updates IN = 1.");

                addLog("Producer 1 executes signal(mutex).");

                break;

            case 4:

                mutex = 0;

                p2Pointer = inPointer;

                setProcess(2, "running",
                    "Mutex Acquired");

                addLog("Producer 2 executes wait(mutex).");

                addLog("Producer 2 reads IN = 1.");

                break;

            case 5:

                buffer[p2Pointer] = "Item B";

                produced++;

                setProcess(2, "running",
                    "Writing Item B");

                addLog("Producer 2 writes Item B into Slot 1.");

                break;

            case 6:

                inPointer = (p2Pointer + 1) % 4;

                mutex = 1;

                setProcess(2, "ready",
                    "Completed");

                addLog("Producer 2 updates IN = 2.");

                addLog("Producer 2 executes signal(mutex).");

                addLog("SUCCESS: Both items stored safely.");

                showResult(true);

                break;
        }
    }

    // ======================================
    // UNSYNCHRONIZED EXECUTION
    // ======================================

    function unsafeStep() {

        switch (step) {

            case 1:

                p1Pointer = inPointer;

                setProcess(1, "running",
                    "Read IN = 0");

                addLog("Producer 1 reads shared IN = 0.");

                break;

            case 2:

                p2Pointer = inPointer;

                setProcess(2, "running",
                    "Read IN = 0");

                addLog("Producer 2 also reads IN = 0.");

                addLog("WARNING: Both producers have the same pointer.");

                break;

            case 3:

                buffer[p1Pointer] = "Item A";

                produced++;

                setProcess(1, "running",
                    "Writing Item A");

                addLog("Producer 1 writes Item A into Slot 0.");

                break;

            case 4:

                if (buffer[p2Pointer] !== null) {
                    lost++;
                }

                buffer[p2Pointer] = "Item B";

                produced++;

                setProcess(2, "running",
                    "Overwriting Item A");

                addLog("Producer 2 writes Item B into Slot 0.");

                addLog("RACE CONDITION: Item A overwritten!");

                break;

            case 5:

                inPointer = (p1Pointer + 1) % 4;

                setProcess(1, "ready",
                    "Completed");

                addLog("Producer 1 updates IN = 1.");

                break;

            case 6:

                inPointer = (p2Pointer + 1) % 4;

                setProcess(2, "ready",
                    "Completed");

                addLog("Producer 2 also updates IN = 1.");

                addLog("LOST UPDATE: Expected IN = 2.");

                addLog("FAILURE: Two items produced, one stored.");

                showResult(false);

                break;
        }
    }

    // ======================================
    // DISPLAY FINAL RESULT
    // ======================================

    function showResult(success) {

        const result = get("cmp-result");

        if (success) {

            result.className = "cmp-result success";

            result.innerHTML = `
                <h2>✓ Synchronization Successful</h2>

                <p>Both items were stored correctly.</p>

                <p>No race condition or data loss.</p>
            `;

        } else {

            result.className = "cmp-result failure";

            result.innerHTML = `
                <h2>⚠ Race Condition Detected</h2>

                <p>Item A was overwritten by Item B.</p>

                <p>Two items produced, only one stored.</p>

                <p>Insertion pointer update was lost.</p>
            `;
        }
    }

    // ======================================
    // STEP EXECUTION
    // ======================================

    function nextStep() {

        if (!active() || step >= 6) {

            stopAuto();

            return;
        }

        step++;

        if (synchronized) {

            safeStep();

        } else {

            unsafeStep();
        }

        if (step === 6) {
            stopAuto();
        }

        updateDisplay();
    }

    // ======================================
    // AUTOMATIC EXECUTION
    // ======================================

    function startAuto() {

        if (automatic || step >= 6 || !active()) {
            return;
        }

        automatic = true;

        updateDisplay();

        timer = setInterval(() => {

            if (!active()) {

                stopAuto();

                return;
            }

            nextStep();

        }, 1500);
    }

    function stopAuto() {

        automatic = false;

        clearInterval(timer);

        timer = null;

        if (active()) {
            updateDisplay();
        }
    }

    // ======================================
    // RESET AND MODE SWITCHING
    // ======================================

    function resetSimulation() {

        stopAuto();

        step = 0;

        buffer = [null, null, null, null];

        inPointer = 0;

        mutex = 1;

        p1Pointer = null;
        p2Pointer = null;

        produced = 0;
        lost = 0;

        setProcess(1, "ready", "Ready");

        setProcess(2, "ready", "Ready");

        get("cmp-log").innerHTML = "";

        get("cmp-result").className = "cmp-result";

        get("cmp-result").textContent =
            "Press Next Step to begin.";

        const mode = get("cmp-mode");

        mode.textContent = synchronized
            ? "✓ Synchronization Enabled"
            : "⚠ Synchronization Disabled";

        mode.className = synchronized
            ? "cmp-mode safe"
            : "cmp-mode unsafe";

        get("cmp-safe").classList.toggle(
            "cmp-selected-safe",
            synchronized
        );

        get("cmp-unsafe").classList.toggle(
            "cmp-selected-unsafe",
            !synchronized
        );

        updateDisplay();

        addLog(synchronized
            ? "Synchronized execution initialized."
            : "Unsynchronized execution initialized."
        );
    }

    // ======================================
    // CONNECT BUTTONS
    // ======================================

    get("cmp-safe").onclick = () => {

        synchronized = true;

        resetSimulation();
    };

    get("cmp-unsafe").onclick = () => {

        synchronized = false;

        resetSimulation();
    };

    get("cmp-step").onclick = nextStep;

    get("cmp-start").onclick = startAuto;

    get("cmp-pause").onclick = stopAuto;

    get("cmp-reset").onclick = resetSimulation;

    get("cmp-back").onclick = () => {

        stopAuto();

        renderProducerConsumer();
    };

    // ======================================
    // INITIALIZE
    // ======================================

    resetSimulation();
}
