#ifndef LOGGER_H
#define LOGGER_H

#include <string>
#include <vector>
#include <pthread.h>

struct LogEntry {
    double timestamp_ms;
    std::string module;
    int thread_id;
    std::string state;
    std::string details;
};

class Logger {
private:
    static pthread_mutex_t log_mutex;
    static std::vector<LogEntry> history;
    static double start_time_ms;

    static double getCurrentTimeMs();

public:
    static void init();
    static void log(const std::string& module, int thread_id, const std::string& state, const std::string& details);
    static void displayLogs();
    static void clear();
};

#endif
