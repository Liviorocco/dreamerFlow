"use client";

import * as Progress from "@radix-ui/react-progress";
import React from "react";

interface ProgressBarProps {
  total: number;
  completed: number;
  activeTab?: string;
}

const ProgressBar: React.FC<ProgressBarProps> = ({
  total,
  completed,
  activeTab,
}) => {
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  // Interpolation manuelle entre rouge (low) -> jaune (medium) -> vert (high)
  const getColor = (percent: number): string => {
    if (percent < 50) {
      // Rouge (239,68,68) vers Jaune (250,204,21)
      const r = 239 + ((250 - 239) * percent) / 50;
      const g = 68 + ((204 - 68) * percent) / 50;
      const b = 68 + ((21 - 68) * percent) / 50;
      return `rgb(${r}, ${g}, ${b})`;
    } else {
      // Jaune (250,204,21) vers Vert (34,197,94)
      const r = 250 + ((34 - 250) * (percent - 50)) / 50;
      const g = 204 + ((197 - 204) * (percent - 50)) / 50;
      const b = 21 + ((94 - 21) * (percent - 50)) / 50;
      return `rgb(${r}, ${g}, ${b})`;
    }
  };

  const barColor = getColor(percentage);

  return (
    <div className="w-full mx-auto space-y-2 mt-5">
      <div className="flex items-center justify-between text-sm font-medium text-gray-700">
        <span>Progression</span>
        <span>
          {completed} / {total} {activeTab === "WISH" ? "souhaits" : "tâches"}
        </span>
      </div>

      <Progress.Root
        className="relative overflow-hidden bg-gray-200 rounded-full h-4"
        value={percentage}
      >
        <Progress.Indicator
          className="h-full transition-all duration-300"
          style={{
            width: `${percentage}%`,
            backgroundColor: barColor,
          }}
        />
      </Progress.Root>

      <div className="text-center text-sm text-gray-500">
        {percentage}% complété
      </div>
    </div>
  );
};

export default ProgressBar;
