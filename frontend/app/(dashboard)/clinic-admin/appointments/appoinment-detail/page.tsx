import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  useGetPatientByIdQuery,
  useGetPatientsQuery,
} from "@/store/api/patientsApi";
import { Appointment } from "../types";

export interface AppointmentDetailProps {
  viewSidebarOpen: boolean;
  setViewSidebarOpen: (open: boolean) => void;
  appointment?: Appointment | undefined;
}

const AppointmentDetail = ({
  viewSidebarOpen,
  setViewSidebarOpen,
  appointment,
}: AppointmentDetailProps) => {
  const formatAppointmentDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatAppointmentTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const { data: patientData, isLoading: isLoadingPatient } =
    useGetPatientByIdQuery(appointment?.patientId || "", {
      skip: !appointment?.patientId,
    });

  return (
    <>
      {/* View Appointment Sidebar */}
      <Sheet open={viewSidebarOpen} onOpenChange={setViewSidebarOpen}>
        <SheetContent side="right" className="w-96 overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Appointment Details</SheetTitle>
            <SheetDescription>
              View detailed information about this appointment
            </SheetDescription>
          </SheetHeader>

          <div className="mt-6 space-y-6">
            {/* Patient Information */}
            <div>
              {/* Patient Contact Information */}
              <h2 className="text-md font-semibold text-gray-800">
                Patient Information{" "}
              </h2>
              {patientData && (
                <div className="grid grid-cols-2 gap-4 bg-gray-100 rounded-md p-2">
                  <div className="p-2 rounded-md">
                    <h3 className="text-sm font-bold text-gray-700">Patient</h3>
                    <p className="text-sm text-gray-600">
                      {patientData
                        ? `${patientData?.patient?.firstName} ${patientData?.patient?.lastName}`
                        : "Loading..."}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-gray-700">Email</h3>
                    <p className="text-sm text-gray-600">
                      {patientData.patient.email}
                    </p>
                  </div>

                  <div className="px-2">
                    <h3 className="text-sm font-bold text-gray-700">Phone</h3>
                    <p className="text-sm text-gray-600">
                      {patientData.patient.phoneNumber}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-gray-700">
                      Date of Birth
                    </h3>
                    <p className="text-sm text-gray-600">
                      {patientData
                        ? new Date(
                            patientData.patient.dateOfBirth
                          ).toLocaleDateString()
                        : ""}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <h2 className="text-md font-semibold text-gray-800">
              Appointment Information{" "}
            </h2>
            <div className="grid grid-cols-2 gap-4 bg-gray-100 rounded-md p-2">
              {/* Appointment Date & Time */}
              <div>
                <h3 className="text-sm font-bold text-gray-700">Date</h3>
                <p className="text-sm text-gray-600">
                  {appointment
                    ? formatAppointmentDate(appointment.appointmentDate)
                    : "Loading..."}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-gray-700">Time</h3>
                <p className="text-sm text-gray-600">
                  {appointment
                    ? formatAppointmentTime(appointment.appointmentDate)
                    : "Loading..."}
                </p>
              </div>

              {/* Duration */}
              <div>
                <h3 className="text-sm font-bold text-gray-700">Duration</h3>
                <p className="text-sm text-gray-600">
                  {appointment
                    ? `${appointment.duration} minutes`
                    : "Loading..."}
                </p>
              </div>

              {/* Type */}
              <div>
                <h3 className="text-sm font-bold text-gray-700">Type</h3>
                <p className="text-sm text-gray-600 capitalize">
                  {appointment?.type || "Loading..."}
                </p>
              </div>

              {/* Status */}
              <div>
                <h3 className="text-sm font-bold text-gray-700">Status</h3>
                <p className="text-sm text-gray-600 capitalize">
                  {appointment?.status || "Loading..."}
                </p>
              </div>

              {/* Notes */}
              {appointment?.notes && (
                <div>
                  <h3 className="text-sm font-bold text-gray-700">Notes</h3>
                  <p className="text-sm text-gray-600">{appointment.notes}</p>
                </div>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};

export default AppointmentDetail;
