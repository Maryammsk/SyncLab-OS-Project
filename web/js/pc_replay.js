
/* =====================================================
   SYNCLAB - ACTUAL PRODUCER CONSUMER REPLAY
   ===================================================== */

const SyncLabPCReplay = (() => {

    const puts = new Set([
        "PRODUCED",
        "UNSYNC_PUT"
    ]);

    const gets = new Set([
        "CONSUMED",
        "UNSYNC_GET"
    ]);

    function mount(host, data) {

        host.replaceChildren();

        if (
            !data.success ||
            ![
                "pc-sync",
                "pc-unsync",
                "pc-compare"
            ].includes(data.command)
        ) {
            return;
        }

        const events = SyncLabEvents
            .parse(data.output)
            .filter(e => e.module === "ProdCons");

        if (!events.length) {

            host.textContent =
                "No recognizable Producer-Consumer events.";

            return;
        }

        const comparison =
            data.command === "pc-compare";

        const runs = comparison
            ? [
                events.filter(e =>
                    ["PRODUCED", "CONSUMED"]
                        .includes(e.type)
                ),

                events.filter(e =>
                    !["PRODUCED", "CONSUMED"]
                        .includes(e.type)
                )
            ]
            : [events];


        /* =============================================
           REPLAY INTERFACE AND STYLING
           ============================================= */

        host.innerHTML = `

        <style>

            .pcr {
                background: #111e32;
                border: 1px solid #334155;
                border-radius: 12px;
                padding: 18px;
                margin: 20px 0;
                color: #e2e8f0;
            }

            .pcr h3 {
                color: #38bdf8;
                margin: 0 0 12px;
            }

            .pcr-row {
                display: flex;
                gap: 10px;
                justify-content: center;
                flex-wrap: wrap;
                margin: 14px 0;
            }

            .pcr-node,
            .pcr-slot {
                background: #1e293b;
                border: 1px solid #475569;
                border-radius: 8px;
                padding: 12px;
                text-align: center;
                min-width: 75px;
            }

            .pcr-node.active,
            .pcr-slot.active {
                border: 2px solid #38bdf8;
                background: #164e63;
            }

            .pcr-slot.full {
                background: #14532d;
            }

            .pcr small {
                display: block;
                color: #94a3b8;
            }

            .pcr strong {
                display: block;
                font-size: 20px;
            }

            .pcr-controls {
                display: flex;
                gap: 8px;
                flex-wrap: wrap;
                align-items: center;
            }

            .pcr select {
                background: #1e293b;
                color: white;
                padding: 8px;
                border: 1px solid #475569;
                border-radius: 6px;
            }

            .pcr input[type=range] {
                width: 100%;
            }

            .pcr-stage {
                position: relative;
            }

            .pcr-token {
                position: absolute;
                z-index: 4;
                background: #38bdf8;
                color: #082f49;
                padding: 7px 12px;
                border-radius: 8px;
                font-weight: bold;
                pointer-events: none;
            }

            .pcr-log {
                white-space: pre-wrap;
                overflow-wrap: anywhere;
                background: #020617;
                padding: 12px;
                border-radius: 8px;
                min-height: 50px;
            }

            .pcr-note {
                color: #94a3b8;
                font-size: 12px;
                line-height: 1.6;
            }

        </style>

        <section class="pcr">

            <h3>
                Actual C++ Producer-Consumer Replay
            </h3>

            <p class="pcr-note">
                Recorded C++ events in log order.
                Unsafe operations may overlap.
                Reconstructed buffer slots are
                approximate in unsafe mode.
            </p>

            <div class="pcr-controls">

                <select
                    data-run
                    aria-label="Replay run">
                </select>

                <button
                    class="be-button"
                    data-play>
                    Play
                </button>

                <button
                    class="be-button secondary"
                    data-prev>
                    Previous
                </button>

                <button
                    class="be-button secondary"
                    data-next>
                    Next event
                </button>

                <button
                    class="be-button secondary"
                    data-reset>
                    Reset
                </button>

                <label>

                    Speed

                    <select data-speed>

                        <option value="1000">
                            1x
                        </option>

                        <option value="500">
                            2x
                        </option>

                        <option value="2000">
                            0.5x
                        </option>

                    </select>

                </label>

            </div>

            <input
                data-seek
                type="range"
                min="0"
                value="0"
                aria-label="Event position">

            <p data-progress></p>

            <div class="pcr-stage">

                <div
                    class="pcr-row"
                    data-producers>
                </div>

                <div style="
                    text-align:center;
                    color:#38bdf8">

                    ↓ Produce

                </div>

                <div
                    class="pcr-row"
                    data-slots>
                </div>

                <div style="
                    text-align:center;
                    color:#a78bfa">

                    ↓ Consume

                </div>

                <div
                    class="pcr-row"
                    data-consumers>
                </div>

            </div>

            <div
                class="pcr-row"
                data-stats>
            </div>

            <div
                class="pcr-log"
                data-log>
            </div>

        </section>

        `;


        /* =============================================
           REPLAY STATE
           ============================================= */

        const q = name =>
            host.querySelector(
                "[data-" + name + "]"
            );

        const select = q("run");

        const labels = comparison
            ? [
                "Synchronized",
                "Unsynchronized"
            ]
            : [
                data.command === "pc-sync"
                    ? "Synchronized"
                    : "Unsynchronized"
            ];

        labels.forEach((label, i) => {

            const option =
                document.createElement("option");

            option.value = i;

            option.textContent = label;

            select.append(option);
        });

        let pos = 0;

        let timer = null;

        let animation = null;

        let token = null;

        const list = () =>
            runs[Number(select.value)] || [];


        /* =============================================
           PAUSE PLAYBACK
           ============================================= */

        function pause() {

            clearTimeout(timer);

            timer = null;

            q("play").textContent = "Play";
        }


        /* =============================================
           STOP ITEM ANIMATION
           ============================================= */

        function stopAnimation() {

            if (animation) {
                animation.cancel();
            }

            if (token) {
                token.remove();
            }

            animation = null;

            token = null;
        }


        /* =============================================
           CREATE VISUAL NODE
           ============================================= */

        function node(
            parent,
            label,
            value,
            active = false,
            full = false
        ) {

            const element =
                document.createElement("div");

            element.className =
                (
                    parent === q("slots")
                        ? "pcr-slot"
                        : "pcr-node"
                ) +
                (active ? " active" : "") +
                (full ? " full" : "");

            const title =
                document.createElement("small");

            title.textContent = label;

            const content =
                document.createElement("strong");

            content.textContent = value;

            element.append(title, content);

            parent.append(element);

            return element;
        }


        /* =============================================
           RENDER CURRENT EXECUTION STATE
           ============================================= */

        function render(move = false) {

            stopAnimation();

            const all = list();

            const last = all[pos - 1];

            const capacity = Math.max(
                4,

                ...all.map(e =>
                    Math.max(
                        e.capacity || 0,

                        e.slot === null
                            ? 0
                            : e.slot + 1
                    )
                )
            );

            const slots =
                Array(capacity).fill(null);

            let produced = 0;

            let consumed = 0;

            let warnings = 0;

            let reported = null;


            /* =========================================
               RECONSTRUCT BUFFER FROM RECORDED EVENTS
               ========================================= */

            for (const e of all.slice(0, pos)) {

                if (
                    puts.has(e.type) &&
                    e.slot !== null
                ) {

                    slots[e.slot] = e.item;

                    produced++;
                }

                if (
                    gets.has(e.type) &&
                    e.slot !== null
                ) {

                    slots[e.slot] = null;

                    if (
                        e.item !== null &&
                        e.item !== -1
                    ) {

                        consumed++;
                    }
                }

                if (
                    [
                        "OVERFLOW",
                        "UNDERFLOW",
                        "OVERWRITE",
                        "INVALID_READ"
                    ].includes(e.type)
                ) {

                    warnings++;
                }

                if (e.count !== null) {

                    reported = e.count;
                }
            }


            /* =========================================
               CLEAR OLD VISUAL NODES
               ========================================= */

            for (
                const key of [
                    "producers",
                    "consumers",
                    "slots",
                    "stats"
                ]
            ) {

                q(key).replaceChildren();
            }


            /* =========================================
               CREATE ACTUAL THREAD NODES
               ========================================= */

            const ids = [
                ...new Set(
                    all.map(e => e.thread)
                )
            ].sort((a, b) => a - b);

            let worker = null;

            let slotNode = null;

            for (const id of ids) {

                const producer = id < 101;

                const element = node(

                    q(
                        producer
                            ? "producers"
                            : "consumers"
                    ),

                    producer
                        ? "Producer"
                        : "Consumer",

                    "Thread-" + id,

                    last?.thread === id
                );

                if (last?.thread === id) {

                    worker = element;
                }
            }


            /* =========================================
               CREATE BUFFER SLOTS
               ========================================= */

            slots.forEach((item, i) => {

                const element = node(

                    q("slots"),

                    "Slot " + i,

                    item === null
                        ? "—"
                        : item,

                    last?.slot === i,

                    item !== null
                );

                if (last?.slot === i) {

                    slotNode = element;
                }
            });


            /* =========================================
               DISPLAY EXECUTION STATISTICS
               ========================================= */

            node(
                q("stats"),
                "Put events",
                produced
            );

            node(
                q("stats"),
                "Valid get events",
                consumed
            );

            node(
                q("stats"),
                "Replayed occupied",
                slots.filter(
                    x => x !== null
                ).length + "/" + capacity
            );

            node(
                q("stats"),
                "Reported count",
                reported ?? "—"
            );

            node(
                q("stats"),
                "Warning logs",
                warnings
            );


            /* =========================================
               UPDATE PLAYBACK PROGRESS
               ========================================= */

            q("progress").textContent =

                "Event " + pos +
                " / " + all.length +

                (
                    last
                        ? " | C++ timestamp " +
                          last.time + " ms"
                        : ""
                );

            q("seek").max = all.length;

            q("seek").value = pos;

            q("prev").disabled = pos === 0;

            q("next").disabled =
                pos >= all.length;

            q("log").textContent = last

                ? "Thread-" + last.thread +
                  " | " + last.type +
                  "\n" + last.detail

                : "Ready to replay recorded events.";


            /* =========================================
               ANIMATE MOVING ITEM
               ========================================= */

            if (
                move &&
                last &&
                worker &&
                slotNode &&
                last.item !== null &&
                last.item !== -1 &&
                (
                    puts.has(last.type) ||
                    gets.has(last.type)
                )
            ) {

                const stage =
                    host.querySelector(".pcr-stage");

                const base =
                    stage.getBoundingClientRect();

                const source = (
                    puts.has(last.type)
                        ? worker
                        : slotNode
                ).getBoundingClientRect();

                const destination = (
                    puts.has(last.type)
                        ? slotNode
                        : worker
                ).getBoundingClientRect();

                token =
                    document.createElement("span");

                token.className = "pcr-token";

                token.textContent = last.item;

                stage.append(token);

                token.style.left = (

                    source.left +
                    source.width / 2 -
                    base.left -
                    token.offsetWidth / 2

                ) + "px";

                token.style.top = (

                    source.top +
                    source.height / 2 -
                    base.top -
                    token.offsetHeight / 2

                ) + "px";

                const dx =

                    destination.left +
                    destination.width / 2 -
                    source.left -
                    source.width / 2;

                const dy =

                    destination.top +
                    destination.height / 2 -
                    source.top -
                    source.height / 2;

                const currentToken = token;

                animation = token.animate(

                    [
                        {
                            transform:
                                "translate(0,0)"
                        },

                        {
                            transform:
                                "translate(" +
                                dx + "px," +
                                dy + "px)"
                        }
                    ],

                    {
                        duration: Math.min(
                            400,

                            Number(
                                q("speed").value
                            ) * 0.7
                        ),

                        easing: "ease-in-out"
                    }
                );

                animation.onfinish = () => {

                    currentToken.remove();
                };
            }
        }


        /* =============================================
           AUTOMATIC PLAYBACK
           ============================================= */

        function tick() {

            if (
                !host.isConnected ||
                !root.isConnected
            ) {

                clearTimeout(timer);

                timer = null;

                return;
            }

            if (pos >= list().length) {

                pause();

                return;
            }

            pos++;

            render(true);

            if (pos >= list().length) {

                pause();

                return;
            }

            timer = setTimeout(

                tick,

                Number(q("speed").value)
            );
        }


        /* =============================================
           PLAY AND PAUSE BUTTON
           ============================================= */

        q("play").onclick = () => {

            if (timer !== null) {

                pause();

                return;
            }

            if (pos >= list().length) {

                pos = 0;
            }

            q("play").textContent = "Pause";

            tick();
        };


        /* =============================================
           NEXT EVENT
           ============================================= */

        q("next").onclick = () => {

            pause();

            if (pos < list().length) {

                pos++;
            }

            render(true);
        };


        /* =============================================
           PREVIOUS EVENT
           ============================================= */

        q("prev").onclick = () => {

            pause();

            pos = Math.max(0, pos - 1);

            render();
        };


        /* =============================================
           RESET PLAYBACK
           ============================================= */

        q("reset").onclick = () => {

            pause();

            pos = 0;

            render();
        };


        /* =============================================
           TIMELINE SLIDER
           ============================================= */

        q("seek").oninput = () => {

            pause();

            pos = Number(q("seek").value);

            render();
        };


        /* =============================================
           CHANGE COMPARISON RUN
           ============================================= */

        select.onchange = () => {

            pause();

            pos = 0;

            render();
        };


        /* =============================================
           CLEANUP WHEN LEAVING THE MODULE
           ============================================= */

        const root =
            host.querySelector(".pcr");

        const observer =
            new MutationObserver(() => {

                if (!root.isConnected) {

                    clearTimeout(timer);

                    timer = null;

                    stopAnimation();

                    observer.disconnect();
                }
            });

        observer.observe(

            document.body,

            {
                childList: true,
                subtree: true
            }
        );


        /* =============================================
           INITIAL RENDER
           ============================================= */

        render();
    }

    return {
        mount: mount
    };

})();

console.log("SyncLab Producer-Consumer replay loaded.");
