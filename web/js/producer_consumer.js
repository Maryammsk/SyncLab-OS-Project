
// ==========================================
// SYNCLAB - ADVANCED PRODUCER CONSUMER
// ==========================================

function renderProducerConsumer() {

    const BUFFER_SIZE = 4;

    let buffer = Array(BUFFER_SIZE).fill(null);
    let inPointer = 0;
    let outPointer = 0;
    let itemNumber = 1;
    let produced = 0;
    let consumed = 0;
    let count = 0;

    let busy = false;
    let automatic = false;
    let speed = 1000;

    mainContent.innerHTML = `
        <header>
            <h1>Producer - Consumer</h1>
            <p>Interactive Bounded Buffer Synchronization</p>
        </header>

        <div class="pc-stats">

            <div class="pc-stat">
                <p>Empty Semaphore</p>
                <h2 id="pc-empty">4</h2>
            </div>

            <div class="pc-stat">
                <p>Full Semaphore</p>
                <h2 id="pc-full">0</h2>
            </div>

            <div class="pc-stat" id="mutex-card">
                <p>Mutex</p>
                <h2 id="pc-mutex">1</h2>
            </div>

            <div class="pc-stat">
                <p>Total Produced</p>
                <h2 id="pc-produced">0</h2>
            </div>

            <div class="pc-stat">
                <p>Total Consumed</p>
                <h2 id="pc-consumed">0</h2>
            </div>

        </div>

        <div class="pc-controls">

            <button id="pc-start">▶ Start Auto</button>

            <button id="pc-pause">⏸ Pause</button>

            <button id="pc-step">⏭ Next Step</button>

            <button id="pc-reset">↻ Reset</button>
<button id="pc-comparison" class="pc-comparison-btn">
    ⚖ Compare Synchronization
</button>
            <label>Speed:</label>

            <select id="pc-speed">
                <option value="1800">Slow</option>
                <option value="1000" selected>Normal</option>
                <option value="400">Fast</option>
            </select>

        </div>

        <div class="pc-workspace" id="pc-workspace">

            <h2>Producers</h2>

            <div class="pc-process-row">

                <div class="pc-process producer" id="p1-card">
                    <div class="pc-icon">🏭</div>
                    <h3>Producer 1</h3>
                    <p id="p1-status">Ready</p>
                    <button id="produce1">Produce Item</button>
                </div>

                <div class="pc-process producer" id="p2-card">
                    <div class="pc-icon">🏭</div>
                    <h3>Producer 2</h3>
                    <p id="p2-status">Ready</p>
                    <button id="produce2">Produce Item</button>
                </div>

            </div>

            <div class="pc-arrow">↓</div>

            <div class="pc-buffer">

                <h2>Shared Bounded Buffer</h2>
                <p>Capacity: 4 items | FIFO Circular Queue</p>

                <div id="pc-slots" class="pc-slots"></div>

            </div>

            <div class="pc-arrow">↓</div>

            <h2>Consumers</h2>

            <div class="pc-process-row">

                <div class="pc-process consumer" id="c1-card">
                    <div class="pc-icon">📦</div>
                    <h3>Consumer 1</h3>
                    <p id="c1-status">Ready</p>
                    <button id="consume1">Consume Item</button>
                </div>

                <div class="pc-process consumer" id="c2-card">
                    <div class="pc-icon">📦</div>
                    <h3>Consumer 2</h3>
                    <p id="c2-status">Ready</p>
                    <button id="consume2">Consume Item</button>
                </div>

            </div>

        </div>

        <div class="pc-log-container" style="margin-top:25px">

            <h2>Execution Log</h2>

            <div id="pc-log" class="pc-log"></div>

        </div>
    `;

    // ======================================
    // ELEMENTS AND HELPER FUNCTIONS
    // ======================================

    const workspace = document.getElementById("pc-workspace");

    const get = id => document.getElementById(id);

    function active() {
        return workspace.isConnected;
    }

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function addLog(message) {

        if (!active()) return;

        const entry = document.createElement("div");

        const time = new Date().toLocaleTimeString();

        entry.textContent = "[" + time + "] " + message;

        get("pc-log").prepend(entry);
    }

    // ======================================
    // UPDATE BUFFER AND STATISTICS
    // ======================================

    function updateDisplay() {

        if (!active()) return;

        const slots = get("pc-slots");

        slots.innerHTML = "";

        buffer.forEach((item, index) => {

            const slot = document.createElement("div");

            slot.id = "pc-slot-" + index;

            slot.className = item === null
                ? "pc-slot empty"
                : "pc-slot occupied";

            slot.innerHTML = `
                <small>Slot ${index}</small>

                <strong>
                    ${item === null ? "Empty" : item}
                </strong>

                <span>
                    ${index === inPointer ? "IN " : ""}
                    ${index === outPointer ? "OUT" : ""}
                </span>
            `;

            slots.appendChild(slot);
        });

        get("pc-empty").textContent = BUFFER_SIZE - count;
        get("pc-full").textContent = count;
        get("pc-produced").textContent = produced;
        get("pc-consumed").textContent = consumed;
    }

    // ======================================
    // PROCESS STATES
    // ======================================

    function setState(type, id, state, message) {

        if (!active()) return;

        const card = get(type + id + "-card");
        const status = get(type + id + "-status");

        card.classList.remove("running", "blocked");

        if (state === "running") {
            card.classList.add("running");
        }

        if (state === "blocked") {
            card.classList.add("blocked");
        }

        status.textContent = message;
    }

    function wakeEligibleProcesses() {

        for (let id = 1; id <= 2; id++) {

            if (count < BUFFER_SIZE &&
                get("p" + id + "-card").classList.contains("blocked")) {

                setState("p", id, "ready", "Ready - Space Available");

                addLog("Producer " + id + " can retry.");
            }

            if (count > 0 &&
                get("c" + id + "-card").classList.contains("blocked")) {

                setState("c", id, "ready", "Ready - Item Available");

                addLog("Consumer " + id + " can retry.");
            }
        }
    }

    // ======================================
    // SIMULATED MUTEX
    // ======================================

    function lockMutex() {

        get("pc-mutex").textContent = 0;

        get("mutex-card").classList.add("locked");

        addLog("wait(mutex): Mutex acquired.");
    }

    function unlockMutex() {

        if (!active()) return;

        get("pc-mutex").textContent = 1;

        get("mutex-card").classList.remove("locked");

        addLog("signal(mutex): Mutex released.");
    }

    // ======================================
    // BUTTON CONTROL
    // ======================================

    function updateButtons() {

        if (!active()) return;

        const disabled = busy || automatic;

        get("produce1").disabled = disabled;
        get("produce2").disabled = disabled;
        get("consume1").disabled = disabled;
        get("consume2").disabled = disabled;

        get("pc-step").disabled = disabled;
        get("pc-reset").disabled = busy;
        get("pc-comparison").disabled = busy;
        get("pc-start").disabled = automatic || busy;
        get("pc-pause").disabled = !automatic;
    }

    // ======================================
    // MOVING ITEM ANIMATION
    // ======================================

    async function animateItem(from, to, item) {

        const start = from.getBoundingClientRect();
        const end = to.getBoundingClientRect();

        const moving = document.createElement("div");

        moving.className = "pc-moving-item";

        moving.textContent = "📦 " + item;

        moving.style.left =
            (start.left + start.width / 2) + "px";

        moving.style.top =
            (start.top + start.height / 2) + "px";

        moving.style.transform = "translate(-50%, -50%)";

        document.body.appendChild(moving);

        const animation = moving.animate(
            [
                {
                    left: (start.left + start.width / 2) + "px",
                    top: (start.top + start.height / 2) + "px"
                },
                {
                    left: (end.left + end.width / 2) + "px",
                    top: (end.top + end.height / 2) + "px"
                }
            ],
            {
                duration: speed,
                easing: "ease-in-out",
                fill: "forwards"
            }
        );

        try {
            await animation.finished;
        } finally {
            moving.remove();
        }
    }

    // ======================================
    // PRODUCER OPERATION
    // ======================================

    async function produce(id) {

        if (busy || !active()) return;

        if (count === BUFFER_SIZE) {

            setState("p", id, "blocked",
                "Blocked - Buffer Full");

            addLog("Producer " + id +
                " blocked at wait(empty).");

            return;
        }

        busy = true;

        updateButtons();

        try {

            const item = "Item " + itemNumber;
            const target = inPointer;

            setState("p", id, "running",
                "Running - Producing " + item);

            addLog("Producer " + id + ": wait(empty)");

            get("pc-empty").textContent =
                BUFFER_SIZE - count - 1;

            lockMutex();

            await animateItem(
                get("p" + id + "-card"),
                get("pc-slot-" + target),
                item
            );

            if (!active()) return;

            buffer[target] = item;

            inPointer = (inPointer + 1) % BUFFER_SIZE;

            itemNumber++;
            count++;
            produced++;

            addLog("Producer " + id +
                " inserted " + item +
                " into Slot " + target);

            updateDisplay();

            get("pc-slot-" + target)
                .classList.add("highlight");

            // Full semaphore is signaled after mutex release.
            get("pc-full").textContent = count - 1;

            unlockMutex();

            get("pc-full").textContent = count;

            addLog("signal(full): Item available.");

            setState("p", id, "ready",
                "Ready - Produced " + item);

            wakeEligibleProcesses();

        } finally {

            busy = false;

            updateButtons();
        }
    }

    // ======================================
    // CONSUMER OPERATION
    // ======================================

    async function consume(id) {

        if (busy || !active()) return;

        if (count === 0) {

            setState("c", id, "blocked",
                "Blocked - Buffer Empty");

            addLog("Consumer " + id +
                " blocked at wait(full).");

            return;
        }

        busy = true;

        updateButtons();

        try {

            const target = outPointer;
            const item = buffer[target];

            setState("c", id, "running",
                "Running - Consuming " + item);

            addLog("Consumer " + id + ": wait(full)");

            get("pc-full").textContent = count - 1;

            lockMutex();

            const source = get("pc-slot-" + target);

            source.querySelector("strong").style.visibility =
                "hidden";

            await animateItem(
                source,
                get("c" + id + "-card"),
                item
            );

            if (!active()) return;

            buffer[target] = null;

            outPointer = (outPointer + 1) % BUFFER_SIZE;

            count--;
            consumed++;

            addLog("Consumer " + id +
                " removed " + item +
                " from Slot " + target);

            updateDisplay();

            // Empty semaphore is signaled after mutex release.
            get("pc-empty").textContent =
                BUFFER_SIZE - count - 1;

            unlockMutex();

            get("pc-empty").textContent =
                BUFFER_SIZE - count;

            addLog("signal(empty): Space available.");

            setState("c", id, "ready",
                "Ready - Consumed " + item);

            wakeEligibleProcesses();

        } finally {

            busy = false;

            updateButtons();
        }
    }

    // ======================================
    // AUTOMATIC EXECUTION
    // ======================================

    async function nextStep() {

        if (busy || !active()) return;

        const id = Math.random() < 0.5 ? 1 : 2;

        if (count === 0) {

            await produce(id);

        } else if (count === BUFFER_SIZE) {

            await consume(id);

        } else if (Math.random() < 0.5) {

            await produce(id);

        } else {

            await consume(id);
        }
    }

    let autoGeneration = 0;

    async function startAuto() {

        if (automatic || busy || !active()) return;

        automatic = true;

        const generation = ++autoGeneration;

        addLog("Automatic execution started.");

        updateButtons();

        while (
            automatic &&
            active() &&
            generation === autoGeneration
        ) {

            await nextStep();

            await sleep(speed / 2);
        }
    }

    function pauseAuto() {

        automatic = false;

        autoGeneration++;

        addLog("Automatic execution paused.");

        updateButtons();
    }

    // ======================================
    // RESET SIMULATION
    // ======================================

    function resetSimulation() {

        if (busy) return;

        automatic = false;

        autoGeneration++;

        renderProducerConsumer();
    }

    // ======================================
    // CONNECT ALL BUTTONS
    // ======================================

    get("produce1").onclick = () => produce(1);

    get("produce2").onclick = () => produce(2);

    get("consume1").onclick = () => consume(1);

    get("consume2").onclick = () => consume(2);

    get("pc-start").onclick = startAuto;

    get("pc-pause").onclick = pauseAuto;

    get("pc-step").onclick = nextStep;

    get("pc-reset").onclick = resetSimulation;
get("pc-comparison").onclick = () => {

    if (busy) return;

    automatic = false;

    autoGeneration++;

    renderPCComparison();
};
    get("pc-speed").onchange = event => {

        speed = Number(event.target.value);

        addLog("Simulation speed changed.");
    };

    // ======================================
    // INITIALIZE
    // ======================================

    updateDisplay();

    updateButtons();

    addLog("Producer-Consumer simulation initialized.");

    addLog("Initial values: empty = 4, full = 0, mutex = 1.");

    addLog("Synchronization mode: Enabled.");
}
