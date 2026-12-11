package com.thuongmaidientu.handler;

import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

import org.springframework.stereotype.Component;

import jakarta.annotation.PreDestroy;

@Component
public class ChatMessageDispatcher {

    private static final int STRIPES = 8;
    private static final int DELIVER_QUEUE_CAPACITY = 1_000;
    private static final int PERSIST_QUEUE_CAPACITY = 5_000;

    private final Lane deliverLane = new Lane("chat-deliver", DELIVER_QUEUE_CAPACITY);
    private final Lane persistLane = new Lane("chat-persist", PERSIST_QUEUE_CAPACITY);

    /** @throws RejectedExecutionException khi hàng đợi đầy hoặc đang tắt máy */
    public void deliver(String conversationKey, Runnable task) {
        deliverLane.submit(conversationKey, task);
    }

    /** @throws RejectedExecutionException khi hàng đợi đầy hoặc đang tắt máy */
    public void persist(String conversationKey, Runnable task) {
        persistLane.submit(conversationKey, task);
    }

    @PreDestroy
    public void shutdown() {
        deliverLane.shutdown(3);
        persistLane.shutdown(10);
    }

    private static final class Lane {
        private final ThreadPoolExecutor[] executors = new ThreadPoolExecutor[STRIPES];

        Lane(String namePrefix, int queueCapacity) {
            for (int i = 0; i < STRIPES; i++) {
                String name = namePrefix + "-" + i;
                executors[i] = new ThreadPoolExecutor(1, 1, 0L, TimeUnit.MILLISECONDS,
                        new LinkedBlockingQueue<>(queueCapacity),
                        r -> {
                            Thread t = new Thread(r, name);
                            t.setDaemon(false);
                            return t;
                        },
                        new ThreadPoolExecutor.AbortPolicy());
            }
        }

        void submit(String key, Runnable task) {
            executors[Math.floorMod(key.hashCode(), STRIPES)].execute(task);
        }

        void shutdown(long awaitSeconds) {
            for (ThreadPoolExecutor e : executors) {
                e.shutdown();
            }
            try {
                long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(awaitSeconds);
                for (ThreadPoolExecutor e : executors) {
                    long remaining = deadline - System.nanoTime();
                    if (remaining <= 0 || !e.awaitTermination(remaining, TimeUnit.NANOSECONDS)) {
                        e.shutdownNow();
                    }
                }
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                for (ThreadPoolExecutor e : executors) {
                    e.shutdownNow();
                }
            }
        }
    }
}
