
#include "critical_section.h"
#include "logger.h"

#include <pthread.h>
#include <semaphore.h>
#include <unistd.h>

#include <atomic>
#include <chrono>
#include <string>
#include <vector>
#include <ctime>
#include <cerrno>
#include <stdexcept>

namespace {

using Clock = std::chrono::steady_clock;

/* =====================================================
   SHARED CRITICAL SECTION STATE
   ===================================================== */

struct SharedCSState {

    std::atomic<int> shared_counter{0};

    int active_in_cs = 0;
    int max_in_cs = 0;
    int violations = 0;

    int target_increments = 25;

    SyncMechanism mech = SyncMechanism::MUTEX;

    bool deadlock_sim = false;

    pthread_mutex_t cs_mutex;
    sem_t cs_sem;

    pthread_mutex_t res_a_mutex;
    pthread_mutex_t res_b_mutex;

    pthread_mutex_t meta_mutex;

    int res_a_holder = -1;
    int res_b_holder = -1;

    std::vector<int> res_a_waiters;
    std::vector<int> res_b_waiters;

    int blocked_deadlock_count = 0;

    bool deadlock_seen = false;

    // Preserve the allocation state at detection time.

    std::vector<ResourceAllocationSnapshot>
        deadlock_snapshot;

    Clock::time_point t0;

    std::vector<TimelineEntry> timeline;
};


/* =====================================================
   THREAD ARGUMENTS
   ===================================================== */

struct CSWorkerArgs {

    int worker_id;

    SharedCSState* state;
};


/* =====================================================
   TIMELINE RECORDING

   Caller must hold meta_mutex.
   ===================================================== */

void recordTimeline(
    SharedCSState* s,
    int wid,
    const std::string& phase,
    const std::string& res,
    const std::string& detail
) {

    auto now = Clock::now();

    long long us =
        std::chrono::duration_cast<
            std::chrono::microseconds
        >(now - s->t0).count();

    s->timeline.push_back(
        TimelineEntry{
            us,
            wid,
            phase,
            res,
            detail
        }
    );
}


/* =====================================================
   SEMAPHORE WAIT
   ===================================================== */

bool waitSemaphore(sem_t* semaphore) {

    int rc;

    do {

        rc = sem_wait(semaphore);

    } while (rc == -1 && errno == EINTR);

    return rc == 0;
}


/* =====================================================
   RESOURCE WAITING LISTS
   ===================================================== */

bool containsWaiter(
    const std::vector<int>& waiters,
    int wid
) {

    for (int id : waiters) {

        if (id == wid) {

            return true;
        }
    }

    return false;
}


void addWaiter(
    std::vector<int>& waiters,
    int wid
) {

    if (!containsWaiter(waiters, wid)) {

        waiters.push_back(wid);
    }
}


void removeWaiter(
    std::vector<int>& waiters,
    int wid
) {

    for (auto it = waiters.begin();
         it != waiters.end();
         ++it) {

        if (*it == wid) {

            waiters.erase(it);

            return;
        }
    }
}


/* =====================================================
   TIMEOUT HELPER
   ===================================================== */

void addMs(
    struct timespec* ts,
    long ms
) {

    clock_gettime(CLOCK_REALTIME, ts);

    ts->tv_sec += ms / 1000;

    ts->tv_nsec +=
        (ms % 1000) * 1000000L;

    if (ts->tv_nsec >= 1000000000L) {

        ts->tv_sec += 1;

        ts->tv_nsec -= 1000000000L;
    }
}


/* =====================================================
   ACTUAL CIRCULAR WAIT DETECTION

   Worker A holds Resource-A and requests Resource-B.

   Worker B holds Resource-B and requests Resource-A.

   Caller must hold meta_mutex.
   ===================================================== */

bool detectCircularWait(SharedCSState* s) {

    if (
        s->res_a_holder == -1 ||
        s->res_b_holder == -1
    ) {

        return false;
    }

    if (
        s->res_a_holder ==
        s->res_b_holder
    ) {

        return false;
    }

    bool a_waits_for_b =
        containsWaiter(
            s->res_b_waiters,
            s->res_a_holder
        );

    bool b_waits_for_a =
        containsWaiter(
            s->res_a_waiters,
            s->res_b_holder
        );

    return a_waits_for_b &&
           b_waits_for_a;
}


/* =====================================================
   SAVE DEADLOCK DETECTION STATE
   ===================================================== */

void saveDeadlockSnapshot(SharedCSState* s) {

    s->deadlock_snapshot.clear();

    s->deadlock_snapshot.push_back(
        ResourceAllocationSnapshot{
            "Resource-A",
            s->res_a_holder,
            s->res_a_waiters
        }
    );

    s->deadlock_snapshot.push_back(
        ResourceAllocationSnapshot{
            "Resource-B",
            s->res_b_holder,
            s->res_b_waiters
        }
    );
}


/* =====================================================
   DEADLOCK DEMONSTRATION WORKER
   ===================================================== */

void runDeadlockDemoWorker(
    SharedCSState* s,
    int wid
) {

    bool even = wid % 2 == 0;

    pthread_mutex_t* first_lock =
        even
        ? &s->res_a_mutex
        : &s->res_b_mutex;

    pthread_mutex_t* second_lock =
        even
        ? &s->res_b_mutex
        : &s->res_a_mutex;

    std::string first_name =
        even ? "Resource-A" : "Resource-B";

    std::string second_name =
        even ? "Resource-B" : "Resource-A";

    int& first_holder =
        even
        ? s->res_a_holder
        : s->res_b_holder;

    int& second_holder =
        even
        ? s->res_b_holder
        : s->res_a_holder;

    std::vector<int>& second_waiters =
        even
        ? s->res_b_waiters
        : s->res_a_waiters;


    // STEP 1: Acquire the first resource.

    pthread_mutex_lock(first_lock);

    pthread_mutex_lock(&s->meta_mutex);

    first_holder = wid;

    recordTimeline(
        s,
        wid,
        "HOLD_RES",
        first_name,
        "Acquired " + first_name
    );

    Logger::log(
        "CritSec",
        wid,
        "HOLD_RES",
        "Acquired " + first_name
    );

    pthread_mutex_unlock(&s->meta_mutex);


    // Give the other worker time to acquire
    // its first resource.

    usleep(1200);


    // STEP 2: Request the second resource.

    pthread_mutex_lock(&s->meta_mutex);

    addWaiter(second_waiters, wid);

    recordTimeline(
        s,
        wid,
        "WAIT_RES",
        second_name,
        "Requesting " + second_name
    );

    Logger::log(
        "CritSec",
        wid,
        "WAIT_RES",
        "Waiting for " + second_name
    );


    // STEP 3: Verify actual circular wait.

    if (
        detectCircularWait(s) &&
        !s->deadlock_seen
    ) {

        s->deadlock_seen = true;

        s->blocked_deadlock_count = 2;

        saveDeadlockSnapshot(s);

        std::string cycle =
            "Proc-" +
            std::to_string(s->res_a_holder) +
            " -> Proc-" +
            std::to_string(s->res_b_holder) +
            " -> Proc-" +
            std::to_string(s->res_a_holder);

        recordTimeline(
            s,
            wid,
            "DEADLOCK_DETECTED",
            "Resource-A / Resource-B",
            "Circular wait: " + cycle
        );

        Logger::log(
            "CritSec",
            wid,
            "DEADLOCK_DETECTED",
            "Confirmed circular wait: " + cycle
        );
    }

    pthread_mutex_unlock(&s->meta_mutex);


    // STEP 4: Bounded resource waiting.
    // Prevent the demonstration from hanging forever.

    struct timespec deadline;

    addMs(&deadline, 100);

    int rc = pthread_mutex_timedlock(
        second_lock,
        &deadline
    );


    // STEP 5: Process acquisition or timeout.

    pthread_mutex_lock(&s->meta_mutex);

    removeWaiter(second_waiters, wid);

    if (rc == 0) {

        second_holder = wid;

        recordTimeline(
            s,
            wid,
            "BOTH_RES",
            second_name,
            "Acquired " + second_name
        );

        Logger::log(
            "CritSec",
            wid,
            "BOTH_RES",
            "Acquired both resources"
        );

        second_holder = -1;

        pthread_mutex_unlock(second_lock);

        recordTimeline(
            s,
            wid,
            "RELEASE_RES",
            second_name,
            "Released " + second_name
        );

    } else if (rc == ETIMEDOUT) {

        recordTimeline(
            s,
            wid,
            "TIMEOUT",
            second_name,
            "Resource request timed out"
        );

        Logger::log(
            "CritSec",
            wid,
            "TIMEOUT",
            "Timed out waiting for " +
            second_name
        );

        if (s->deadlock_seen) {

            recordTimeline(
                s,
                wid,
                "RECOVERY",
                first_name,
                "Releasing held resource "
                "to break circular wait"
            );

            Logger::log(
                "CritSec",
                wid,
                "RECOVERY",
                "Breaking circular wait by releasing " +
                first_name
            );
        }

    } else {

        recordTimeline(
            s,
            wid,
            "LOCK_ERROR",
            second_name,
            "Lock error code: " +
            std::to_string(rc)
        );
    }


    // STEP 6: Release the first resource.

    first_holder = -1;

    pthread_mutex_unlock(first_lock);

    recordTimeline(
        s,
        wid,
        "RELEASE_RES",
        first_name,
        "Released " + first_name
    );

    Logger::log(
        "CritSec",
        wid,
        "RELEASE_RES",
        "Released " + first_name
    );

    pthread_mutex_unlock(&s->meta_mutex);
}


/* =====================================================
   CRITICAL SECTION WORKER
   ===================================================== */

void* csWorkerThread(void* arg) {

    CSWorkerArgs* args =
        static_cast<CSWorkerArgs*>(arg);

    SharedCSState* s = args->state;

    int wid = args->worker_id;


    // Deadlock demonstration mode.

    if (s->deadlock_sim) {

        runDeadlockDemoWorker(s, wid);

        delete args;

        return nullptr;
    }


    // Normal critical section execution.

    for (
        int i = 0;
        i < s->target_increments;
        ++i
    ) {

        /* =============================================
           ENTRY SECTION
           ============================================= */

        pthread_mutex_lock(&s->meta_mutex);

        recordTimeline(
            s,
            wid,
            "ENTRY",
            "SharedCounter",
            "Requesting critical section (iter " +
            std::to_string(i + 1) + ")"
        );

        pthread_mutex_unlock(&s->meta_mutex);


        /* =============================================
           SYNCHRONIZATION
           ============================================= */

        if (s->mech == SyncMechanism::MUTEX) {

            if (pthread_mutex_lock(&s->cs_mutex) != 0) {

                Logger::log(
                    "CritSec",
                    wid,
                    "LOCK_ERROR",
                    "Unable to acquire mutex"
                );

                break;
            }

        } else if (
            s->mech == SyncMechanism::SEMAPHORE
        ) {

            if (!waitSemaphore(&s->cs_sem)) {

                Logger::log(
                    "CritSec",
                    wid,
                    "SEM_ERROR",
                    "Semaphore wait failed"
                );

                break;
            }
        }


        /* =============================================
           ENTER CRITICAL SECTION
           ============================================= */

        pthread_mutex_lock(&s->meta_mutex);

        s->active_in_cs++;

        if (
            s->active_in_cs >
            s->max_in_cs
        ) {

            s->max_in_cs =
                s->active_in_cs;
        }

        if (s->active_in_cs > 1) {

            s->violations++;

            Logger::log(
                "CritSec",
                wid,
                "CS_RACE",
                "Mutual exclusion broken: active_in_cs=" +
                std::to_string(s->active_in_cs)
            );
        }

        recordTimeline(
            s,
            wid,
            "ENTER_CS",
            "SharedCounter",
            "Inside CS (active=" +
            std::to_string(s->active_in_cs) + ")"
        );

        pthread_mutex_unlock(&s->meta_mutex);


        /* =============================================
           READ-MODIFY-WRITE

           Separate atomic load/store operations
           intentionally allow logical lost updates
           when no mutex or semaphore is used.

           Do NOT replace these with fetch_add().
           ============================================= */

        int local_val =
            s->shared_counter.load(
                std::memory_order_relaxed
            );

        if (s->mech == SyncMechanism::NONE) {

            usleep(120);

        } else {

            usleep(60);
        }

        int updated_val = local_val + 1;

        s->shared_counter.store(
            updated_val,
            std::memory_order_relaxed
        );


        /* =============================================
           EXIT SECTION
           ============================================= */

        pthread_mutex_lock(&s->meta_mutex);

        recordTimeline(
            s,
            wid,
            "EXIT_CS",
            "SharedCounter",
            "Updated counter -> " +
            std::to_string(updated_val)
        );

        s->active_in_cs--;

        pthread_mutex_unlock(&s->meta_mutex);


        /* =============================================
           RELEASE SYNCHRONIZATION RESOURCE
           ============================================= */

        if (s->mech == SyncMechanism::MUTEX) {

            pthread_mutex_unlock(&s->cs_mutex);

        } else if (
            s->mech == SyncMechanism::SEMAPHORE
        ) {

            sem_post(&s->cs_sem);
        }


        /* =============================================
           REMAINDER SECTION
           ============================================= */

        if (s->mech == SyncMechanism::NONE) {

            usleep(80);
        }
    }

    delete args;

    return nullptr;
}

} // namespace


/* =====================================================
   SYNCHRONIZATION MECHANISM NAME
   ===================================================== */

std::string CriticalSectionModule::mechanismName(
    SyncMechanism m
) {

    switch (m) {

        case SyncMechanism::MUTEX:

            return "Mutex Lock";

        case SyncMechanism::SEMAPHORE:

            return "Semaphore";

        case SyncMechanism::NONE:

            return "Unsynchronized (Race)";
    }

    return "Unknown";
}


/* =====================================================
   MAIN CRITICAL SECTION EXECUTION
   ===================================================== */

CriticalSectionResult CriticalSectionModule::run(
    const CriticalSectionConfig& config
) {

    if (
        config.num_workers <= 0 ||
        config.increments_per_worker <= 0
    ) {

        throw std::invalid_argument(
            "Invalid critical section configuration"
        );
    }

    if (
        config.simulate_deadlock &&
        config.num_workers != 2
    ) {

        throw std::invalid_argument(
            "Deadlock demonstration requires two workers"
        );
    }

    Logger::init();

    SharedCSState state;

    state.target_increments =
        config.increments_per_worker;

    state.mech = config.mechanism;

    state.deadlock_sim =
        config.simulate_deadlock;

    state.t0 = Clock::now();


    /* =============================================
       INITIALIZE SYNCHRONIZATION RESOURCES
       ============================================= */

    pthread_mutex_init(
        &state.cs_mutex,
        nullptr
    );

    sem_init(
        &state.cs_sem,
        0,
        1
    );

    pthread_mutex_init(
        &state.res_a_mutex,
        nullptr
    );

    pthread_mutex_init(
        &state.res_b_mutex,
        nullptr
    );

    pthread_mutex_init(
        &state.meta_mutex,
        nullptr
    );


    /* =============================================
       CREATE WORKER THREADS
       ============================================= */

    std::vector<pthread_t> threads;

    threads.reserve(config.num_workers);

    for (
        int i = 0;
        i < config.num_workers;
        ++i
    ) {

        CSWorkerArgs* args =
            new CSWorkerArgs{
                700 + i + 1,
                &state
            };

        pthread_t thread;

        int rc = pthread_create(
            &thread,
            nullptr,
            csWorkerThread,
            args
        );

        if (rc == 0) {

            threads.push_back(thread);

        } else {

            Logger::log(
                "CritSec",
                args->worker_id,
                "THREAD_ERROR",
                "Thread creation failed"
            );

            delete args;
        }
    }


    /* =============================================
       WAIT FOR ALL WORKERS
       ============================================= */

    for (pthread_t thread : threads) {

        pthread_join(thread, nullptr);
    }


    /* =============================================
       CALCULATE EXECUTION TIME
       ============================================= */

    auto t1 = Clock::now();

    double elapsed_ms =
        std::chrono::duration<
            double,
            std::milli
        >(t1 - state.t0).count();


    /* =============================================
       BUILD RESULT OBJECT
       ============================================= */

    CriticalSectionResult res;

    res.mechanism = config.mechanism;

    res.deadlock_mode =
        config.simulate_deadlock;

    res.expected_counter =
        config.simulate_deadlock
        ? 0
        : config.num_workers *
          config.increments_per_worker;

    res.actual_counter =
        state.shared_counter.load(
            std::memory_order_relaxed
        );

    res.lost_updates =
        res.expected_counter > res.actual_counter
        ? res.expected_counter - res.actual_counter
        : 0;

    res.max_concurrent_in_cs =
        state.max_in_cs;

    res.cs_violations =
        state.violations;

    res.deadlock_blocked_workers =
        state.blocked_deadlock_count;

    res.deadlock_confirmed =
        state.deadlock_seen;

    res.elapsed_ms = elapsed_ms;

    res.timeline = state.timeline;


    /* =============================================
       RESOURCE ALLOCATION SNAPSHOT

       When deadlock occurs, preserve the state
       at detection time for graph visualization.
       Otherwise return the final allocation state.
       ============================================= */

    if (
        state.deadlock_seen &&
        !state.deadlock_snapshot.empty()
    ) {

        res.allocations =
            state.deadlock_snapshot;

    } else {

        res.allocations.push_back(
            ResourceAllocationSnapshot{
                "Resource-A",
                state.res_a_holder,
                state.res_a_waiters
            }
        );

        res.allocations.push_back(
            ResourceAllocationSnapshot{
                "Resource-B",
                state.res_b_holder,
                state.res_b_waiters
            }
        );
    }


    /* =============================================
       DESTROY SYNCHRONIZATION RESOURCES
       ============================================= */

    pthread_mutex_destroy(
        &state.meta_mutex
    );

    pthread_mutex_destroy(
        &state.res_b_mutex
    );

    pthread_mutex_destroy(
        &state.res_a_mutex
    );

    sem_destroy(
        &state.cs_sem
    );

    pthread_mutex_destroy(
        &state.cs_mutex
    );

    return res;
}
