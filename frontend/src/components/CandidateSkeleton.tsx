import React from 'react';

export const CandidateSkeleton: React.FC = () => {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="glass-panel flex flex-col justify-between rounded-2xl p-6"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="skeleton-shimmer h-6 w-16 rounded-lg" />
              <div className="skeleton-shimmer h-5 w-28 rounded-full" />
            </div>

            <div className="mt-5 flex items-center gap-3.5">
              <div className="skeleton-shimmer h-12 w-12 rounded-2xl" />
              <div className="space-y-2">
                <div className="skeleton-shimmer h-6 w-36 rounded-lg" />
                <div className="skeleton-shimmer h-3.5 w-28 rounded" />
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <div className="skeleton-shimmer h-3.5 w-full rounded" />
              <div className="skeleton-shimmer h-3.5 w-5/6 rounded" />
            </div>
          </div>

          <div className="mt-6 space-y-4 border-t border-white/[0.07] pt-5">
            <div className="flex items-end justify-between">
              <div className="skeleton-shimmer h-8 w-24 rounded-lg" />
              <div className="skeleton-shimmer h-6 w-14 rounded-lg" />
            </div>
            <div className="skeleton-shimmer h-2.5 w-full rounded-full" />
            <div className="skeleton-shimmer h-11 w-full rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
};
