import { AlignLeft, MapPin } from "lucide-react";

import type { CalendarEvent } from "../../event.types";
import { EventInspectorDetailsFooter } from "./EventInspectorDetailsFooter";
import { EventInspectorDetailsText } from "./EventInspectorDetailsText";
import { EventInspectorDetailsTime } from "./EventInspectorDetailsTime";
import { EventInspectorHeader } from "./EventInspectorHeader";

interface EventInspectorDetailsProps {
  event: CalendarEvent;
  confirmDelete: boolean;
  onEdit: () => void;
  onClose: () => void;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => Promise<void>;
}

export function EventInspectorDetails({
  event,
  confirmDelete,
  onEdit,
  onClose,
  onRequestDelete,
  onCancelDelete,
  onDelete,
}: EventInspectorDetailsProps) {
  return (
    <>
      <EventInspectorHeader
        title="Event details"
        closeLabel="Close event details"
        onClose={onClose}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-2">
        <h3 className="m-0 break-words text-[1.375rem] font-semibold leading-tight tracking-tight">
          {event.title}
        </h3>

        <EventInspectorDetailsTime event={event} />

        {event.location && (
          <EventInspectorDetailsText icon={MapPin} label="Location" text={event.location} />
        )}

        {event.description && (
          <EventInspectorDetailsText
            icon={AlignLeft}
            label="Description"
            text={event.description}
          />
        )}
      </div>

      <EventInspectorDetailsFooter
        title={event.title}
        confirmDelete={confirmDelete}
        onEdit={onEdit}
        onRequestDelete={onRequestDelete}
        onCancelDelete={onCancelDelete}
        onDelete={onDelete}
      />
    </>
  );
}
