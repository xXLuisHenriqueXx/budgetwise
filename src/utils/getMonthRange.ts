export function getMonthRange(yearMonth: string) {
  const [year, month] = yearMonth.split("-").map(Number);

  const start = `${yearMonth}-01`;

  const nextMonth =
    month === 12
      ? `${year + 1}-01`
      : `${year}-${String(month + 1).padStart(2, "0")}`;

  return {
    start,
    end: `${nextMonth}-01`,
  };
}
