
/* =====================================================
   SYNCLAB - MAIN APPLICATION CONTROLLER
   ===================================================== */

const mainContent =
    document.querySelector(".main-content");

const navButtons =
    document.querySelectorAll(".sidebar nav button");

const dashboardHTML = mainContent.innerHTML;


/* =====================================================
   MODULE NAVIGATION
   ===================================================== */

function openModule(index) {

    navButtons.forEach((button, i) => {

        button.style.background =
            i === index
                ? "#1e3a5f"
                : "transparent";

        button.style.color =
            i === index
                ? "#38bdf8"
                : "#cbd5e1";
    });


    // Dashboard

    if (index === 0) {

        mainContent.innerHTML = dashboardHTML;

        connectDashboardButtons();

        return;
    }


    // Producer-Consumer

    if (index === 1) {

        renderProducerConsumer();

        SyncLabBackend.attach(1);

        return;
    }


    // Dining Philosophers

    if (index === 2) {

        renderDiningPhilosophers();

        SyncLabBackend.attach(2);

        return;
    }


    // Readers-Writers

    if (index === 3) {

        renderReadersWriters();

        SyncLabBackend.attach(3);

        return;
    }


    // Critical Section

    if (index === 4) {

        renderCriticalSection();

        SyncLabBackend.attach(4);

        return;
    }


    // Deadlock Analysis

    if (index === 5) {

        renderDeadlock();

        SyncLabBackend.attach(5);

        return;
    }
}


/* =====================================================
   SIDEBAR BUTTONS
   ===================================================== */

navButtons.forEach((button, index) => {

    button.addEventListener("click", () => {

        openModule(index);

    });
});


/* =====================================================
   DASHBOARD LAUNCH BUTTONS
   ===================================================== */

function connectDashboardButtons() {

    const launchButtons =
        document.querySelectorAll(
            ".modules .module-card button"
        );

    launchButtons.forEach((button, index) => {

        button.addEventListener("click", () => {

            openModule(index + 1);

        });
    });
}


/* =====================================================
   INITIALIZE APPLICATION
   ===================================================== */

connectDashboardButtons();

console.log("SyncLab initialized successfully.");

console.log("Frontend and C++ API integration ready.");
