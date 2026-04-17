import Types "types/hub-monitoring-and-bookings";
import HubApi "mixins/hub-monitoring-and-bookings-api";
import List "mo:core/List";

actor {
  let bookings = List.empty<Types.Booking>();
  let crisisLog = List.empty<Types.CrisisDecision>();
  let compensationEvents = List.empty<Types.CompensationEvent>();
  let counters : Types.Counters = {
    var bookingCounter = 0;
    var crisisCounter = 0;
    var compensationCounter = 0;
  };

  include HubApi(bookings, crisisLog, compensationEvents, counters);
};
