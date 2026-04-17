module {
  // --- Mutable counter state (passed by reference to mixin) ---
  public type Counters = {
    var bookingCounter : Nat;
    var crisisCounter : Nat;
    var compensationCounter : Nat;
  };

  // --- Slot Bookings ---
  public type Tier = {
    #Standard;
    #Priority;
    #PeakReserved;
    #Surge;
  };

  public type BookingStatus = {
    #Confirmed;
    #Pending;
    #Cancelled;
  };

  public type Booking = {
    orderId : Text;
    hub : Text;
    tier : Tier;
    quantity : Nat;
    date : Text;
    merchantName : Text;
    price : Nat;
    status : BookingStatus;
    deliveryWindow : Text;
    timestamp : Int;
  };

  public type BookingConfirmation = {
    orderId : Text;
    hub : Text;
    tier : Tier;
    slots : Nat;
    price : Nat;
    status : BookingStatus;
    deliveryWindow : Text;
  };

  // --- Crisis Override Log ---
  public type CrisisAction = {
    #confirm;
    #reject;
  };

  public type CrisisDecision = {
    id : Text;
    timestamp : Int;
    action : CrisisAction;
    reroute : Text;
    reason : Text;
    managerName : Text;
  };

  // --- Compensation Events ---
  public type CompensationType = {
    #FullRefund;
    #CreditBonus;
    #FreeUpgrade;
  };

  public type CompensationStatus = {
    #Pending;
    #Processed;
    #Failed;
  };

  public type CompensationEvent = {
    id : Text;
    orderId : Text;
    merchantName : Text;
    delayHours : Nat;
    compensationType : CompensationType;
    amount : Nat;
    timestamp : Int;
    status : CompensationStatus;
  };
};
