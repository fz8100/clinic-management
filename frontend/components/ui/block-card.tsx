import React from "react";
import { string } from "zod";

export interface BlockCardProps {
  heading: string;
  value: string | number;
  subText?: string;
  icon: React.ComponentType<{ className?: string }>;
  color?: string; // Optional color prop for future use
  iconColor?: string;
  textColor?: string;
}

const BlockCard = ({
  heading,
  value,
  subText,
  icon: Icon,
  color,
  iconColor,
  textColor,
}: BlockCardProps) => {
  return (
    <div
      className={`${color} text-${
        textColor ?? "white"
      } p-6 rounded-xl flex items-start justify-between shadow-lg`}
    >
      <div>
        <p className="opacity-80 text-sm">{heading}</p>
        <p className="text-4xl font-bold mt-1">{value}</p>
        <p className="text-xs opacity-70 mt-2">{subText}</p>
      </div>
      <div className="bg-white/30 p-2 rounded-lg">
        <Icon className={`h-6 w-6 ${iconColor}`} />
      </div>
    </div>
  );
};

export default BlockCard;
