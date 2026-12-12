
#include "producer_consumer.h"
#include "logger.h"

#include <pthread.h>
#include <semaphore.h>
#include <unistd.h>
#include <atomic>
#include <memory>
#include <vector>
#include <chrono>
#include <string>
#include <cerrno>

namespace {

struct SharedBuffer {
    std::unique_ptr<std::atomic<int>[]> slots;

    int capacity = 0;

    std::atomic<int> in_idx{0};
    std::atomic<int> out_idx{0};
    std::atomic<int> current_count{0};

    bool use_sync = true;

    pthread_mutex_t buffer_mutex;
    sem_t empty_sem;
    sem_t full_sem;

    std::atomic<int> produced_total{0};
    std::atomic<int> consumed_total{0};

    std::atomic<int> overflow_count{0};
    std::atomic<int> underflow_count{0};
    std::atomic<int> mismatch_count{0};
};

struct WorkerArgs {
    int id;
    int items_to_process;
    SharedBuffer* buf;
};

bool waitSemaphore(sem_t* semaphore) {
    int rc;

    do {
        rc = sem_wait(semaphore);
    } while (rc == -1 && errno == EINTR);

    return rc == 0;
}

void* producerThread(void* arg) {

    WorkerArgs* args = static_cast<WorkerArgs*>(arg);
    SharedBuffer* buf = args->buf;

    for (int i = 0; i < args->items_to_process; ++i) {

        int item = args->id * 100 + i;

        if (buf->use_sync) {

            if (!waitSemaphore(&buf->empty_sem)) {
                break;
            }

            pthread_mutex_lock(&buf->buffer_mutex);

            int idx = buf->in_idx.load();

            buf->slots[idx].store(item);

            buf->in_idx.store(
                (idx + 1) % buf->capacity
            );

            int count = ++buf->current_count;

            ++buf->produced_total;

            Logger::log(
                "ProdCons",
                args->id,
                "PRODUCED",
                "Item " + std::to_string(item) +
                " at slot " + std::to_string(idx) +
                " | count=" + std::to_string(count) +
                "/" + std::to_string(buf->capacity)
            );

            pthread_mutex_unlock(&buf->buffer_mutex);

            sem_post(&buf->full_sem);

            usleep(1500);

        } else {

            // Individual accesses are atomic.
            // The complete operation is deliberately
            // not protected by a mutex.

            int snapshot_count =
                buf->current_count.load();

            int idx = buf->in_idx.load();

            if (snapshot_count >= buf->capacity) {

                ++buf->overflow_count;

                Logger::log(
                    "ProdCons",
                    args->id,
                    "OVERFLOW",
                    "Buffer full while producing item " +
                    std::to_string(item)
                );
            }

            // Allow another thread to access
            // the same index before writing.

            usleep(3000);

            int previous =
                buf->slots[idx].exchange(item);

            if (previous != -1) {

                ++buf->mismatch_count;

                Logger::log(
                    "ProdCons",
                    args->id,
                    "OVERWRITE",
                    "Item " + std::to_string(previous) +
                    " overwritten by item " +
                    std::to_string(item) +
                    " at slot " + std::to_string(idx)
                );
            }

            buf->in_idx.store(
                (idx + 1) % buf->capacity
            );

            int count = snapshot_count + 1;

            buf->current_count.store(count);

            ++buf->produced_total;

            if (count > buf->capacity || count < 0) {
                ++buf->mismatch_count;
            }

            Logger::log(
                "ProdCons",
                args->id,
                "UNSYNC_PUT",
                "Item " + std::to_string(item) +
                " at slot " + std::to_string(idx) +
                " | count=" + std::to_string(count)
            );

            usleep(1000);
        }
    }

    delete args;

    return nullptr;
}

void* consumerThread(void* arg) {

    WorkerArgs* args = static_cast<WorkerArgs*>(arg);
    SharedBuffer* buf = args->buf;

    for (int i = 0; i < args->items_to_process; ++i) {

        if (buf->use_sync) {

            if (!waitSemaphore(&buf->full_sem)) {
                break;
            }

            pthread_mutex_lock(&buf->buffer_mutex);

            int idx = buf->out_idx.load();

            int item = buf->slots[idx].load();

            buf->slots[idx].store(-1);

            buf->out_idx.store(
                (idx + 1) % buf->capacity
            );

            int count = --buf->current_count;

            ++buf->consumed_total;

            if (item == -1) {
                ++buf->mismatch_count;
            }

            Logger::log(
                "ProdCons",
                args->id,
                "CONSUMED",
                "Item " + std::to_string(item) +
                " from slot " + std::to_string(idx) +
                " | count=" + std::to_string(count) +
                "/" + std::to_string(buf->capacity)
            );

            pthread_mutex_unlock(&buf->buffer_mutex);

            sem_post(&buf->empty_sem);

            usleep(2000);

        } else {

            int snapshot_count =
                buf->current_count.load();

            int idx = buf->out_idx.load();

            if (snapshot_count <= 0) {

                ++buf->underflow_count;

                Logger::log(
                    "ProdCons",
                    args->id,
                    "UNDERFLOW",
                    "Buffer empty during consumption"
                );
            }

            usleep(3000);

            int item = buf->slots[idx].exchange(-1);

            if (item == -1) {

                ++buf->mismatch_count;

                Logger::log(
                    "ProdCons",
                    args->id,
                    "INVALID_READ",
                    "Attempted to consume empty slot " +
                    std::to_string(idx)
                );
            } else {
                ++buf->consumed_total;
            }

            buf->out_idx.store(
                (idx + 1) % buf->capacity
            );

            int count = snapshot_count - 1;

            buf->current_count.store(count);

            if (count < 0 || count > buf->capacity) {
                ++buf->mismatch_count;
            }

            Logger::log(
                "ProdCons",
                args->id,
                "UNSYNC_GET",
                "Item " + std::to_string(item) +
                " from slot " + std::to_string(idx) +
                " | count=" + std::to_string(count)
            );

            usleep(1200);
        }
    }

    delete args;

    return nullptr;
}

} // namespace

ProducerConsumerResult ProducerConsumerModule::run(
    const ProducerConsumerConfig& config
) {

    Logger::init();

    ProducerConsumerResult result{};

    result.use_synchronization =
        config.use_synchronization;

    if (config.buffer_size <= 0 ||
        config.num_producers <= 0 ||
        config.num_consumers <= 0 ||
        config.items_per_producer < 0) {

        return result;
    }

    SharedBuffer buf;

    buf.capacity = config.buffer_size;

    buf.use_sync = config.use_synchronization;

    buf.slots =
        std::make_unique<std::atomic<int>[]>(
            config.buffer_size
        );

    for (int i = 0; i < config.buffer_size; ++i) {
        buf.slots[i].store(-1);
    }

    pthread_mutex_init(&buf.buffer_mutex, nullptr);

    sem_init(
        &buf.empty_sem,
        0,
        static_cast<unsigned int>(config.buffer_size)
    );

    sem_init(&buf.full_sem, 0, 0);

    int total_items =
        config.num_producers *
        config.items_per_producer;

    int base_consume =
        total_items / config.num_consumers;

    int remainder_consume =
        total_items % config.num_consumers;

    std::vector<pthread_t> prod_threads(
        config.num_producers
    );

    std::vector<pthread_t> cons_threads(
        config.num_consumers
    );

    auto start_time =
        std::chrono::steady_clock::now();

    for (int p = 0; p < config.num_producers; ++p) {

        WorkerArgs* args = new WorkerArgs{
            p + 1,
            config.items_per_producer,
            &buf
        };

        pthread_create(
            &prod_threads[p],
            nullptr,
            producerThread,
            args
        );
    }

    for (int c = 0; c < config.num_consumers; ++c) {

        int share =
            base_consume +
            (c < remainder_consume ? 1 : 0);

        WorkerArgs* args = new WorkerArgs{
            101 + c,
            share,
            &buf
        };

        pthread_create(
            &cons_threads[c],
            nullptr,
            consumerThread,
            args
        );
    }

    for (int p = 0; p < config.num_producers; ++p) {
        pthread_join(prod_threads[p], nullptr);
    }

    for (int c = 0; c < config.num_consumers; ++c) {
        pthread_join(cons_threads[c], nullptr);
    }

    auto end_time =
        std::chrono::steady_clock::now();

    double elapsed_ms =
        std::chrono::duration<double, std::milli>(
            end_time - start_time
        ).count();

    result.expected_items = total_items;

    result.produced_count =
        buf.produced_total.load();

    result.consumed_count =
        buf.consumed_total.load();

    result.overflow_events =
        buf.overflow_count.load();

    result.underflow_events =
        buf.underflow_count.load();

    result.data_mismatch_events =
        buf.mismatch_count.load();

    result.elapsed_ms = elapsed_ms;

    sem_destroy(&buf.empty_sem);

    sem_destroy(&buf.full_sem);

    pthread_mutex_destroy(&buf.buffer_mutex);

    return result;
}
