#ifndef DINING_PHILOSOPHERS_H
#define DINING_PHILOSOPHERS_H

struct DiningPhilosophersConfig {
    int num_philosophers = 5;
    int meals_per_philosopher = 3;
    bool use_synchronization = true;
};

struct DiningPhilosophersResult {
    bool use_synchronization = true;
    int expected_meals = 0;
    int completed_meals = 0;
    bool deadlock_detected = false;
    int deadlock_wait_cycles = 0;
    double elapsed_ms = 0.0;
};

class DiningPhilosophersModule {
public:
    static DiningPhilosophersResult run(const DiningPhilosophersConfig& config);
};

#endif
