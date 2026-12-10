import type { PurchasesPackage, SubscriptionOption } from "react-native-purchases";

export type NativePlan = { price: string; storePackage: PurchasesPackage; androidOption?: SubscriptionOption };
export type NativeAction = "checkout" | "restore" | "portal";
export type NativeResult = "active" | "pending" | "cancelled" | "nothing_to_restore" | "opened";

export const nativePurchasesAvailable = false;
export async function getNativeSubscription(_accountId: string): Promise<boolean> { return false; }
export async function loadNativePlan(_accountId: string): Promise<NativePlan | null> { return null; }
export async function runNativeAction(_accountId: string, _action: NativeAction, _plan: NativePlan | null): Promise<NativeResult> {
  throw new Error("Native billing is unavailable.");
}
