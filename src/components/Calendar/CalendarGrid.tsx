import { useState, useMemo, useEffect, useRef } from "react";
import type { GridCell as GridCellType, DragState, Event } from "../../types";
import { generateGridCells, getMonthNames } from "../../utils/dateHelpers";
import { GridCell } from "./GridCell";
import { EventBar } from "./EventBar";
import type { EventLayoutInfo } from "../../utils/eventLayout";
import { useUserStore } from "../../store/userStore";
import { useIsCompact } from "../../hooks/useIsCompact";

interface CalendarGridProps {
  startYear: number;
  endYear: number;
  events: Event[];
  eventLayoutByYear: Map<number, EventLayoutInfo>;
  onCreateEvent: (startCell: GridCellType, endCell?: GridCellType) => void;
  onEventClick: (event: Event) => void;
}

export function CalendarGrid({
  startYear,
  endYear,
  events,
  eventLayoutByYear,
  onCreateEvent,
  onEventClick,
}: CalendarGridProps) {
  const { birthday } = useUserStore();
  const compact = useIsCompact();

  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    startCell: null,
    endCell: null,
  });

  // Generate all grid cells
  const gridCells = useMemo(
    () => generateGridCells(startYear, endYear),
    [startYear, endYear]
  );

  // Group cells by year
  const cellsByYear = useMemo(() => {
    const grouped = new Map<number, GridCellType[]>();

    gridCells.forEach((cell) => {
      if (!grouped.has(cell.year)) {
        grouped.set(cell.year, []);
      }
      grouped.get(cell.year)!.push(cell);
    });

    return grouped;
  }, [gridCells]);

  const years = Array.from(cellsByYear.keys()).sort((a, b) => a - b);

  // Mirror of dragState for event handlers that must not see stale closures
  const dragRef = useRef(dragState);
  dragRef.current = dragState;

  const finishDrag = (cell?: GridCellType) => {
    const { isDragging, startCell, endCell } = dragRef.current;
    if (!isDragging || !startCell) return;
    const end = cell ?? endCell ?? startCell;
    const reset = { isDragging: false, startCell: null, endCell: null };
    dragRef.current = reset; // guard against a second mouseup in the same tick
    setDragState(reset);
    onCreateEvent(startCell, end);
  };

  // End the drag wherever the mouse is released (over an event bar, the year
  // label, outside the grid, ...), exactly once.
  useEffect(() => {
    if (!dragState.isDragging) return;
    const onUp = () => finishDrag();
    window.addEventListener("mouseup", onUp);
    return () => window.removeEventListener("mouseup", onUp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragState.isDragging]);

  const handleCellClick = () => {
    // Creation happens on mouseup so click + drag share one code path
  };

  const handleCellMouseDown = (cell: GridCellType, button = 0) => {
    if (button !== 0) return; // ignore right/middle clicks
    setDragState({
      isDragging: true,
      startCell: cell,
      endCell: cell,
    });
  };

  const handleCellMouseEnter = (cell: GridCellType) => {
    if (dragRef.current.isDragging) {
      setDragState((prev) => ({
        ...prev,
        endCell: cell,
      }));
    }
  };

  const handleCellMouseUp = (cell: GridCellType) => {
    finishDrag(cell);
  };

  const isCellInDragSelection = (cell: GridCellType): boolean => {
    if (!dragState.isDragging || !dragState.startCell || !dragState.endCell) {
      return false;
    }

    const start = dragState.startCell;
    const end = dragState.endCell;

    // Calculate cell index for comparison
    const getCellIndex = (c: GridCellType) => c.year * 100 + c.month;
    const cellIndex = getCellIndex(cell);
    const startIndex = getCellIndex(start);
    const endIndex = getCellIndex(end);

    const minIndex = Math.min(startIndex, endIndex);
    const maxIndex = Math.max(startIndex, endIndex);

    return cellIndex >= minIndex && cellIndex <= maxIndex;
  };

  // Get max months to normalize grid width (should always be 12)
  const maxMonths = Math.max(
    ...Array.from(cellsByYear.values()).map((cells) => cells.length)
  );

  // Get month names for header
  const monthNames = useMemo(() => getMonthNames(), []);

  return (
    <div className="min-w-fit">
      {/* Sticky Months Header */}
      <div className="calendar-months-sticky sticky top-0 z-20 bg-white border-b-2 border-gray-300 px-2 sm:px-4 py-2 sm:py-3 shadow-md">
        <div className="calendar-container">
          <div className="calendar-header">
            <div className="calendar-year-label calendar-sticky-left bg-white" />{" "}
            {/* Year label space */}
            <div className="calendar-months-header">
              {monthNames.map((monthName, index) => (
                <div
                  key={index}
                  className="calendar-month-label text-xs text-gray-700 text-center font-semibold"
                >
                  {monthName}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Calendar Content */}
      <div className="px-2 sm:px-4 pb-4">
        <div className="calendar-container">
          {/* Grid rows by year */}
          {years.map((year, yearIndex) => {
            const cells = cellsByYear.get(year)!;
            const isEvenYear = yearIndex % 2 === 0;

            return (
              <div
                key={year}
                className={`calendar-year-row ${
                  yearIndex > 0 ? "border-t-2 border-gray-400" : "mt-4"
                } ${
                  isEvenYear ? "bg-gray-50" : "bg-white"
                } -mx-2 px-2 sm:-mx-4 sm:px-4 py-2 sm:py-8`}
              >
                {/* Year label */}
                <div
                  className={`calendar-year-label calendar-sticky-left ${
                    isEvenYear ? "bg-gray-50" : "bg-white"
                  } font-bold text-gray-800 pr-1 sm:pr-2 text-right select-none`}
                >
                  {year}
                </div>

                {/* Month cells with event bars overlay */}
                <div className="calendar-months-row">
                  {cells.map((cell) => (
                    <GridCell
                      key={`${cell.year}-${cell.month}`}
                      cell={cell}
                      birthday={birthday}
                      onCellClick={handleCellClick}
                      onCellMouseDown={handleCellMouseDown}
                      onCellMouseEnter={handleCellMouseEnter}
                      onCellMouseUp={handleCellMouseUp}
                      isInDragSelection={isCellInDragSelection(cell)}
                    />
                  ))}

                  {/* Event bars overlay for this year */}
                  <div className="absolute inset-0 pointer-events-none">
                    {events.map((event) => {
                      const layoutInfo = eventLayoutByYear.get(year);
                      const lane = layoutInfo?.laneMap.get(event.id) ?? 0;
                      const maxLanesUsed =
                        layoutInfo?.maxLanesPerEvent.get(event.id) ?? 1;
                      return (
                        <EventBar
                          key={event.id}
                          event={event}
                          year={year}
                          maxMonths={maxMonths}
                          lane={lane}
                          maxLanesUsed={maxLanesUsed}
                          onEventClick={onEventClick}
                          compact={compact}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
