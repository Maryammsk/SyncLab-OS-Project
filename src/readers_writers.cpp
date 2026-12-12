
#include "readers_writers.h"
#include "logger.h"

#include <pthread.h>
#include <semaphore.h>
#include <unistd.h>
#include <atomic>
#include <vector>
#include <chrono>
#include <string>
#include <cerrno>

namespace {

/* =========================================
   SHARED RESOURCE
   ========================================= */

struct SharedResource {

    std::atomic<int> shared_value{0};

    int reader_count = 0;

    int active_readers = 0;
    int active_writers = 0;
    int max_readers_seen = 0;

    bool use_sync = true;

    pthread_mutex_t read_count_mutex;
    pthread_mutex_t stats_mutex;

    sem_t resource_sem;

    int completed_reads = 0;
    int completed_writes = 0;

    int rw_violations = 0;
    int ww_violations = 0;
};


/* =========================================
   THREAD ARGUMENTS
   ========================================= */

struct RWWorkerArgs {

    int id;
    int iterations;

    SharedResource* res;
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
   SAFETY CHECK

   Caller must hold stats_mutex.
   ========================================= */

void recordSafetyCheck(
    SharedResource* res,
    int thread_id,
    const std::string& role
) {

    if (
        res->active_writers > 0 &&
        res->active_readers > 0
    ) {

        res->rw_violations++;

        Logger::log(
            "ReadWrite",
            thread_id,
            "RW_RACE",
            role +
            " active while readers=" +
            std::to_string(res->active_readers) +
            ", writers=" +
            std::to_string(res->active_writers)
        );
    }

    if (res->active_writers > 1) {

        res->ww_violations++;

        Logger::log(
            "ReadWrite",
            thread_id,
            "WW_RACE",
            "Multiple writers active (" +
            std::to_string(res->active_writers) +
            ")"
        );
    }
}


/* =========================================
   READER THREAD
   ========================================= */

void* readerThread(void* arg) {

    RWWorkerArgs* args =
        static_cast<RWWorkerArgs*>(arg);

    SharedResource* res = args->res;

    for (int i = 0; i < args->iterations; ++i) {

        Logger::log(
            "ReadWrite",
            args->id,
            "READ_REQUEST",
            "Requesting shared resource"
        );


        /* =================================
           SYNCHRONIZED READER ENTRY
           ================================= */

        if (res->use_sync) {

            pthread_mutex_lock(
                &res->read_count_mutex
            );

            res->reader_count++;

            // First reader blocks writers.

            if (res->reader_count == 1) {

                if (!waitSemaphore(
                        &res->resource_sem
                    )) {

                    res->reader_count--;

                    pthread_mutex_unlock(
                        &res->read_count_mutex
                    );

                    break;
                }
            }

            pthread_mutex_unlock(
                &res->read_count_mutex
            );
        }


        /* =================================
           REGISTER ACTIVE READER
           ================================= */

        pthread_mutex_lock(&res->stats_mutex);

        res->active_readers++;

        if (
            res->active_readers >
            res->max_readers_seen
        ) {

            res->max_readers_seen =
                res->active_readers;
        }

        Logger::log(
            "ReadWrite",
            args->id,
            "READ_START",
            "Active readers=" +
            std::to_string(res->active_readers) +
            " | active writers=" +
            std::to_string(res->active_writers)
        );

        recordSafetyCheck(
            res,
            args->id,
            res->use_sync ? "READER" : "UNSYNC_R"
        );

        pthread_mutex_unlock(&res->stats_mutex);


        /* =================================
           READ SHARED RESOURCE
           ================================= */

        if (!res->use_sync) {

            usleep(3000);
        }

        int val = res->shared_value.load();

        usleep(3000);


        /* =================================
           COMPLETE READING
           ================================= */

        pthread_mutex_lock(&res->stats_mutex);

        res->completed_reads++;

        Logger::log(
            "ReadWrite",
            args->id,
            res->use_sync
                ? "READ_DONE"
                : "UNSYNC_READ",
            "Read value=" +
            std::to_string(val) +
            " | active_readers=" +
            std::to_string(res->active_readers)
        );

        res->active_readers--;

        pthread_mutex_unlock(&res->stats_mutex);


        /* =================================
           SYNCHRONIZED READER EXIT
           ================================= */

        if (res->use_sync) {

            pthread_mutex_lock(
                &res->read_count_mutex
            );

            res->reader_count--;

            // Last reader allows writers.

            if (res->reader_count == 0) {

                sem_post(&res->resource_sem);
            }

            pthread_mutex_unlock(
                &res->read_count_mutex
            );
        }

        usleep(1500);
    }

    delete args;

    return nullptr;
}


/* =========================================
   WRITER THREAD
   ========================================= */

void* writerThread(void* arg) {

    RWWorkerArgs* args =
        static_cast<RWWorkerArgs*>(arg);

    SharedResource* res = args->res;

    for (int i = 0; i < args->iterations; ++i) {

        Logger::log(
            "ReadWrite",
            args->id,
            "WRITE_REQUEST",
            "Requesting exclusive resource access"
        );


        /* =================================
           SYNCHRONIZED WRITER ENTRY
           ================================= */

        if (res->use_sync) {

            if (!waitSemaphore(
                    &res->resource_sem
                )) {

                break;
            }
        }


        /* =================================
           REGISTER ACTIVE WRITER
           ================================= */

        pthread_mutex_lock(&res->stats_mutex);

        res->active_writers++;

        Logger::log(
            "ReadWrite",
            args->id,
            "WRITE_START",
            "Active writers=" +
            std::to_string(res->active_writers) +
            " | active readers=" +
            std::to_string(res->active_readers)
        );

        recordSafetyCheck(
            res,
            args->id,
            res->use_sync ? "WRITER" : "UNSYNC_W"
        );

        pthread_mutex_unlock(&res->stats_mutex);


        /* =================================
           WRITE SHARED RESOURCE
           ================================= */

        if (!res->use_sync) {

            usleep(3000);
        }

        int written = args->id * 100 + i;

        res->shared_value.store(written);

        usleep(4000);


        /* =================================
           COMPLETE WRITING
           ================================= */

        pthread_mutex_lock(&res->stats_mutex);

        res->completed_writes++;

        Logger::log(
            "ReadWrite",
            args->id,
            res->use_sync
                ? "WRITE_DONE"
                : "UNSYNC_WRITE",
            "Wrote value=" +
            std::to_string(written)
        );

        res->active_writers--;

        pthread_mutex_unlock(&res->stats_mutex);


        /* =================================
           RELEASE EXCLUSIVE ACCESS
           ================================= */

        if (res->use_sync) {

            sem_post(&res->resource_sem);
        }

        usleep(2000);
    }

    delete args;

    return nullptr;
}

} // namespace


/* =========================================
   MAIN READERS-WRITERS EXECUTION
   ========================================= */

ReadersWritersResult ReadersWritersModule::run(
    const ReadersWritersConfig& config
) {

    Logger::init();

    ReadersWritersResult out{};

    out.use_synchronization =
        config.use_synchronization;

    if (
        config.num_readers < 0 ||
        config.num_writers < 0 ||
        config.reads_per_reader < 0 ||
        config.writes_per_writer < 0
    ) {

        return out;
    }

    SharedResource res;

    res.use_sync =
        config.use_synchronization;


    /* =====================================
       INITIALIZE SYNCHRONIZATION RESOURCES
       ===================================== */

    pthread_mutex_init(
        &res.read_count_mutex,
        nullptr
    );

    pthread_mutex_init(
        &res.stats_mutex,
        nullptr
    );

    sem_init(
        &res.resource_sem,
        0,
        1
    );


    /* =====================================
       THREAD CONTAINERS
       ===================================== */

    std::vector<pthread_t> r_threads;
    std::vector<pthread_t> w_threads;

    r_threads.reserve(config.num_readers);
    w_threads.reserve(config.num_writers);

    auto start_time =
        std::chrono::steady_clock::now();


    /* =====================================
       CREATE READER THREADS
       ===================================== */

    for (int r = 0; r < config.num_readers; ++r) {

        RWWorkerArgs* args = new RWWorkerArgs{
            201 + r,
            config.reads_per_reader,
            &res
        };

        pthread_t thread;

        int rc = pthread_create(
            &thread,
            nullptr,
            readerThread,
            args
        );

        if (rc == 0) {

            r_threads.push_back(thread);

        } else {

            Logger::log(
                "ReadWrite",
                args->id,
                "THREAD_ERROR",
                "Reader creation failed"
            );

            delete args;
        }
    }


    /* =====================================
       CREATE WRITER THREADS
       ===================================== */

    for (int w = 0; w < config.num_writers; ++w) {

        RWWorkerArgs* args = new RWWorkerArgs{
            301 + w,
            config.writes_per_writer,
            &res
        };

        pthread_t thread;

        int rc = pthread_create(
            &thread,
            nullptr,
            writerThread,
            args
        );

        if (rc == 0) {

            w_threads.push_back(thread);

        } else {

            Logger::log(
                "ReadWrite",
                args->id,
                "THREAD_ERROR",
                "Writer creation failed"
            );

            delete args;
        }
    }


    /* =====================================
       WAIT FOR THREAD COMPLETION
       ===================================== */

    for (pthread_t thread : r_threads) {

        pthread_join(thread, nullptr);
    }

    for (pthread_t thread : w_threads) {

        pthread_join(thread, nullptr);
    }


    /* =====================================
       EXECUTION TIME
       ===================================== */

    auto end_time =
        std::chrono::steady_clock::now();

    double elapsed_ms =
        std::chrono::duration<double, std::milli>(
            end_time - start_time
        ).count();


    /* =====================================
       BUILD RESULT
       ===================================== */

    out.expected_reads =
        config.num_readers *
        config.reads_per_reader;

    out.expected_writes =
        config.num_writers *
        config.writes_per_writer;

    out.completed_reads =
        res.completed_reads;

    out.completed_writes =
        res.completed_writes;

    out.concurrent_read_write_violations =
        res.rw_violations;

    out.concurrent_write_violations =
        res.ww_violations;

    out.max_active_readers =
        res.max_readers_seen;

    out.elapsed_ms = elapsed_ms;


    /* =====================================
       DESTROY SYNCHRONIZATION RESOURCES
       ===================================== */

    sem_destroy(&res.resource_sem);

    pthread_mutex_destroy(&res.stats_mutex);

    pthread_mutex_destroy(
        &res.read_count_mutex
    );

    return out;
}
