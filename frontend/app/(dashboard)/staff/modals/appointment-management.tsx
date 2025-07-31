import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import AppointmentCard from "../availability/ui-components/appointment-card";
import { AppointmentEvent } from "../availability/types";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import moment from "moment";
import { useState } from "react";
import { ChevronDownIcon, ChevronUpIcon, Calendar, Clock, User } from "lucide-react";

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
      <SheetContent className="w-full max-w-2xl p-0" side="right">
        <div className="flex flex-col h-full">
          <SheetHeader className="px-6 py-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
            <SheetTitle className="flex items-center gap-2 text-xl">
              <Calendar className="h-6 w-6 text-blue-600" />
              {selectedAppointment ? "Appointment Details" : "Today's Appointments"}
            </SheetTitle>
            <SheetDescription className="flex items-center gap-2">
              {selectedAppointment ? (
                <>
                  <Clock className="h-4 w-4" />
                  View appointment information and manage status
                </>
              ) : (
                <>
                  <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                    {selectedAppointments.length} appointment(s)
                  </Badge>
                  for {moment().format("MMMM Do, YYYY")}
                </>
              )}
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1 px-6 py-4">
            <div className="space-y-4">
              {selectedAppointment ? (
                // Single appointment details
                <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                  <AppointmentCard
                    appointment={selectedAppointment}
                    expanded={true}
                    refetchAppointments={refetchAppointments}
                  />
                </div>
              ) : (
                // Multiple appointments with modern accordion
                <div className="space-y-3">
                  {selectedAppointments.length === 0 ? (
                    <div className="text-center py-12">
                      <Calendar className="mx-auto h-12 w-12 text-gray-400" />
                      <h3 className="mt-4 text-lg font-medium text-gray-900">No appointments today</h3>
                      <p className="mt-2 text-sm text-gray-500">
                        You don't have any appointments scheduled for today.
                      </p>
                    </div>
                  ) : (
                    selectedAppointments.map((appointment) => (
                      <Collapsible
                        key={appointment.appointmentId}
                        open={expandedAccordions.has(appointment.appointmentId)}
                        onOpenChange={() =>
                          handleAccordionToggle(appointment.appointmentId)
                        }
                      >
                        <CollapsibleTrigger asChild>
                          <Button 
                            variant="outline" 
                            className="w-full justify-between p-4 h-auto bg-gradient-to-r from-gray-50 to-gray-100 hover:from-blue-50 hover:to-indigo-50 border-gray-200 hover:border-blue-300 transition-all duration-200"
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex items-center gap-1 text-blue-600">
                                <Clock className="h-4 w-4" />
                                <span className="font-medium">
                                  {moment(appointment.start).format("h:mm A")}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <User className="h-4 w-4 text-gray-500" />
                                <span className="font-medium">{appointment.type}</span>
                              </div>
                              <Badge 
                                variant={appointment.status === 'confirmed' ? 'default' : 'secondary'}
                                className={
                                  appointment.status === 'confirmed' 
                                    ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                                    : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                                }
                              >
                                {appointment.status}
                              </Badge>
                            </div>
                            {expandedAccordions.has(appointment.appointmentId) ? (
                              <ChevronUpIcon className="h-5 w-5 text-blue-600" />
                            ) : (
                              <ChevronDownIcon className="h-5 w-5 text-gray-400" />
                            )}
                          </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="mt-2">
                          <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm ml-2">
                            <AppointmentCard
                              appointment={appointment}
                              expanded={expandedAccordions.has(appointment.appointmentId)}
                              refetchAppointments={refetchAppointments}
                            />
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    ))
                  )}
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="px-6 py-4 border-t bg-gray-50">
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>
                {selectedAppointment ? "Appointment Details" : `${selectedAppointments.length} total appointments`}
              </span>
              <span>{moment().format("MMM DD, YYYY")}</span>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default AppointmentManagement;
