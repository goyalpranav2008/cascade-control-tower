import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface CompensationEvent {
    id: string;
    merchantName: string;
    status: CompensationStatus;
    delayHours: bigint;
    orderId: string;
    compensationType: CompensationType;
    timestamp: bigint;
    amount: bigint;
}
export interface CrisisDecision {
    id: string;
    action: CrisisAction;
    timestamp: bigint;
    reroute: string;
    reason: string;
    managerName: string;
}
export interface BookingConfirmation {
    hub: string;
    status: BookingStatus;
    tier: Tier;
    orderId: string;
    slots: bigint;
    deliveryWindow: string;
    price: bigint;
}
export interface Booking {
    hub: string;
    merchantName: string;
    status: BookingStatus;
    date: string;
    tier: Tier;
    orderId: string;
    timestamp: bigint;
    deliveryWindow: string;
    quantity: bigint;
    price: bigint;
}
export enum BookingStatus {
    Confirmed = "Confirmed",
    Cancelled = "Cancelled",
    Pending = "Pending"
}
export enum CompensationStatus {
    Failed = "Failed",
    Processed = "Processed",
    Pending = "Pending"
}
export enum CompensationType {
    CreditBonus = "CreditBonus",
    FreeUpgrade = "FreeUpgrade",
    FullRefund = "FullRefund"
}
export enum CrisisAction {
    reject = "reject",
    confirm = "confirm"
}
export enum Tier {
    Surge = "Surge",
    PeakReserved = "PeakReserved",
    Priority = "Priority",
    Standard = "Standard"
}
export interface backendInterface {
    bookSlot(hub: string, tier: Tier, quantity: bigint, date: string, merchantName: string): Promise<BookingConfirmation>;
    getBookings(): Promise<Array<Booking>>;
    getCompensationEvents(): Promise<Array<CompensationEvent>>;
    getCrisisLog(): Promise<Array<CrisisDecision>>;
    submitCrisisDecision(action: CrisisAction, reroute: string, reason: string, managerName: string): Promise<CrisisDecision>;
    triggerCompensation(orderId: string, delayHours: bigint, merchantName: string): Promise<CompensationEvent>;
}
