import Types "../types/hub-monitoring-and-bookings";
import List "mo:core/List";
import Runtime "mo:core/Runtime";

mixin (
  bookings : List.List<Types.Booking>,
  crisisLog : List.List<Types.CrisisDecision>,
  compensationEvents : List.List<Types.CompensationEvent>,
  counters : Types.Counters
) {
  // --- Slot Bookings ---

  public shared func bookSlot(
    hub : Text,
    tier : Types.Tier,
    quantity : Nat,
    date : Text,
    merchantName : Text
  ) : async Types.BookingConfirmation {
    Runtime.trap("not implemented");
  };

  public query func getBookings() : async [Types.Booking] {
    Runtime.trap("not implemented");
  };

  // --- Crisis Override Log ---

  public shared func submitCrisisDecision(
    action : Types.CrisisAction,
    reroute : Text,
    reason : Text,
    managerName : Text
  ) : async Types.CrisisDecision {
    Runtime.trap("not implemented");
  };

  public query func getCrisisLog() : async [Types.CrisisDecision] {
    Runtime.trap("not implemented");
  };

  // --- Compensation Events ---

  public shared func triggerCompensation(
    orderId : Text,
    delayHours : Nat,
    merchantName : Text
  ) : async Types.CompensationEvent {
    Runtime.trap("not implemented");
  };

  public query func getCompensationEvents() : async [Types.CompensationEvent] {
    Runtime.trap("not implemented");
  };
};
