import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import AppointmentCard from "../availability/ui-components/appointment-card";
import { AppointmentEvent } from "../types";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import moment from "moment";
import { useState } from "react";
import { ChevronDownIcon, ChevronUpIcon } from "@heroicons/react/24/outline";

export interface AppointmentManagementProps {
  appointmentsSidebarOpen: boolean;
  selectedAppointments: AppointmentEvent[];
  selectedAppointment: AppointmentEvent | null;
  setAppointmentsSidebarOpen: (status: boolean) => void;
  refetchAppointments: () => void;
}

const AppointmentManagement = ({
  appointmentsSidebarOpen,
  selectedAppointments,
  setAppointmentsSidebarOpen,
  selectedAppointment,
  refetchAppointments,
}: AppointmentManagementProps) => {
  const [expandedAccordions, setExpandedAccordions] = useState<Set<string>>(
    new Set()
  );

  const handleAccordionToggle = (appointmentId: string) => {
    const newExpanded = new Set(expandedAccordions);
    if (newExpanded.has(appointmentId)) {
      newExpanded.delete(appointmentId);
    } else {
      newExpanded.add(appointmentId);
    }
    setExpandedAccordions(newExpanded);
  };

  return (
    <Sheet
      open={appointmentsSidebarOpen}
      onOpenChange={setAppointmentsSidebarOpen}
    >
      <SheetContent side="right" className="w-96 overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {selectedAppointment ? "Appointment Details" : "Appointments"}
          </SheetTitle>
          <SheetDescription>
            {selectedAppointment
              ? "View appointment information"
              : `${selectedAppointments.length} appointment(s) for this day`}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          {selectedAppointment ? (
            // Single appointment details
            <AppointmentCard
              appointment={selectedAppointment}
              expanded={true}
              refetchAppointments={refetchAppointments}
            />
          ) : (
            // Multiple appointments with accordion
            selectedAppointments.map((appointment) => (
              <Collapsible
                key={appointment.appointmentId}
                open={expandedAccordions.has(appointment.appointmentId)}
                onOpenChange={() =>
                  handleAccordionToggle(appointment.appointmentId)
                }
              >
                <CollapsibleTrigger asChild>
                  <Button variant="outline" className="w-full justify-between">
                    <span>
                      {moment(appointment.start).format("h:mm A")} -{" "}
                      {appointment.type}
                    </span>
                    {expandedAccordions.has(appointment.appointmentId) ? (
                      <ChevronUpIcon className="h-4 w-4" />
                    ) : (
                      <ChevronDownIcon className="h-4 w-4" />
                    )}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-2">
                  <AppointmentCard
                    appointment={appointment}
                    expanded={expandedAccordions.has(appointment.appointmentId)}
                    refetchAppointments={refetchAppointments}
                  />
                </CollapsibleContent>
              </Collapsible>
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default AppointmentManagement;
