
#include "dining_philosophers.h"
#include "logger.h"

#include <pthread.h>
#include <semaphore.h>
#include <unistd.h>

#include <vector>
#include <chrono>
#include <string>
#include <ctime>
#include <cerrno>

namespace {

/* =========================================
   SHARED DINING TABLE
   ========================================= */

struct DiningTable {

    int n = 5;
    int meals_target = 3;

    bool use_sync = true;

    std::vector<pthread_mutex_t> forks;

    sem_t room_sem;

    pthread_mutex_t stats_mutex;

    // Owner of each fork.
    // -1 means the fork is available.

    std::vector<int> fork_owner;

    // Fork requested by each philosopher.
    // -1 means not waiting.

    std::vector<int> waiting_for;

    int completed_meals = 0;

    int deadlock_wait_cycles = 0;

    bool deadlock_flag = false;
};


/* =========================================
   THREAD ARGUMENTS
   ========================================= */

struct PhilArgs {

    int index;

    int thread_id;

    DiningTable* table;
};


/* =========================================
   SEMAPHORE WAIT
   ========================================= */

bool waitSemaphore(sem_t* semaphore) {

    int rc;

    do {

        rc = sem_wait(semaphore);

    } while (rc == -1 && errno == EINTR);

    return rc == 0;
}


/* =========================================
   TIMEOUT HELPER
   ========================================= */

void addMsToTimespec(
    struct timespec* ts,
    long add_ms
) {

    clock_gettime(CLOCK_REALTIME, ts);

    ts->tv_sec += add_ms / 1000;

    ts->tv_nsec +=
        (add_ms % 1000) * 1000000L;

    if (ts->tv_nsec >= 1000000000L) {

        ts->tv_sec += 1;

        ts->tv_nsec -= 1000000000L;
    }
}


/* =========================================
   WAIT-FOR GRAPH CYCLE DETECTION

   Caller must hold stats_mutex.
   ========================================= */

std::vector<int> detectCycle(DiningTable* t) {

    for (int start = 0; start < t->n; ++start) {

        std::vector<int> visited(t->n, -1);

        std::vector<int> path;

        int current = start;

        while (current >= 0 && current < t->n) {

            if (visited[current] != -1) {

                std::vector<int> cycle(
                    path.begin() + visited[current],
                    path.end()
                );

                cycle.push_back(current);

                return cycle;
            }

            visited[current] =
                static_cast<int>(path.size());

            path.push_back(current);

            int fork = t->waiting_for[current];

            if (fork < 0 || fork >= t->n) {

                break;
            }

            current = t->fork_owner[fork];
        }
    }

    return {};
}


/* =========================================
   CHECK AND REPORT DEADLOCK

   Caller must hold stats_mutex.
   ========================================= */

void checkDeadlock(
    DiningTable* t,
    int thread_id
) {

    std::vector<int> cycle = detectCycle(t);

    if (cycle.empty()) {

        return;
    }

    if (!t->deadlock_flag) {

        t->deadlock_flag = true;

        std::string description;

        for (size_t i = 0; i < cycle.size(); ++i) {

            if (i > 0) {

                description += " -> ";
            }

            description +=
                "P" + std::to_string(cycle[i]);
        }

        Logger::log(
            "DiningPhil",
            thread_id,
            "DEADLOCK_DETECTED",
            "Confirmed circular wait: " +
            description
        );
    }
}


/* =========================================
   ACQUIRE CHOPSTICK
   ========================================= */

bool acquireFork(
    DiningTable* t,
    int philosopher,
    int thread_id,
    int fork,
    bool timed
) {

    pthread_mutex_lock(&t->stats_mutex);

    t->waiting_for[philosopher] = fork;

    Logger::log(
        "DiningPhil",
        thread_id,
        "WAIT_FORK",
        "Philosopher " +
        std::to_string(philosopher) +
        " requesting fork " +
        std::to_string(fork)
    );

    if (!t->use_sync) {

        checkDeadlock(t, thread_id);
    }

    pthread_mutex_unlock(&t->stats_mutex);


    int rc;

    if (timed) {

        struct timespec deadline;

        addMsToTimespec(&deadline, 100);

        rc = pthread_mutex_timedlock(
            &t->forks[fork],
            &deadline
        );

    } else {

        rc = pthread_mutex_lock(
            &t->forks[fork]
        );
    }


    pthread_mutex_lock(&t->stats_mutex);

    t->waiting_for[philosopher] = -1;

    if (rc == 0) {

        t->fork_owner[fork] = philosopher;

        Logger::log(
            "DiningPhil",
            thread_id,
            "ACQUIRE_FORK",
            "Philosopher " +
            std::to_string(philosopher) +
            " acquired fork " +
            std::to_string(fork)
        );

    } else if (rc == ETIMEDOUT) {

        t->deadlock_wait_cycles++;

        Logger::log(
            "DiningPhil",
            thread_id,
            "FORK_TIMEOUT",
            "Philosopher " +
            std::to_string(philosopher) +
            " timed out waiting for fork " +
            std::to_string(fork)
        );

    } else {

        Logger::log(
            "DiningPhil",
            thread_id,
            "LOCK_ERROR",
            "Fork lock error: " +
            std::to_string(rc)
        );
    }

    pthread_mutex_unlock(&t->stats_mutex);

    return rc == 0;
}


/* =========================================
   RELEASE CHOPSTICK
   ========================================= */

void releaseFork(
    DiningTable* t,
    int philosopher,
    int thread_id,
    int fork
) {

    pthread_mutex_lock(&t->stats_mutex);

    t->fork_owner[fork] = -1;

    pthread_mutex_unlock(&t->forks[fork]);

    Logger::log(
        "DiningPhil",
        thread_id,
        "RELEASE_FORK",
        "Philosopher " +
        std::to_string(philosopher) +
        " released fork " +
        std::to_string(fork)
    );

    pthread_mutex_unlock(&t->stats_mutex);
}


/* =========================================
   PHILOSOPHER THREAD
   ========================================= */

void* philosopherThread(void* arg) {

    PhilArgs* args =
        static_cast<PhilArgs*>(arg);

    DiningTable* t = args->table;

    int id = args->index;

    int tid = args->thread_id;

    int left = id;

    int right = (id + 1) % t->n;


    for (int m = 0; m < t->meals_target; ++m) {

        /* =================================
           THINKING STATE
           ================================= */

        Logger::log(
            "DiningPhil",
            tid,
            "THINKING",
            "Philosopher " +
            std::to_string(id) +
            " thinking before meal " +
            std::to_string(m + 1)
        );

        usleep(2000);


        /* =================================
           HUNGRY STATE
           ================================= */

        Logger::log(
            "DiningPhil",
            tid,
            "HUNGRY",
            "Philosopher " +
            std::to_string(id) +
            " is hungry"
        );


        /* =================================
           ROOM SEMAPHORE
           ================================= */

        if (t->use_sync) {

            if (!waitSemaphore(&t->room_sem)) {

                break;
            }

            Logger::log(
                "DiningPhil",
                tid,
                "ROOM_ENTER",
                "Philosopher " +
                std::to_string(id) +
                " entered dining room"
            );
        }


        /* =================================
           CHOPSTICK ACQUISITION ORDER
           ================================= */

        int first = left;
        int second = right;

        // Alternate acquisition order
        // in synchronized mode.

        if (t->use_sync && id % 2 != 0) {

            first = right;

            second = left;
        }


        /* =================================
           ACQUIRE FIRST CHOPSTICK
           ================================= */

        bool first_acquired = acquireFork(
            t,
            id,
            tid,
            first,
            false
        );

        if (!first_acquired) {

            if (t->use_sync) {

                sem_post(&t->room_sem);
            }

            continue;
        }


        // Increase contention in unsafe mode
        // so circular wait can be demonstrated.

        if (t->use_sync) {

            usleep(1000);

        } else {

            usleep(10000);
        }


        /* =================================
           ACQUIRE SECOND CHOPSTICK
           ================================= */

        bool second_acquired = acquireFork(
            t,
            id,
            tid,
            second,
            !t->use_sync
        );


        /* =================================
           EATING STATE
           ================================= */

        if (second_acquired) {

            Logger::log(
                "DiningPhil",
                tid,
                "EATING",
                "Philosopher " +
                std::to_string(id) +
                " eating meal " +
                std::to_string(m + 1)
            );

            usleep(3000);


            pthread_mutex_lock(
                &t->stats_mutex
            );

            t->completed_meals++;

            int total = t->completed_meals;

            Logger::log(
                "DiningPhil",
                tid,
                "MEAL_DONE",
                "Philosopher " +
                std::to_string(id) +
                " completed meal " +
                std::to_string(m + 1) +
                " | total meals=" +
                std::to_string(total)
            );

            pthread_mutex_unlock(
                &t->stats_mutex
            );


            releaseFork(
                t,
                id,
                tid,
                second
            );

        } else {

            /* =============================
               TIMEOUT RECOVERY
               ============================= */

            Logger::log(
                "DiningPhil",
                tid,
                "RECOVERY",
                "Philosopher " +
                std::to_string(id) +
                " abandoning meal attempt "
                "and releasing held fork"
            );
        }


        /* =================================
           RELEASE FIRST CHOPSTICK
           ================================= */

        releaseFork(
            t,
            id,
            tid,
            first
        );


        /* =================================
           LEAVE DINING ROOM
           ================================= */

        if (t->use_sync) {

            sem_post(&t->room_sem);

            Logger::log(
                "DiningPhil",
                tid,
                "ROOM_EXIT",
                "Philosopher " +
                std::to_string(id) +
                " left dining room"
            );
        }

        usleep(1500);
    }


    Logger::log(
        "DiningPhil",
        tid,
        "FINISHED",
        "Philosopher " +
        std::to_string(id) +
        " finished all meal attempts"
    );

    delete args;

    return nullptr;
}

} // namespace


/* =========================================
   MAIN DINING PHILOSOPHERS EXECUTION
   ========================================= */

DiningPhilosophersResult
DiningPhilosophersModule::run(
    const DiningPhilosophersConfig& config
) {

    Logger::init();

    DiningPhilosophersResult res{};

    res.use_synchronization =
        config.use_synchronization;


    /* =====================================
       CONFIGURATION VALIDATION
       ===================================== */

    if (
        config.num_philosophers < 2 ||
        config.meals_per_philosopher < 0
    ) {

        return res;
    }


    DiningTable table;

    table.n = config.num_philosophers;

    table.meals_target =
        config.meals_per_philosopher;

    table.use_sync =
        config.use_synchronization;


    /* =====================================
       INITIALIZE CHOPSTICKS
       ===================================== */

    table.forks.resize(table.n);

    table.fork_owner.assign(table.n, -1);

    table.waiting_for.assign(table.n, -1);

    for (int i = 0; i < table.n; ++i) {

        pthread_mutex_init(
            &table.forks[i],
            nullptr
        );
    }


    /* =====================================
       INITIALIZE ROOM SEMAPHORE
       ===================================== */

    sem_init(
        &table.room_sem,
        0,
        static_cast<unsigned int>(
            table.n - 1
        )
    );

    pthread_mutex_init(
        &table.stats_mutex,
        nullptr
    );


    /* =====================================
       CREATE PHILOSOPHER THREADS
       ===================================== */

    std::vector<pthread_t> threads;

    threads.reserve(table.n);

    auto start_time =
        std::chrono::steady_clock::now();

    for (int i = 0; i < table.n; ++i) {

        PhilArgs* args = new PhilArgs{
            i,
            401 + i,
            &table
        };

        pthread_t thread;

        int rc = pthread_create(
            &thread,
            nullptr,
            philosopherThread,
            args
        );

        if (rc == 0) {

            threads.push_back(thread);

        } else {

            Logger::log(
                "DiningPhil",
                args->thread_id,
                "THREAD_ERROR",
                "Philosopher creation failed"
            );

            delete args;
        }
    }


    /* =====================================
       WAIT FOR ALL PHILOSOPHERS
       ===================================== */

    for (pthread_t thread : threads) {

        pthread_join(thread, nullptr);
    }


    /* =====================================
       CALCULATE EXECUTION TIME
       ===================================== */

    auto end_time =
        std::chrono::steady_clock::now();

    double elapsed_ms =
        std::chrono::duration<double, std::milli>(
            end_time - start_time
        ).count();


    /* =====================================
       BUILD RESULT OBJECT
       ===================================== */

    res.expected_meals =
        table.n * table.meals_target;

    res.completed_meals =
        table.completed_meals;

    res.deadlock_detected =
        table.deadlock_flag;

    res.deadlock_wait_cycles =
        table.deadlock_wait_cycles;

    res.elapsed_ms = elapsed_ms;


    /* =====================================
       DESTROY SYNCHRONIZATION RESOURCES
       ===================================== */

    pthread_mutex_destroy(
        &table.stats_mutex
    );

    sem_destroy(&table.room_sem);

    for (int i = 0; i < table.n; ++i) {

        pthread_mutex_destroy(
            &table.forks[i]
        );
    }

    return res;
}
