export interface Bar {
  label: string;
  value: number;
  highlight?: boolean;
}

export function lastSevenDays(sales: { date: string; revenue: number | string }[]): Bar[] {
  const byDate = new Map(sales.map((entry) => [entry.date, Number(entry.revenue) || 0]));
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date();
    day.setDate(day.getDate() - (6 - index));
    return {
      label: day.toLocaleDateString("en-US", { weekday: "short" }),
      value: byDate.get(day.toLocaleDateString("en-CA")) ?? 0,
      highlight: index === 6,
    };
  });
}
