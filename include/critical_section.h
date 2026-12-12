#ifndef CRITICAL_SECTION_H
#define CRITICAL_SECTION_H

#include <string>
#include <vector>

enum class SyncMechanism {
    NONE,
    MUTEX,
    SEMAPHORE
};

struct TimelineEntry {
    long long timestamp_us = 0;
    int worker_id = 0;
    std::string phase;
    std::string resource;
    std::string detail;
};

struct ResourceAllocationSnapshot {
    std::string resource_name;
    int holder_id = -1; // -1 when free
    std::vector<int> waiting_ids;
};

struct CriticalSectionConfig {
    int num_workers = 4;
    int increments_per_worker = 25;
    SyncMechanism mechanism = SyncMechanism::MUTEX;
    bool simulate_deadlock = false;
};

struct CriticalSectionResult {
    SyncMechanism mechanism = SyncMechanism::MUTEX;
    bool deadlock_mode = false;
    int expected_counter = 0;
    int actual_counter = 0;
    int lost_updates = 0;
    int max_concurrent_in_cs = 0;
    int cs_violations = 0;
    int deadlock_blocked_workers = 0;
    bool deadlock_confirmed = false;
    double elapsed_ms = 0.0;
    std::vector<TimelineEntry> timeline;
    std::vector<ResourceAllocationSnapshot> allocations;
};

class CriticalSectionModule {
public:
    static CriticalSectionResult run(const CriticalSectionConfig& config);
    static std::string mechanismName(SyncMechanism m);
};

#endif
