#ifndef READERS_WRITERS_H
#define READERS_WRITERS_H

struct ReadersWritersConfig {
    int num_readers = 3;
    int num_writers = 2;
    int reads_per_reader = 4;
    int writes_per_writer = 3;
    bool use_synchronization = true;
};

struct ReadersWritersResult {
    bool use_synchronization = true;
    int expected_reads = 0;
    int expected_writes = 0;
    int completed_reads = 0;
    int completed_writes = 0;
    int concurrent_read_write_violations = 0;
    int concurrent_write_violations = 0;
    int max_active_readers = 0;
    double elapsed_ms = 0.0;
};

class ReadersWritersModule {
public:
    static ReadersWritersResult run(const ReadersWritersConfig& config);
};

#endif
