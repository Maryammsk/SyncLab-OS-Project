#ifndef PRODUCER_CONSUMER_H
#define PRODUCER_CONSUMER_H

struct ProducerConsumerConfig {
    int num_producers = 2;
    int num_consumers = 2;
    int items_per_producer = 5;
    int buffer_size = 4;
    bool use_synchronization = true;
};

struct ProducerConsumerResult {
    bool use_synchronization = true;
    int expected_items = 0;
    int produced_count = 0;
    int consumed_count = 0;
    int overflow_events = 0;
    int underflow_events = 0;
    int data_mismatch_events = 0;
    double elapsed_ms = 0.0;
};

class ProducerConsumerModule {
public:
    static ProducerConsumerResult run(const ProducerConsumerConfig& config);
};

#endif
