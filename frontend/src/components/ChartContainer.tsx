import React from "react";
import { Card } from "./Card";

export interface ChartContainerProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  heightClass?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  title,
  subtitle,
  actions,
  heightClass = "h-64",
  children,
  footer,
}) => {
  return (
    <Card title={title} subtitle={subtitle} actions={actions}>
      <div className={`w-full ${heightClass}`}>{children}</div>
      {footer && (
        <div className="mt-3 pt-2.5 border-t border-[var(--border)] text-[12px] text-[var(--text-2)]">
          {footer}
        </div>
      )}
    </Card>
  );
};
