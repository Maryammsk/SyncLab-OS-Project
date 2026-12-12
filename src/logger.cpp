#include "logger.h"
#include <iostream>
#include <iomanip>
#include <chrono>

pthread_mutex_t Logger::log_mutex = PTHREAD_MUTEX_INITIALIZER;
std::vector<LogEntry> Logger::history;
double Logger::start_time_ms = 0.0;

double Logger::getCurrentTimeMs() {
    auto now = std::chrono::high_resolution_clock::now();
    return std::chrono::duration<double, std::milli>(now.time_since_epoch()).count();
}

void Logger::init() {
    pthread_mutex_lock(&log_mutex);
    start_time_ms = getCurrentTimeMs();
    history.clear();
    pthread_mutex_unlock(&log_mutex);
}

void Logger::log(const std::string& module, int thread_id, const std::string& state, const std::string& details) {
    pthread_mutex_lock(&log_mutex);
    double elapsed = getCurrentTimeMs() - start_time_ms;
    history.push_back({elapsed, module, thread_id, state, details});

    std::cout << "[" << std::fixed << std::setprecision(2) << std::setw(8) << elapsed << " ms] "
              << "[" << module << "] "
              << "Thread-" << thread_id << " | "
              << std::setw(10) << state << " | "
              << details << "\n";
    pthread_mutex_unlock(&log_mutex);
}

void Logger::displayLogs() {
    pthread_mutex_lock(&log_mutex);
    std::cout << "\n--- Execution Log Summary (" << history.size() << " events) ---\n";
    for (const auto& entry : history) {
        std::cout << "[" << std::fixed << std::setprecision(2) << entry.timestamp_ms << " ms] "
                  << entry.module << " | T-" << entry.thread_id << " | "
                  << entry.state << ": " << entry.details << "\n";
    }
    pthread_mutex_unlock(&log_mutex);
}

void Logger::clear() {
    pthread_mutex_lock(&log_mutex);
    history.clear();
    pthread_mutex_unlock(&log_mutex);
}
