#include "logger.h"
#include "producer_consumer.h"
#include "readers_writers.h"
#include "dining_philosophers.h"
#include "critical_section.h"
#include <iostream>
#include <iomanip>
#include <algorithm>
#include <string>

namespace {

void printPCResultSummary(const ProducerConsumerResult& r) {
    std::cout << "\n=== Producer-Consumer Summary ("
              << (r.use_synchronization ? "SYNCHRONIZED" : "UNSYNCHRONIZED") << ") ===\n";
    std::cout << "Expected Items      : " << r.expected_items << "\n";
    std::cout << "Produced Count      : " << r.produced_count << "\n";
    std::cout << "Consumed Count      : " << r.consumed_count << "\n";
    std::cout << "Overflow Events     : " << r.overflow_events << "\n";
    std::cout << "Underflow Events    : " << r.underflow_events << "\n";
    std::cout << "Data Mismatch Events: " << r.data_mismatch_events << "\n";
    std::cout << "Elapsed Time (ms)   : " << std::fixed << std::setprecision(3) << r.elapsed_ms << "\n";
}

void runProducerConsumerDemo(bool use_sync) {
    ProducerConsumerConfig cfg;
    cfg.num_producers = 2;
    cfg.num_consumers = 2;
    cfg.items_per_producer = 5;
    cfg.buffer_size = 4;
    cfg.use_synchronization = use_sync;

    ProducerConsumerResult res = ProducerConsumerModule::run(cfg);
    printPCResultSummary(res);
}

void runPCComparison() {
    ProducerConsumerConfig base_cfg;
    base_cfg.num_producers = 3;
    base_cfg.num_consumers = 3;
    base_cfg.items_per_producer = 6;
    base_cfg.buffer_size = 4;

    ProducerConsumerConfig sync_cfg = base_cfg;
    sync_cfg.use_synchronization = true;
    ProducerConsumerResult sync_res = ProducerConsumerModule::run(sync_cfg);

    ProducerConsumerConfig unsync_cfg = base_cfg;
    unsync_cfg.use_synchronization = false;
    ProducerConsumerResult unsync_res = ProducerConsumerModule::run(unsync_cfg);

    std::cout << "\n================ COMPARATIVE ANALYSIS (PRODUCER-CONSUMER) ================\n";
    std::cout << std::left << std::setw(24) << "Metric"
              << std::setw(18) << "Synchronized"
              << std::setw(18) << "Unsynchronized" << "\n";
    std::cout << "--------------------------------------------------------------------------\n";
    std::cout << std::setw(24) << "Expected Items" << std::setw(18) << sync_res.expected_items << std::setw(18) << unsync_res.expected_items << "\n";
    std::cout << std::setw(24) << "Produced Count" << std::setw(18) << sync_res.produced_count << std::setw(18) << unsync_res.produced_count << "\n";
    std::cout << std::setw(24) << "Consumed Count" << std::setw(18) << sync_res.consumed_count << std::setw(18) << unsync_res.consumed_count << "\n";
    std::cout << std::setw(24) << "Overflow Events" << std::setw(18) << sync_res.overflow_events << std::setw(18) << unsync_res.overflow_events << "\n";
    std::cout << std::setw(24) << "Underflow Events" << std::setw(18) << sync_res.underflow_events << std::setw(18) << unsync_res.underflow_events << "\n";
    std::cout << std::setw(24) << "Data Mismatch Events" << std::setw(18) << sync_res.data_mismatch_events << std::setw(18) << unsync_res.data_mismatch_events << "\n";
    std::cout << std::setw(24) << "Elapsed Time (ms)"
              << std::setw(18) << std::fixed << std::setprecision(3) << sync_res.elapsed_ms
              << std::setw(18) << std::fixed << std::setprecision(3) << unsync_res.elapsed_ms << "\n";
    std::cout << "==========================================================================\n";
}

void printRWResultSummary(const ReadersWritersResult& r) {
    std::cout << "\n=== Readers-Writers Summary ("
              << (r.use_synchronization ? "SYNCHRONIZED" : "UNSYNCHRONIZED") << ") ===\n";
    std::cout << "Expected Reads      : " << r.expected_reads << "\n";
    std::cout << "Completed Reads     : " << r.completed_reads << "\n";
    std::cout << "Expected Writes     : " << r.expected_writes << "\n";
    std::cout << "Completed Writes    : " << r.completed_writes << "\n";
    std::cout << "Max Active Readers  : " << r.max_active_readers << "\n";
    std::cout << "R/W Violations      : " << r.concurrent_read_write_violations << "\n";
    std::cout << "W/W Violations      : " << r.concurrent_write_violations << "\n";
    std::cout << "Elapsed Time (ms)   : " << std::fixed << std::setprecision(3) << r.elapsed_ms << "\n";
}

void runReadersWritersDemo(bool use_sync) {
    ReadersWritersConfig cfg;
    cfg.num_readers = 3;
    cfg.num_writers = 2;
    cfg.reads_per_reader = 4;
    cfg.writes_per_writer = 3;
    cfg.use_synchronization = use_sync;

    ReadersWritersResult res = ReadersWritersModule::run(cfg);
    printRWResultSummary(res);
}

void runRWComparison() {
    ReadersWritersConfig base_cfg;
    base_cfg.num_readers = 4;
    base_cfg.num_writers = 3;
    base_cfg.reads_per_reader = 5;
    base_cfg.writes_per_writer = 4;

    ReadersWritersConfig sync_cfg = base_cfg;
    sync_cfg.use_synchronization = true;
    ReadersWritersResult sync_res = ReadersWritersModule::run(sync_cfg);

    ReadersWritersConfig unsync_cfg = base_cfg;
    unsync_cfg.use_synchronization = false;
    ReadersWritersResult unsync_res = ReadersWritersModule::run(unsync_cfg);

    std::cout << "\n================= COMPARATIVE ANALYSIS (READERS-WRITERS) =================\n";
    std::cout << std::left << std::setw(26) << "Metric"
              << std::setw(18) << "Synchronized"
              << std::setw(18) << "Unsynchronized" << "\n";
    std::cout << "--------------------------------------------------------------------------\n";
    std::cout << std::setw(26) << "Completed Reads" << std::setw(18) << sync_res.completed_reads << std::setw(18) << unsync_res.completed_reads << "\n";
    std::cout << std::setw(26) << "Completed Writes" << std::setw(18) << sync_res.completed_writes << std::setw(18) << unsync_res.completed_writes << "\n";
    std::cout << std::setw(26) << "Max Active Readers" << std::setw(18) << sync_res.max_active_readers << std::setw(18) << unsync_res.max_active_readers << "\n";
    std::cout << std::setw(26) << "R/W Violations" << std::setw(18) << sync_res.concurrent_read_write_violations << std::setw(18) << unsync_res.concurrent_read_write_violations << "\n";
    std::cout << std::setw(26) << "W/W Violations" << std::setw(18) << sync_res.concurrent_write_violations << std::setw(18) << unsync_res.concurrent_write_violations << "\n";
    std::cout << std::setw(26) << "Elapsed Time (ms)"
              << std::setw(18) << std::fixed << std::setprecision(3) << sync_res.elapsed_ms
              << std::setw(18) << std::fixed << std::setprecision(3) << unsync_res.elapsed_ms << "\n";
    std::cout << "==========================================================================\n";
}

void printDPResultSummary(const DiningPhilosophersResult& r) {
    std::cout << "\n=== Dining Philosophers Summary ("
              << (r.use_synchronization ? "SYNCHRONIZED" : "UNSYNCHRONIZED") << ") ===\n";
    std::cout << "Expected Meals      : " << r.expected_meals << "\n";
    std::cout << "Completed Meals     : " << r.completed_meals << "\n";
    std::cout << "Deadlock Detected   : " << (r.deadlock_detected ? "YES" : "NO") << "\n";
    std::cout << "Deadlock Wait Cycles: " << r.deadlock_wait_cycles << "\n";
    std::cout << "Elapsed Time (ms)   : " << std::fixed << std::setprecision(3) << r.elapsed_ms << "\n";
}

void runDiningPhilosophersDemo(bool use_sync) {
    DiningPhilosophersConfig cfg;
    cfg.num_philosophers = 5;
    cfg.meals_per_philosopher = 3;
    cfg.use_synchronization = use_sync;

    DiningPhilosophersResult res = DiningPhilosophersModule::run(cfg);
    printDPResultSummary(res);
}

void runDPComparison() {
    DiningPhilosophersConfig base_cfg;
    base_cfg.num_philosophers = 5;
    base_cfg.meals_per_philosopher = 3;

    DiningPhilosophersConfig sync_cfg = base_cfg;
    sync_cfg.use_synchronization = true;
    DiningPhilosophersResult sync_res = DiningPhilosophersModule::run(sync_cfg);

    DiningPhilosophersConfig unsync_cfg = base_cfg;
    unsync_cfg.use_synchronization = false;
    DiningPhilosophersResult unsync_res = DiningPhilosophersModule::run(unsync_cfg);

    std::cout << "\n=============== COMPARATIVE ANALYSIS (DINING PHILOSOPHERS) ===============\n";
    std::cout << std::left << std::setw(26) << "Metric"
              << std::setw(18) << "Synchronized"
              << std::setw(18) << "Unsynchronized" << "\n";
    std::cout << "--------------------------------------------------------------------------\n";
    std::cout << std::setw(26) << "Expected Meals" << std::setw(18) << sync_res.expected_meals << std::setw(18) << unsync_res.expected_meals << "\n";
    std::cout << std::setw(26) << "Completed Meals" << std::setw(18) << sync_res.completed_meals << std::setw(18) << unsync_res.completed_meals << "\n";
    std::cout << std::setw(26) << "Deadlock Detected"
              << std::setw(18) << (sync_res.deadlock_detected ? "YES" : "NO")
              << std::setw(18) << (unsync_res.deadlock_detected ? "YES" : "NO") << "\n";
    std::cout << std::setw(26) << "Deadlock Wait Cycles" << std::setw(18) << sync_res.deadlock_wait_cycles << std::setw(18) << unsync_res.deadlock_wait_cycles << "\n";
    std::cout << std::setw(26) << "Elapsed Time (ms)"
              << std::setw(18) << std::fixed << std::setprecision(3) << sync_res.elapsed_ms
              << std::setw(18) << std::fixed << std::setprecision(3) << unsync_res.elapsed_ms << "\n";
    std::cout << "==========================================================================\n";
}

void printTimelineAndAllocations(const CriticalSectionResult& r) {
    std::cout << "\n--- Process Execution Timeline (first 16 events) ---\n";
    std::cout << std::left << std::setw(10) << "Time(us)"
              << std::setw(8) << "ProcID"
              << std::setw(15) << "Phase"
              << std::setw(15) << "Resource"
              << "Details\n";
    std::cout << "----------------------------------------------------------------------------\n";
    size_t limit = std::min<size_t>(r.timeline.size(), 16);
    for (size_t i = 0; i < limit; ++i) {
        const auto& e = r.timeline[i];
        std::cout << std::setw(10) << e.timestamp_us
                  << std::setw(8) << e.worker_id
                  << std::setw(15) << e.phase
                  << std::setw(15) << e.resource
                  << e.detail << "\n";
    }

    if (!r.allocations.empty()) {
        std::cout << "\n--- Resource Allocation State ---\n";
        for (const auto& a : r.allocations) {
            std::cout << a.resource_name
                      << " | Holder: " << (a.holder_id < 0 ? "FREE" : ("Proc-" + std::to_string(a.holder_id)))
                      << " | Waiters: ";
            if (a.waiting_ids.empty()) {
                std::cout << "none";
            } else {
                for (size_t k = 0; k < a.waiting_ids.size(); ++k) {
                    if (k > 0) std::cout << ", ";
                    std::cout << "Proc-" << a.waiting_ids[k];
                }
            }
            std::cout << "\n";
        }
    }
}

void runCriticalSectionSuite() {
    CriticalSectionConfig mutex_cfg{4, 25, SyncMechanism::MUTEX, false};
    CriticalSectionConfig sem_cfg{4, 25, SyncMechanism::SEMAPHORE, false};
    CriticalSectionConfig race_cfg{4, 25, SyncMechanism::NONE, false};
    CriticalSectionConfig dl_cfg{2, 1, SyncMechanism::MUTEX, true};

    CriticalSectionResult r_mutex = CriticalSectionModule::run(mutex_cfg);
    CriticalSectionResult r_sem = CriticalSectionModule::run(sem_cfg);
    CriticalSectionResult r_race = CriticalSectionModule::run(race_cfg);
    CriticalSectionResult r_dl = CriticalSectionModule::run(dl_cfg);

    std::cout << "\n================ 5. CRITICAL SECTION & CONCURRENCY SUITE ================\n";
    std::cout << std::left << std::setw(24) << "Metric"
              << std::setw(18) << "Mutex Lock"
              << std::setw(18) << "Semaphore"
              << std::setw(18) << "Race (Unsync)" << "\n";
    std::cout << "------------------------------------------------------------------------------\n";
    std::cout << std::setw(24) << "Expected Counter"
              << std::setw(18) << r_mutex.expected_counter
              << std::setw(18) << r_sem.expected_counter
              << std::setw(18) << r_race.expected_counter << "\n";
    std::cout << std::setw(24) << "Actual Counter"
              << std::setw(18) << r_mutex.actual_counter
              << std::setw(18) << r_sem.actual_counter
              << std::setw(18) << r_race.actual_counter << "\n";
    std::cout << std::setw(24) << "Lost Updates (Race)"
              << std::setw(18) << r_mutex.lost_updates
              << std::setw(18) << r_sem.lost_updates
              << std::setw(18) << r_race.lost_updates << "\n";
    std::cout << std::setw(24) << "Max In Critical Sec"
              << std::setw(18) << r_mutex.max_concurrent_in_cs
              << std::setw(18) << r_sem.max_concurrent_in_cs
              << std::setw(18) << r_race.max_concurrent_in_cs << "\n";
    std::cout << std::setw(24) << "CS Violations"
              << std::setw(18) << r_mutex.cs_violations
              << std::setw(18) << r_sem.cs_violations
              << std::setw(18) << r_race.cs_violations << "\n";
    std::cout << std::setw(24) << "Elapsed Time (ms)"
              << std::setw(18) << std::fixed << std::setprecision(3) << r_mutex.elapsed_ms
              << std::setw(18) << std::fixed << std::setprecision(3) << r_sem.elapsed_ms
              << std::setw(18) << std::fixed << std::setprecision(3) << r_race.elapsed_ms << "\n";
    std::cout << "==============================================================================\n";

    std::cout << "\n=== Deadlock Demonstration (Circular Wait on Resource-A & Resource-B) ===\n";
    std::cout << "Deadlock Confirmed : " << (r_dl.deadlock_confirmed ? "YES (Circular Wait)" : "NO") << "\n";
    std::cout << "Blocked Processes : " << r_dl.deadlock_blocked_workers << "\n";

    printTimelineAndAllocations(r_dl);
}

void showMenu() {
    std::cout << "\n================ SyncLab CLI ================\n";
    std::cout << "1. Producer-Consumer (Synchronized)\n";
    std::cout << "2. Producer-Consumer (Unsynchronized)\n";
    std::cout << "3. Producer-Consumer Comparison (Sync vs Unsync)\n";
    std::cout << "4. Readers-Writers (Synchronized)\n";
    std::cout << "5. Readers-Writers (Unsynchronized)\n";
    std::cout << "6. Readers-Writers Comparison (Sync vs Unsync)\n";
    std::cout << "7. Dining Philosophers (Synchronized)\n";
    std::cout << "8. Dining Philosophers (Unsynchronized)\n";
    std::cout << "9. Dining Philosophers Comparison (Sync vs Unsync)\n";
    std::cout << "10. Critical Section Problem (Mutex, Semaphore, Race, Timeline, Deadlock)\n";
    std::cout << "0. Exit\n";
    std::cout << "Select an option: ";
}

} // namespace

int main(int argc, char* argv[]) {
    if (argc != 1) {
        if (argc != 3 || std::string(argv[1]) != "--run") {
            std::cerr << "Usage: synclab --run <command>\n";
            return 2;
        }
        const std::string cmd = argv[2];
        if (cmd == "pc-sync") runProducerConsumerDemo(true);
        else if (cmd == "pc-unsync") runProducerConsumerDemo(false);
        else if (cmd == "pc-compare") runPCComparison();
        else if (cmd == "rw-sync") runReadersWritersDemo(true);
        else if (cmd == "rw-unsync") runReadersWritersDemo(false);
        else if (cmd == "rw-compare") runRWComparison();
        else if (cmd == "dp-sync") runDiningPhilosophersDemo(true);
        else if (cmd == "dp-unsync") runDiningPhilosophersDemo(false);
        else if (cmd == "dp-compare") runDPComparison();
        else if (cmd == "cs-compare") runCriticalSectionSuite();
        else if (cmd == "cs-mutex" || cmd == "cs-semaphore" || cmd == "cs-race") {
            SyncMechanism mechanism = cmd == "cs-mutex" ? SyncMechanism::MUTEX :
                cmd == "cs-semaphore" ? SyncMechanism::SEMAPHORE : SyncMechanism::NONE;
            CriticalSectionConfig cfg{4, 25, mechanism, false};
            auto r = CriticalSectionModule::run(cfg);
            std::cout << "\n=== Critical Section Summary ===\n"
                      << "Expected Counter: " << r.expected_counter << "\n"
                      << "Actual Counter: " << r.actual_counter << "\n"
                      << "Lost Updates: " << r.lost_updates << "\n"
                      << "Max In Critical Section: " << r.max_concurrent_in_cs << "\n"
                      << "CS Violations: " << r.cs_violations << "\n"
                      << "Elapsed Time (ms): " << r.elapsed_ms << "\n";
            printTimelineAndAllocations(r);
        } else if (cmd == "deadlock") {
            CriticalSectionConfig cfg{2, 1, SyncMechanism::MUTEX, true};
            auto r = CriticalSectionModule::run(cfg);
            std::cout << "\n=== Deadlock Demonstration ===\n"
                      << "Deadlock Confirmed: " << (r.deadlock_confirmed ? "YES" : "NO") << "\n"
                      << "Blocked Processes: " << r.deadlock_blocked_workers << "\n";
            printTimelineAndAllocations(r);
        } else {
            std::cerr << "Unknown command: " << cmd << "\n";
            return 2;
        }
        return 0;
    }

    int choice = -1;
    while (true) {
        showMenu();
        if (!(std::cin >> choice)) {
            if (std::cin.eof()) break;
            std::cin.clear();
            std::cin.ignore(10000, '\n');
            std::cout << "Invalid input. Please enter a number.\n";
            continue;
        }

        if (choice == 0) {
            std::cout << "Exiting SyncLab.\n";
            break;
        } else if (choice == 1) {
            runProducerConsumerDemo(true);
        } else if (choice == 2) {
            runProducerConsumerDemo(false);
        } else if (choice == 3) {
            runPCComparison();
        } else if (choice == 4) {
            runReadersWritersDemo(true);
        } else if (choice == 5) {
            runReadersWritersDemo(false);
        } else if (choice == 6) {
            runRWComparison();
        } else if (choice == 7) {
            runDiningPhilosophersDemo(true);
        } else if (choice == 8) {
            runDiningPhilosophersDemo(false);
        } else if (choice == 9) {
            runDPComparison();
        } else if (choice == 10) {
            runCriticalSectionSuite();
        } else {
            std::cout << "Unknown option. Try again.\n";
        }
    }
    return 0;
}
