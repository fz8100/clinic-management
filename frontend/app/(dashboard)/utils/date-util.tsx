import moment from "moment";

export const getExactTime = (startDate: Date, endDate: Date) => {
  // Format time display for month view
  const startTime = moment(startDate).format("HH:mm");
  const endTime = moment(endDate).format("HH:mm");
  return {
    startTime: startTime + " " + startDate.toLocaleString().slice(-2),
    endTime: endTime + " " + endDate.toLocaleString().slice(-2),
  };
};
