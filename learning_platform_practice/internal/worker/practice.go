package worker

import (
	"context"
	"go.uber.org/zap"
	"sync"
	"time"
)

type PracticeAttemptService interface {
	SubmitAllExpiredPracticeAttempts(ctx context.Context) (int64, error)
	AutoCheckNextPracticeAttempt(ctx context.Context) (bool, error)
}

type PracticeWorker struct {
	attempts PracticeAttemptService
	logger   *zap.Logger
}

func NewPracticeWorker(attempts PracticeAttemptService, logger *zap.Logger) *PracticeWorker {
	return &PracticeWorker{attempts: attempts, logger: logger}
}

func (w *PracticeWorker) Run(ctx context.Context) {
	var wg sync.WaitGroup
	wg.Go(func() {
		w.run(ctx, "expiration", 5*time.Second, func(ctx context.Context) (bool, error) {
			count, err := w.attempts.SubmitAllExpiredPracticeAttempts(ctx)
			return count > 0, err
		})
	})
	for range 2 {
		wg.Go(func() {
			w.run(ctx, "auto check", time.Second, w.attempts.AutoCheckNextPracticeAttempt)
		})
	}
	wg.Wait()
}

func (w *PracticeWorker) run(ctx context.Context, name string, interval time.Duration, process func(context.Context) (bool, error)) {
	for ctx.Err() == nil {
		taskCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
		processed, err := process(taskCtx)
		cancel()
		if err != nil && ctx.Err() == nil {
			w.logger.Error("practice worker failed", zap.String("worker", name), zap.Error(err))
		}
		if processed && err == nil {
			continue
		}
		select {
		case <-ctx.Done():
			return
		case <-time.After(interval):
		}
	}
}
